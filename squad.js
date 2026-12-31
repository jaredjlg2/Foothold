// First-person orders live on the soldiers, so the map and the field share one battle.
import {army,clamp,dist,heading,inside,posture,trace,cover,sight,spec,message,obscured} from './sim.js';
import {near,route} from './navigation.js';

export const orders=[
 {id:'follow',name:'Follow me',key:1,hint:'Stay on my shoulders and fire on the move'},
 {id:'move',name:'Move up',key:6,hint:'Push to my mark, spread out and defend it'},
 {id:'right',name:'Flank right',key:5,hint:'One team swings right under covering fire'},
 {id:'suppress',name:'Suppress',key:3,hint:'Pin infantry near my mark for 10 seconds'},
 {id:'hold',name:'Hold here',key:7,hint:'Guard nearby cover and fire on threats'},
 {id:'cover',name:'Take cover',key:2,hint:'Find a low wall or sandbags and get down'},
 {id:'left',name:'Flank left',key:4,hint:'One team swings left under covering fire'},
 {id:'focus',name:'Focus fire',key:8,hint:'Hunt the marked enemy until it falls'}
];
export const byId=Object.fromEntries(orders.map(o=>[o.id,o]));
export const ranks=[
 {xp:0,name:'Corporal',perk:'Leadership'},
 {xp:3,name:'Sergeant',perk:'Wider leadership'},
 {xp:6,name:'Lieutenant',perk:'Rally unlocked  ·  T'},
 {xp:10,name:'Captain',perk:'Fast maneuvers'}
];
export const newLeader=()=>({xp:0,rank:0,rally:0,shock:0,last:null,serial:0});
const leadership=(s,k)=>s.leads?.[k]||s.lead;
export const radius=(s,k=s.controlled?.side??0)=>leadership(s,k).rank>=1?34:24;
const foot=a=>a.kind!=='hunter'&&!a.building&&a.kind!=='tank'&&a.kind!=='transport'&&a.kind!=='plane';
const eligible=(s,a)=>!a.pilot&&a!==s.controlled&&a.hp>0&&foot(a);
export function inAura(s,a){
 if(!eligible(s,a)||leadership(s,a.side).shock>0)return false;
 const nearLeader=u=>u?.hp>0&&u.side===a.side&&dist(u,a)<=radius(s,a.side);
 if(s.leads)return s.men.some(u=>u.pilot&&nearLeader(u));
 return !!nearLeader(s.controlled)
}
export function squad(s,ids=s.squadIds){
 let u=s.controlled;if(!u)return [];
 if(ids)return army(s,u.side).filter(a=>eligible(s,a)&&ids.has(a.id));
 const bound=a=>a.task?.leader===u;
 return army(s,u.side).filter(a=>eligible(s,a)&&(dist(a,u)<=45||bound(a)&&(a.task.id==='follow'||dist(a,u)<=80)))
  .sort((a,b)=>Number(bound(b))-Number(bound(a))||dist(u,a)-dist(u,b)).slice(0,6)
}
export function earn(s,n,why,k=0){
 let l=leadership(s,k);l.xp+=n;
 message(s,k,'+'+n+' XP   /   '+why);
 while(l.rank<ranks.length-1&&l.xp>=ranks[l.rank+1].xp){
  let r=ranks[++l.rank];message(s,k,r.name+'   /   '+r.perk)
 }
}
function inspire(s,t,k){
 let n=0;
 for(let a of army(s,k))if(inAura(s,a)){
  a.inspired=Math.max(a.inspired||0,t);a.suppressed=0;n++
 }
 return n
}
export function rally(s){
 let l=leadership(s,s.controlled?.side??0);
 if(!s.controlled||l.rank<2)return 'Rally unlocks at 6 XP';
 if(l.shock>0)return 'Leadership disrupted for '+Math.ceil(l.shock)+'s';
 if(l.rally>0)return 'Rally ready in '+Math.ceil(l.rally)+'s';
 let n=inspire(s,10,s.controlled.side);if(!n)return 'No infantry within '+radius(s)+' m';
 s.controlled.suppressed=0;l.rally=40;
 return 'Rally   /   '+n+' inspired for 10s'
}
export function combatCredit(s,v,by){
 if(v.pilot||v===s.controlled){
  let l=leadership(s,v.side);l.shock=12;l.last=null;
  for(let a of army(s,v.side))a.inspired=0;
  message(s,v.side,'Leader down   /   Leadership offline for 12s')
 }
 // Both the death and the kill matter when two human leaders meet.
 let u=s.online?(by?.pilot?by:by?.task?.leader?.pilot?by.task.leader:null):s.controlled;
 if(!u||u.side===v.side||u.hp<=0||!by)return;
 if(by===u){
  earn(s,v.kind==='tank'?3:v.building?2:1,v.kind==='tank'?'Armor destroyed':v.building?'Position destroyed':'Personal kill',u.side);
  if(v.kind==='tank'){
   let n=inspire(s,12,u.side);
   if(n)message(s,u.side,'Tank down   /   '+n+' inspired for 12s')
  }
 }else if(by.task?.leader===u&&inAura(s,by))earn(s,1,'Squad kill',u.side)
}
export function leadershipTick(s,dt){
 for(let [k,l] of (s.leads||[s.lead]).entries()){
  l.rally=Math.max(0,l.rally-dt);
  if(l.shock>0){l.shock=Math.max(0,l.shock-dt);if(!l.shock)message(s,k,'Leadership restored')}
 }
 for(let a of s.men)if((s.leads||!a.side)&&foot(a)){
  a.inspired=Math.max(0,(a.inspired||0)-dt);
  a.led=inAura(s,a);a.spirit=Number(a.led)+Number(a.inspired>0);
  if(a.suppressed>0)a.suppressed-=dt*a.spirit*.45
 }
}
// Aim once, before opening the wheel. Never select a target hidden by smoke.
export function markAt(s,yaw,pitch){
 let u=s.controlled,p=trace(s,u,yaw,pitch,60);
 let target=p.target?.side!=null&&p.target.side!==u.side&&!obscured(s,u,p.target)?p.target:null;
 let d=clamp(p.d,1,60);
 let mark={x:clamp(u.x+Math.sin(yaw)*d,-s.X+1,s.X-1),z:clamp(u.z-Math.cos(yaw)*d,-s.Z+1,s.Z-1),yaw,pitch,target,prop:p.target?.kind};
 if(!target){
  let best=4;
  for(let a of s.men.filter(a=>a.side!==u.side&&a.hp>0).concat(s.bases.filter(b=>b.side!==u.side&&b.hp>0))){
   let e=dist(a,mark);
   if(e<best&&dist(u,a)<=60&&sight(s,u,a)){mark.target=a;best=e}
  }
 }
 return mark
}
const spot=(o,yaw,forward,side)=>({x:o.x+forward*Math.sin(yaw)+side*Math.cos(yaw),z:o.z-forward*Math.cos(yaw)+side*Math.sin(yaw)});
const clear=(s,p)=>Math.abs(p.x)<s.X-.45&&Math.abs(p.z)<s.Z-.45&&!near(s,p.x,p.z).some(o=>inside(p.x,p.z,o,.58));
function open(s,p){
 if(clear(s,p))return p;
 for(let r=1;r<=11;r++)for(let i=0;i<12;i++){
  let b=spot(p,i*Math.PI/6,r,0);if(clear(s,b))return b
 }
 return {x:clamp(p.x,-s.X+1,s.X-1),z:clamp(p.z,-s.Z+1,s.Z-1)}
}
function march(a,p,run=true){
 a.order=p?{x:p.x,z:p.z,move:run,target:null}:null;
 a.aim=null;a.path=[];a.repath=a.scan=0
}
export function dismiss(a){
 if(a.guardHere||a.post){a.guardHere=a.post=null;a.ducking=false;posture(a,'stand')}
 if(a.task){a.task=null;posture(a,'stand');march(a,null)}
}
// Hand off a formation only when taking over one of its members.
export function handoff(s,prev,next){
 if(!next||next.task?.leader!==prev||prev.hp<=0){releaseSquad(s,prev);return}
 for(const a of s.men)if(a.task?.leader===prev)a.task.leader=next;
 const last=leadership(s,prev.side)?.last;
 if(last?.leader===prev){
  last.leader=next;
  last.team=last.team.filter(a=>a!==next)
 }
 if(next.task.id==='follow'&&foot(prev)){
  prev.task={...next.task,before:prev.order,check:0,anchor:{x:prev.x,z:prev.z}};
  if(last?.leader===next)last.team.push(prev)
 }
}
export function releaseSquad(s,u){
 for(let a of s.men)if(a.task?.leader===u&&a.task.id==='follow'){
  let prev=a.task.before;dismiss(a);a.order=prev
 }
 let l=leadership(s,u.side);if(l.last?.leader===u)l.last=null
}
function coverSlots(s,u,mark){
 let slots=[];
 for(let b of s.props){
  if(b.h<=0||b.h>=1.5||!['bags','rail','wall'].includes(b.kind))continue;
  let direct=inside(mark.x,mark.z,b,1.6);
  // Keep a quick cover order local even when the crosshair lands across the yard.
  if(dist(u,b)>(direct?26:23))continue;
  let wide=b.w>=b.d,n=Math.max(1,Math.floor(Math.max(b.w,b.d)/1.45));
  let side=direct?u:mark;
  let sign=(wide?Math.sign(side.z-b.z):Math.sign(side.x-b.x))*(direct?1:-1)||1;
  for(let k=0;k<n;k++){
   let offset=(k-(n-1)*.5)*1.45;
   let p={x:b.x+(wide?offset:sign*(b.w/2+.93)),z:b.z+(wide?sign*(b.d/2+.93):offset)};
   if(clear(s,p)&&dist(u,p)>1.08)slots.push({...p,priority:direct?-55:dist(mark,p)*.31})
  }
 }
 return slots
}
function safeSlot(s,a,slots){
 slots.sort((p,q)=>dist(p,a)+p.priority-dist(q,a)-q.priority);
 for(let p of slots.slice(0,5)){
  let path=route(s,a,p);
  if(path.length&&dist(path.at(-1),p)<2.4){
   for(let i=slots.length-1;i>=0;i--)if(dist(p,slots[i])<1.25)slots.splice(i,1);
   return {x:p.x,z:p.z}
  }
 }
 return null
}
function formation(s,u,i){
 return open(s,spot(u,u.angle,-(u.kind==='tank'?5:2.8)-Math.floor(i/2)*2.4,(i%2?1:-1)*(2.3+Math.floor(i/2)*1.2)))
}
export function issue(s,id,mark,ids=s.squadIds){
 let u=s.controlled,team=squad(s,ids),l=leadership(s,u?.side??0);
 const fail=text=>({ok:false,text});
 if(!u||u.hp<=0||!team.length)return fail(ids?'No available squad infantry':'No infantry within 45 m');
 if(!byId[id])return fail('Unknown order');
 mark=mark||markAt(s,u.angle,u.pitch);
 if(id==='focus'&&(!(mark.target?.hp>0)||mark.target.side===u.side||obscured(s,u,mark.target)))return fail('Aim at a visible enemy for focus fire');
 let flank=id==='left'||id==='right',dir=id==='left'?-1:1;
 let depth=dist(u,mark),yaw=mark.yaw??heading(u,mark);
 if(flank&&depth<5)return fail('Mark a flank at least 5 m away');
 let guns=team.filter(a=>a.kind!=='rocket'&&a.kind!=='sniper').sort((a,b)=>spec[b.kind].range-spec[a.kind].range);
 if(id==='suppress'&&!guns.length)return fail('Suppression needs a rifle or Thompson');
 let support=flank?guns.slice(0,Math.min(team.length-1,Math.ceil(team.length/2))):id==='suppress'?guns:[];
 let slots=id==='cover'?coverSlots(s,u,mark):[];
 let covered=0,movers=0;
 let cmd=l.last={id,mark,leader:u,serial:++l.serial,at:s.t,team,fire:0};
 for(let [i,a] of team.entries()){
  let before=a.task?.id==='follow'?a.task.before:a.task?null:a.order;
  dismiss(a);march(a,null);posture(a,'stand');
  // A direct order cuts the opening deployment delay, never a gun cooldown.
  if(a.fireAge>=s.t+.9&&a.ammo===spec[a.kind].clip)a.cd=Math.min(.26+i*.075,a.cd);
  let task=a.task={id,leader:u,serial:cmd.serial,role:id,mark,i,before,check:0,until:s.t+(flank?14:10)};
  if(id==='follow'){task.anchor={x:u.x,z:u.z};march(a,formation(s,u,i),false)}
  if(id==='hold'){task.role='guard';posture(a,'kneel')}
  if(id==='cover'){
   let dest=safeSlot(s,a,slots);
   if(dest){march(a,dest);covered++}
   else{task.role='guard';posture(a,'kneel')}
  }
  if(id==='move')march(a,open(s,spot(mark,yaw,-Math.floor(i/3)*2.3,[0,-2.2,2.2][i%3])));
  if(id==='focus')a.order={x:mark.target.x,z:mark.target.z,target:mark.target,move:false};
  if(support.includes(a)){task.role='support';task.mark={...mark};cmd.fire++}
  else if(flank){
   let j=movers++,lateral=dir*(clamp(depth*.48,8,16)+j*1.9);
   task.role='wide';task.end=open(s,spot(mark,yaw,-1-j*1.4,lateral*.73));
   march(a,open(s,spot(u,yaw,depth*.28,lateral)));
  }else if(id==='suppress'){task.role='guard'}
 }
 let text=byId[id].name+'   /   '+team.length+' troops';
 if(id==='cover')text=covered?'Taking cover   /   '+covered+' moving to cover'+(covered<team.length?' · others kneeling':''):'No low cover nearby   /   Kneeling in place';
 if(flank)text=byId[id].name+'   /   '+movers+' moving'+(support.length?' · '+support.length+' covering':'');
 if(id==='suppress')text='Suppressing   /   '+support.length+' firing for 10s';
 if(id==='focus')text='Focus fire   /   '+spec[mark.target.kind].name;
 return {ok:true,text,cmd}
}
// Refine dynamic destinations at a low frequency. Ordinary pathfinding handles movement.
export function guide(s,a,dt){
 let t=a.task;if(!t)return;
 let u=t.leader;
 if(t.id==='follow'&&((!u.pilot&&u!==s.controlled)||u.hp<=0)){let before=t.before;dismiss(a);a.order=before;return}
 t.check-=dt;
 if(t.role==='follow'){
  if(t.check<=0){
   t.check=.36;
   if(dist(t.anchor,u)>1.25||!a.order&&dist(u,a)>10){
    t.anchor={x:u.x,z:u.z};march(a,formation(s,u,t.i),false)
   }
  }
  return
 }
 if(t.role==='support'){
  if(s.t>=t.until){march(a,null);t.role='guard';return}
  if(t.check>0)return;
  t.check=.45;
  if(t.mark.target?.hp>0&&sight(s,a,t.mark.target)){t.mark.x=t.mark.target.x;t.mark.z=t.mark.target.z}
  let d=dist(a,t.mark),limit=spec[a.kind].range;
  let sees=sight(s,a,t.mark);
  let contact=a.aim?.side!=null&&a.aim.side!==a.side&&a.aim.hp>0&&dist(a,a.aim)<=limit&&sight(s,a,a.aim);
  if(!contact&&(d>limit||!sees)){
   if(!a.order&&d>3){
    let l=d>limit?d-limit*.82:Math.min(6,d*.45);
    march(a,open(s,spot(a,heading(a,t.mark),l,(t.i%2?1:-1)*1.9)),false)
   }
  }else if(a.order)march(a,null);
  return
 }
 if(t.role==='focus'&&t.mark.target.hp<=0){t.role='guard';march(a,null)}
 if(t.role==='guard'||t.role==='focus')return;
 if(a.order&&dist(a,a.order)>.68){
  if(t.check>0)return;
  t.check=1;
  t.stuck=t.last&&dist(t.last,a)<.15?(t.stuck||0)+1:0;t.last={x:a.x,z:a.z};
  if(t.stuck<3)return
 }
 if(t.role==='wide'){t.role='close';t.stuck=0;march(a,t.end);return}
 march(a,null);t.role='guard';
 if(t.id==='cover'||cover(s,a))posture(a,'kneel');
 a.angle=heading(a,t.mark)
}
export function inLane(a,p,b){
 if(dist(b,p)<=10)return true;
 let dx=p.x-a.x,dz=p.z-a.z;
 let k=((b.x-a.x)*dx+(b.z-a.z)*dz)/Math.max(.01,dx*dx+dz*dz);
 return k>0&&k<1&&Math.hypot(b.x-a.x-k*dx,b.z-a.z-k*dz)<4.5
}
export function pin(s,a){
 if(a.suppressed>0)return;
 let p=a.task.mark;
 for(let b of s.men){
  if(b.side===a.side||b.hp<=0||!foot(b)||!inLane(a,p,b)||dist(a,b)>spec[a.kind].range+2||!sight(s,a,b))continue;
  b.suppressed=Math.max(b.suppressed,cover(s,b)?.54:1.26);b.pinnedBy=a.task.serial
 }
}
