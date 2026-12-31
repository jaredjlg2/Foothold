import {terrainAt} from './biomes.js';
// Short combat decisions sit on top of an existing strategic order. Do not
// replace it, command a player-controlled unit or inspect unseen enemies.
import {engagementRange,dist,heading,clamp,ground,eye,sight,cover,posture,travel,spec,inside,hq,grenadePath,grenade,smoke} from './sim.js';
import {rayBox,route,near} from './navigation.js';

const commanded=(s,u)=>s.online?!!u.bot:u.side!==s.assistSide;
const skill=(s,u)=>!s.versus&&u.side===s.assistSide?(s.level<0?0:Math.max(1,s.level)):s.level;
const reacting=(s,u)=>u.kind!=='hunter'&&u.kind!=='tank'&&!u.task&&!u.order?.move&&!u.order?.byMap;
// Share the same close-fight skills across commanders. Keep coordinated
// volleys on their usual cadence when a nearby ally can cover the target.
function isolated(s,u,v){
 if(!v||!(v.pilot||v===s.controlled)||v.kind==='tank'||u.task||
    !['rifle','assault'].includes(u.kind))return false;
 return !s.men.some(a=>a!==u&&a.side===u.side&&a.hp>0&&dist(a,u)<14&&
  !a.order?.move&&dist(a,v)<=engagementRange(s,a)&&sight(s,a,v))
}
export function react(s,u,previous){
 const v=u.aim;
 u.duel=isolated(s,u,v);
 if(v!==previous||!u.duel&&!returningFire(s,u,v))u.sideStep=null;
 if(v===previous||!v||v.kind==='area')return;
 const offset=Math.acos(clamp(Math.cos(heading(u,v)-u.angle),-1,1));
 const base=u.duel&&s.level>=0?.19:s.level<0&&u.side===s.assistSide ? .24 : [.52,.36,.34,.19,.135][skill(s,u)+2]??.24;
 u.readyAt=s.t+base+offset*.125+s.random()*.09+(u.kind==='sniper'?.65:0);
 u.burst=0
}

// A close pass alerts the local group. Each soldier must still see the shooter.
export function returningFire(s,u,v){
 return !!v&&u.contactUntil>s.t&&u.contactId===v.id&&reacting(s,u)&&u.suppressed<=0
}
function alertGroup(s,near,from){
 const group=s.men.filter(a=>a.side===near.side&&a.hp>0&&!a.pilot&&a!==s.controlled&&
  a.kind!=='tank'&&reacting(s,a)&&dist(a,near)<14&&
  dist(a,from)<=86&&sight(s,a,from));
 if(group.length<2)return;
 // Keep one gun planted while the others break away from the line of fire.
 const guns=group.filter(a=>dist(a,from)<=engagementRange(s,a)&&a.kind!=='rocket');
 const anchor=guns.find(a=>cover(s,a))||(guns.length>1?guns[0]:null);
 for(const a of group){
  if(!returningFire(s,a,from))a.breakAt=s.t+.11;
  a.lastShotFrom={x:from.x,z:from.z,height:eye(from),deck:from.deck};
  a.contactId=from.id;a.contactUntil=s.t+2.2;a.anchor=a===anchor;
  if(a.aim!==from)a.scan=0
 }
}

function open(s,u,p){
 if(Math.abs(p.x)>s.X||Math.abs(p.z)>s.Z)return false;
 if(s.men.some(a=>a!==u&&a.hp>0&&(dist(a,p)<1.22||a.shelter&&dist(a.shelter,p)<1.25)))return false;
 return !s.blocks.some(o=>rayBox(u.x,u.z,p.x-u.x,p.z-u.z,o,u.r+.025)<1)
}
// Only consider cover that actually lies between this soldier and the threat.
// Cache the small subset of usable props and test direct, short paths only.
export function shelter(s,u,v){
 if(s.coverProps!==s.props){s.coverProps=s.props;s.lowCover=s.props.filter(o=>['bags','wall','rail'].includes(o.kind)&&o.h>0&&o.h<1.5)}
 let best=Infinity,spot;
 for(let b of s.lowCover){
  if(dist(b,u)>14)continue;
  const wide=b.w>=b.d,w=wide?b.w:b.d,side=Math.sign(wide?b.z-v.z:b.x-v.x);
  if(!side||Math.abs(wide?b.z-v.z:b.x-v.x)<1.6)continue;
  const center=wide?u.x-b.x:u.z-b.z;
  for(let step of [0,-1.7,1.7]){
   let a=clamp(center+step,-w/2+.42,w/2-.42);
   let p={x:b.x+(wide?a:side*(b.w/2+.76)),z:b.z+(wide?side*(b.d/2+.76):a)};
   let d=dist(u,p);
   if(d>=best||d>8.5||d<.32||rayBox(p.x,p.z,v.x-p.x,v.z-p.z,b)>=1)continue;
   if(!open(s,u,p)||!sight(s,{...p,height:1.61},v))continue;
   best=d;spot=p
  }
 }
 return spot
}
function dodge(s,u){
 if(!s.shells.length||u.task||u.order?.move||u.order?.byMap||u.kind==='tank')return false;
 for(let g of s.shells){
  if(g.u.side===u.side||g.left<.06||g.left>1.02+.08*skill(s,u)||dist(g,u)>5.7)continue;
  if(!u.escape||u.escape.g!==g){
   if(!sight(s,u,{x:g.x,z:g.z,height:1}))continue;
   let a=heading(g,u);
   for(let turn of [0,.84,-.84,1.42,-1.42]){
    let p={x:u.x+Math.sin(a+turn)*5,z:u.z-Math.cos(a+turn)*5};
    if(open(s,u,p)){u.escape={g,p};break}
   }
  }
  if(u.escape?.g===g)return true
 }
 return false
}
function dash(s,u,p,dt){
 let a=heading(u,p),step=Math.min(dist(u,p),spec[u.kind].speed*dt*(u.suppressed>0?.65:1.18));
 u.angle=a;u.pitch=-.13;u.repath=0;
 return travel(s,u,Math.sin(a)*step,-Math.cos(a)*step)>step*.25
}
function tryFrag(s,u,v,d){
 if(u.kit==='atKit'||!commanded(s,u)||s.level<0||s.t<s.rules.grenadesAt||s.t<(s.sides[u.side].nextFrag||0)||u.grenade>0||
  u.kind==='rocket'||u.suppressed>0||u.reload>0||d<9||d>23||v.moving||v.kind==='tank'||v.building||
  !cover(s,v)&&v.posture==='stand'&&!s.men.some(a=>a!==v&&a.side===v.side&&dist(v,a)<3.5))return false;
 if(s.random()>.19+.12*s.level)return false;
 let yaw=heading(u,v)+(s.random()-.5)*.19,pitch=(d-18)/(d<18?28:19);
 let path=grenadePath(s,u,yaw,pitch);
 if(path.blocked||dist(path,v)>3||s.men.some(a=>a.side===u.side&&dist(path,a)<6.2))return false;
 if(!grenade(s,u,yaw,pitch))return false;
 s.sides[u.side].nextFrag=s.t+(s.level===1?44:30);
 u.cd=Math.max(u.cd,.9);s.events.push({type:'gear',from:u});
 return true
}

// Keep the muzzle on the target during a short step between shots.
function sidestep(s,u,v,dt,group=false){
 if(u.suppressed>0||!group&&u.reload||u.deck||u.ducking||!sight(s,u,v)){u.sideStep=null;return}
 if(!u.sideStep&&(u.fireAge<.12||group&&s.t>=u.breakAt||u.duel&&u.pressure>s.t&&s.t>=u.readyAt-.08)&&s.t>=(u.stepAgain||0)){
  u.stepAgain=s.t+(group?1.04:1.35)+s.random()*.45;
  const yaw=heading(u,v);
  // Split away from the nearest teammate instead of crossing his muzzle.
  const buddy=group&&s.men.filter(a=>a!==u&&a.side===u.side&&a.hp>0&&dist(a,u)<12)
   .sort((a,b)=>dist(a,u)-dist(b,u))[0];
  const side=buddy?Math.sign((u.x-buddy.x)*Math.cos(yaw)+(u.z-buddy.z)*Math.sin(yaw))||1:s.random()<.5?-1:1;
  for(const sign of [side,-side]){
   const length=group?4.6:(dist(u,v)>30?2.85:1.65)+s.random()*1.35;
   const advance=group&&u.kind==='assault'&&dist(u,v)>13?2.8:0;
   const p={x:u.x+sign*length*Math.cos(yaw)+advance*Math.sin(yaw),
    z:u.z+sign*length*Math.sin(yaw)-advance*Math.cos(yaw)};
   if(open(s,u,p)&&sight(s,p,v)){
    u.sideStep=p;u.stepUntil=s.t+(group?1.2:.92);break
   }
  }
 }
 const p=u.sideStep;
 if(!p)return;
 if(s.t>=u.stepUntil||dist(u,p)<.14){
  u.sideStep=null;
  if((group||dist(u,v)>30)&&sight(s,{...u,height:1.06},v))u.lowUntil=s.t+(group?.32:.95);
  return
 }
 const angle=heading(u,p),step=Math.min(dist(u,p),spec[u.kind].speed*.94*dt);
 u.repath=0;
 if(travel(s,u,Math.sin(angle)*step,-Math.cos(angle)*step)<step*.5)u.sideStep=null
}
export function maneuver(s,u,v,dt){
 if(!reacting(s,u)){
  u.shelter=null;u.escape=null;return false
 }
 if(dodge(s,u)){posture(u,'stand');u.shelter=null;return dash(s,u,u.escape.p,dt)}
 u.escape=null;
 if(u.shelter){
  if(dist(u,u.shelter)>.23&&u.dashUntil>s.t&&dash(s,u,u.shelter,dt))return true;
  u.shelter=null;u.scan=0
 }
 // Even troops without a shot can break the line of fire. Use a fixed
 // sighting, never the shooter's position after contact is lost.
 if(!v&&u.contactUntil>s.t&&s.t>=u.breakAt&&!cover(s,u)&&sight(s,u,u.lastShotFrom)){
  if(s.t>=(u.stepAgain||0)){
   const source=u.lastShotFrom;
   u.shelter=shelter(s,u,source);
   if(!u.shelter){
    const yaw=heading(u,source)+(u.id%2?1:-1)*.96;
    const p={x:u.x+5*Math.sin(yaw),z:u.z-5*Math.cos(yaw)};
    if(open(s,u,p))u.shelter=p
   }
   if(s.sides[u.side].smoke&&u.smoke<=0&&dist(u,source)>35)smoke(s,u,u.x,u.z);
   u.stepAgain=s.t+1.25;u.dashUntil=s.t+1.1;
   if(u.shelter)return dash(s,u,u.shelter,dt)
  }
  posture(u,'kneel');u.ducking=true;return true
 }
 if(!v||v.hp<=0||v.building||v.kind==='area'){
  if(u.ducking){posture(u,'stand');u.ducking=false}
  return false
 }
 let d=dist(u,v);
 if(d<6){if(u.ducking){posture(u,'stand');u.ducking=false}return false}
 const inCover=cover(s,u);
 const responding=returningFire(s,u,v);
 if(responding&&!inCover){
  if(!u.anchor||u.sideStep)sidestep(s,u,v,dt,true);
  if(!u.sideStep&&u.anchor&&s.t>=u.breakAt)u.lowUntil=s.t+.55
 }
 if(s.t>=(u.nextTactic||0)&&s.t>=(u.readyAt||0)){
  u.nextTactic=s.t+1.35+s.random()*.65;
  if(sight(s,u,v)){
   if(tryFrag(s,u,v,d))return true;
   if(!inCover&&(!responding||u.reload||!u.anchor&&u.fireAge<.25)&&u.kind!=='assault'&&(u.quiet<2||u.reload||u.pressure>s.t||u.suppressed>0||u.fireAge<1.1)){
    u.shelter=shelter(s,u,v);
    if(u.shelter){u.dashUntil=s.t+2.3;posture(u,'stand');return true}
   }
   if(!responding&&!u.duel&&u.kind==='assault'&&commanded(s,u)&&skill(s,u)>=0&&d>8&&d<23&&
      !inCover&&!u.reload&&u.suppressed<=0&&u.fireAge<.6){
    const a=heading(u,v)+(u.id%2?1:-1)*1.07;
    let p={x:u.x+3.7*Math.sin(a),z:u.z-3.7*Math.cos(a)};
    if(open(s,u,p)){u.shelter=p;u.dashUntil=s.t+.87;return true}
   }
  }
 }
 if(!responding&&u.duel&&!inCover&&d<50&&(!u.order||u.kind!=='assault'||d<=13))sidestep(s,u,v,dt);
 const down=inCover&&(u.reload>.25||u.pressure>s.t&&u.cd>.23||u.suppressed>.25&&u.cd>.23);
 if(!inCover&&u.lowUntil>s.t&&sight(s,{...u,height:1.06},v)){
  posture(u,'kneel');u.ducking=true;return false
 }
 if(down||u.ducking){posture(u,down?'kneel':'stand');u.ducking=down}
 return down
}

// A nearby real trajectory, including a miss at the lip of cover, can make
// infantry duck. Never apply this short reaction to the human's aim.
export function incoming(s,from,to){
 const x=to.x-from.x,z=to.z-from.z,y=s.ground(from.x,from.z)+(from.deck||0)+eye(from),len=x*x+z*z;
 if(len<1)return;
 const direct=s.level>=1&&(from.pilot||from===s.controlled)&&from.kind!=='tank';
 const alerted=direct?new Set():null;
 for(let v of s.men){
  if(v.side===from.side||v.kind==='tank'||v.pilot||v===s.controlled||v.hp<=0)continue;
  let t=clamp(((v.x-from.x)*x+(v.z-from.z)*z)/len,0,1);
  if((v.x-from.x-t*x)**2+(v.z-from.z-t*z)**2>1.6**2)continue;
  if(Math.abs(y+(to.y-y)*t-s.ground(v.x,v.z)-(v.deck||0)-eye(v)*.81)>1.12)continue;
  v.pressure=s.t+.64
  if(direct&&!alerted.has(v.side)){alertGroup(s,v,from);alerted.add(v.side)}
 }
}

// Hold the assigned area. Only a target acquired through normal sight can
// influence which face of a wall to use. Otherwise prefer the approach side.
export function defensePost(s,u,anchor,threat){
 const tank=u.kind==='tank'||u.kind==='hunter',pad=tank?u.r+.45:.84,spots=[];
 const back=dist(u,anchor)>2?u:hq(s,u.side)||u;
 function consider(p,b,corner){
  if(dist(p,anchor)>10||Math.abs(p.x)>s.X-u.r||Math.abs(p.z)>s.Z-u.r)return;
  if(near(s,p.x,p.z).some(o=>inside(p.x,p.z,o,u.r+.1)))return;
  if(s.men.some(a=>a!==u&&a.side===u.side&&a.hp>0&&
   (dist(a,p)<a.r+u.r+.42||a.post&&dist(a.post,p)<a.r+u.r+.42)))return;
  if(threat){
   // Low cover goes between the soldier and target. A high wall must
   // stay beside the firing lane so nobody tries to shoot through it.
   if(!corner&&rayBox(p.x,p.z,threat.x-p.x,threat.z-p.z,b)>=1)return;
   if(!sight(s,{...p,kind:u.kind,height:1.61},threat))return
  }
  spots.push({...p,barrier:b,score:dist(u,p)+dist(anchor,p)*.4})
 }
 for(const b of s.props){
  if(b.air||b.routeOnly||b.pass||b.h<.55)continue;
  if(!tank&&b.room&&inside(anchor.x,anchor.z,b,10)){
   for(const {side,k,y,center,sill} of b.room.windows){
    if(y||!sill)continue;
    consider({x:b.x+(side?k*(b.w/2-1):center),z:b.z+(side?center:k*(b.d/2-1))},b,true)
   }
  }
  if(b.h>=(tank?2.25:1.5)){
   if(!['wall','home','church','cabin','shed','warehouse','facade','casemate'].includes(b.kind))continue;
   if(Math.abs(b.x-anchor.x)>b.w/2+10+pad||Math.abs(b.z-anchor.z)>b.d/2+10+pad)continue;
   for(const dx of [-1,1])for(const dz of [-1,1]){
    const x=b.x+dx*b.w/2,z=b.z+dz*b.d/2;
    consider({x:x+dx*pad,z:z+dz*pad},b,true);
    consider({x:x+dx*pad,z:z-dz*Math.min(.6,b.d/2)},b,true);
    consider({x:x-dx*Math.min(.6,b.w/2),z:z+dz*pad},b,true)
   }
   continue
  }
  if(!['bags','wall','rail'].includes(b.kind))continue;
  const wide=b.w>=b.d,len=wide?b.w:b.d;
  if(dist(b,anchor)>len/2+12)continue;
  const side=p=>wide?p.z-b.z:p.x-b.x;
  const sign=(threat?-Math.sign(side(threat)):0)||Math.sign(side(back))||1;
  const n=Math.max(1,Math.floor(len/(tank?4.4:1.55)));
  for(let i=0;i<n;i++){
   const offset=((i+.5)/n-.5)*len;
   const p={x:b.x+(wide?offset:sign*(b.w/2+pad)),z:b.z+(wide?sign*(b.d/2+pad):offset)};
   consider(p,b,false)
  }
 }
 // Concealment is a fallback when no solid cover is available.
 if(!tank&&!spots.length&&s.biome){
  for(let i=-8;i<=8;i+=2)for(let j=-8;j<=8;j+=2){
   const p={x:anchor.x+i,z:anchor.z+j},type=terrainAt(s,p);
   if(type==='grass'||type==='reeds')consider(p,null,true)
  }
 }
 spots.sort((a,b)=>a.score-b.score);
 for(const p of spots.slice(0,6)){
  const path=route(s,u,p),end=path.at(-1)||u;
  if(dist(end,p)>.4&&s.routeBlocks.some(b=>rayBox(end.x,end.z,p.x-end.x,p.z-end.z,b,u.r+.08)<1))continue;
  if(dist(end,p)>.1)path.push({x:p.x,z:p.z});
  return {x:p.x,z:p.z,path,barrier:p.barrier}
 }
 return {x:anchor.x,z:anchor.z,path:route(s,u,anchor)}
}
