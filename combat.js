import {emplaced} from './ridge.js';
import {traverseTank,fly,clamp,army,command,travel,spec,posture,shoot,dist,ground,eye} from './sim.js';

export const damp=(a,b,rate,dt)=>b+(a-b)*Math.exp(-rate*dt);
const modes={
 mg:{raise:8,up:.018,side:.012,bloom:.77},
 engineer:{raise:16,up:.024,side:.009,bloom:.75},
 plane:{raise:9,up:0,side:0,bloom:.12},
 sniper:{raise:6.5,up:.049,side:.012,bloom:1.23},
 rifle:{raise:15,up:.033,side:.009,bloom:.85},
 assault:{raise:19,up:.013,side:.006,bloom:.61},
 hunter:{raise:7,up:.025,side:.006,bloom:1.6},
 rocket:{raise:10,up:.051,side:.017,bloom:1.41},
 tank:{raise:10,up:.021,side:.008,bloom:1.52}
};
export const zoomLevels=[4,8,12];
export function changeZoom(f,step){
 const current=zoomLevels.indexOf(f.zoom);
 const next=zoomLevels[clamp(current+Math.sign(step),0,zoomLevels.length-1)];
 if(next===f.zoom)return false;
 f.zoom=next;return true
}
// Magnification is a ratio of projected sizes, not a division of angles.
export const scopeFov=zoom=>360/Math.PI*Math.atan(Math.tan(37*Math.PI/180)/zoom);
export function readyHands(f){
 Object.assign(f,{tankYaw:null,tankPitch:null,rise:0,drift:0,pull:0,push:0,strafe:0,sprint:0,pace:0,step:0,travelX:0,travelZ:0,
  held:false,autoRun:false,eject:false,fresh:false,run:false,aim:false,ads:0,trigger:0,hurt:0,kick:0,flash:0,shake:0,incomingHits:[],swayX:0,swayY:0,
  boltAge:10,zoom:4,scopeRead:null,steady:false,breath:0,breathYaw:0,bob:0,surge:0,sideStep:0,heave:0,tilt:0,roll:0,stride:0,brake:0,focus:0,grenadeRaise:0,ringing:0,shock:0,pressure:0,stepCount:0,draw:1,throwTime:0,nextFly:0,tossedFrag:false})
}
export function releaseUnit(u){
 u.shelter=u.escape=null;u.ducking=false;u.scan=u.repath=0;u.aim=null;u.crouch=false;u.posture='stand'
}
export function look(f,u,dx,dy){
 let k=.00212*(f.sensitivity??1)*(1-f.ads*(u.kind==='sniper'?.824:u.kind==='tank'?.68:.49))*(u.kind==='tank'?.8:1);
 if(u.kind==='sniper')k*=1-f.ads*(1-4/(f.zoom||4));
 if(u.kind==='tank'){
  f.tankYaw=clamp((f.tankYaw??u.angle)+dx*k,u.angle-Math.PI,u.angle+Math.PI);
  f.tankPitch=clamp((f.tankPitch??u.pitch)-dy*k,-.36,.47)
 }else{u.angle+=dx*k;u.pitch=clamp(u.pitch-dy*k,-1.32,1.3)}
 if(u.kind==='plane')u.pitch=clamp(u.pitch,-.96,.24);
 f.swayX=clamp(f.swayX-dx*k*.19,-.047,.047);f.swayY=clamp(f.swayY+dy*k*.16,-.042,.042)
}
export function aimAngles(f,u){return [u.angle+f.drift+f.breathYaw,u.pitch+f.rise+f.breath]}
// Before the magazine is released, a tactical reload can be abandoned to fire.
// An empty weapon still has to finish its reload.
export function interruptReload(u){
 if(u.ammo&&u.reload>0&&u.reload>u.reloadTime*.84&&!u.swing&&u.kind!=='tank'){
  u.reload=0;return true
 }
 return false
}
export function fire(s,f,u,mg=false){
 if(f.frag||f.run||f.sprint>.48||u.vault>0||u.swing>0||f.throwTime>.11)return false;
 mg=mg||emplaced(s,u);
 if(f.trigger>0&&!mg)interruptReload(u);
 if(!shoot(s,u,...aimAngles(f,u),f.ads>(u.kind==='sniper'?.90:.72),mg))return false;
 recoil(f,u,mg);return true
}
export function recoil(f,u,mg=false){
 let mode=modes[u.kind],mult=(u.posture==='prone'?.49:u.crouch?.74:1)*(1-.29*f.ads)*(u.lift>0?1.65:1);
 // A controlled first round, then a repeatable rightward climb in a long burst.
 let chain=u.kind==='assault'?clamp((u.heat-.36)/1.44,0,1):0;
 let lift=(mg?.006:mode.up)*mult*(.95+.10*Math.random()+.26*chain);
 let side=(Math.random()-.49+chain*.37)*mode.side*mult;
 f.roll=clamp(f.roll+side*2.2-lift*.26,-.032,.032);
 // A damped deflection in the firing axis, with a small amount of lasting climb.
 f.pull+=lift*54;f.push+=side*56;
 u.pitch=clamp(u.pitch+lift*(.14+chain*.12),-1.32,u.kind==='tank'?.47:1.33);
 f.kick=Math.min(1.72,f.kick*.55+(mg?.37:mode.bloom)*mult);
 if(!mg&&u.kind==='sniper')f.boltAge=0;
 f.eject=!mg&&u.kind!=='sniper';f.fresh=true;f.flash=.054;f.shake=Math.max(f.shake,mg?.002:mode.bloom*.006);
 return true
}
export function drive(s,f,u,keys,dt){
 if(u.kind==='tank')traverseTank(u,f.tankYaw??u.angle,f.tankPitch??u.pitch,dt);
 if(u.kind==='plane'){
  u.angle+=(+keys.has('KeyD')-keys.has('KeyA'))*1.6*dt;
  u.pitch=clamp(u.pitch,-.96,.24);
  const speed=keys.has('KeyS')?18:keys.has('KeyW')?38:spec.plane.speed;
  fly(s,u,dt,speed);
  f.ads=damp(f.ads,+f.aim,9,dt);f.tilt=damp(f.tilt,-.31*Math.sin(u.angle-u.hull),8,dt);
  f.kick*=Math.exp(-15*dt);f.shake*=Math.exp(-13*dt);f.shock*=Math.exp(-7*dt);
  if(!s.client&&(f.held||f.trigger>0)){
   if(fire(s,f,u))f.trigger=0;else f.trigger=Math.max(0,f.trigger-dt)
  }
  return
 }
 if(u.climb){f.travelX=f.travelZ=f.ads=0;return}
 const held=k=>keys.has(k),tank=u.kind==='tank'||u.kind==='hunter'||u.kind==='transport',lat=u.kind==='transport'?0:+held('KeyD')-held('KeyA'),forward=+held('KeyW')-held('KeyS');
 let shift=held('ShiftLeft')||held('ShiftRight'),blocked=f.frag||u.vault>0||u.swing>0||f.throwTime>.1;
 f.run=!tank&&shift&&forward>0&&!f.aim&&!f.held&&!blocked&&!u.crouch&&!u.reload&&u.suppressed<=0&&f.trigger<=0;
 f.sprint=damp(f.sprint,+f.run,f.run?8.7:f.held||f.aim?18:12,dt);
 f.grenadeRaise=damp(f.grenadeRaise,+(!!f.frag),f.frag?13:19,dt);
 const marksman=u.kind==='sniper'&&!emplaced(s,u);
 const prev=f.boltAge;f.boltAge+=dt;
 if(marksman&&prev<.61&&f.boltAge>=.61)f.eject=true;
 let raising=u.kind!=='transport'&&f.aim&&!u.reload&&!blocked&&!f.run;
 if(marksman&&f.boltAge>.23&&f.boltAge<1.07)raising=false;
 f.ads=damp(f.ads,raising?1-f.sprint*.52:0,raising?modes[u.kind].raise:20,dt);
 if(marksman){
  // Breath belongs to the soldier. Releasing the key early saves the rest.
  u.air??=1;u.recover??=0;
  const steady=!!raising&&shift&&f.ads>.82&&!lat&&!forward&&u.lift<=0&&u.suppressed<=0&&u.recover<=0;
  if(steady){
   u.air=Math.max(0,u.air-dt/3.6);
   if(!u.air)u.recover=3.2
  }else{
   u.recover=Math.max(0,u.recover-dt);
   u.air=Math.min(1,u.air+dt/4.8)
  }
  f.steady=steady&&u.air>0;
  f.focus=damp(f.focus,+f.steady,10,dt)
 }else f.focus=damp(f.focus,+(!!raising&&shift&&!tank),8,dt);
 let len=Math.hypot(lat,forward),speed=spec[u.kind].speed*(u.disabledUntil>s.t?.52:1)*(u.suppressed>0?.38:1)*
 (u.posture==='prone'?.235:u.crouch?.5:f.run?1.56:forward<0?.77:1)*(1-f.ads*(marksman?.74:tank?.18:.42))*
 (u.swing>0?.45:u.reload>0?.82:1);
 let l=speed/Math.max(1,len),c=Math.cos(u.angle),v=Math.sin(u.angle);
 const oldForward=v*f.travelX-c*f.travelZ;
 let accel=u.lift>0?3.3:u.kind==='hunter'&&!len?24:tank?7:u.posture==='prone'?14:len?f.run?11:19:22;
 f.travelX=damp(f.travelX,l*(c*lat+v*forward),accel,dt);
 f.travelZ=damp(f.travelZ,l*(v*lat-c*forward),accel,dt);
 f.strafe=damp(f.strafe,lat,12,dt);
 // The shoulder follows changes in velocity while the aim axis stays direct.
 const change=v*f.travelX-c*f.travelZ-oldForward;
 f.surge=clamp((f.surge+change*.0075)*Math.exp(-dt*10),-.04,.04);
 f.brake=damp(f.brake,u.vault>0?0:clamp((u.vy||0)*.19,-1,1),14,dt);
 let step=0;
 if(u.vault<=0&&Math.hypot(f.travelX,f.travelZ)>.06){
  step=travel(s,u,f.travelX*dt,f.travelZ*dt);
  if(tank&&step>.00001&&(v*f.travelX-c*f.travelZ)<0)u.hull+=Math.PI
 }
 let weight=u.posture==='prone'?1.78:u.crouch?1.29:1-.28*f.sprint;
 f.pace=damp(f.pace,u.lift>0?0:Math.min(1,step/dt/Math.max(.1,speed)),13,dt);
 if(!u.lift)f.step+=step*weight*2.37;
 f.stride=f.pace*(1-.86*f.ads);
 f.sideStep=tank?0:(.017+.013*f.sprint)*Math.sin(f.step)*f.stride;
 let index=Math.floor(f.step/Math.PI);
 if(index>f.stepCount){f.stepCount=index;if(!s.online||s.client)s.events.push({type:'foot',from:u,fast:f.run})}
 const landing=Math.sin(Math.PI*u.landing/.24);
 f.bob=tank?0:(Math.sin(2*f.step-.65)+.13*Math.sin(4*f.step))*f.stride*(u.posture==='prone'?.012:.019+.017*f.sprint);
 f.bob-=.078*landing;
 f.heave=damp(f.heave,landing*.042-.022*f.brake,20,dt);
 f.roll*=Math.exp(-dt*16);
 f.draw=damp(f.draw,0,10,dt);f.throwTime=Math.max(0,f.throwTime-dt);
 f.swayX=damp(f.swayX,0,12,dt);f.swayY=damp(f.swayY,0,12,dt);
 f.ringing=damp(f.ringing,0,1.8,dt);f.pressure=damp(f.pressure,0,3.7,dt);f.shock=damp(f.shock,0,7,dt);
 let k=marksman?16:tank?15:u.kind==='assault'?24:22;
 // Analytic critically damped spring. The response stays the same on uneven frame rates.
 for(let [x,w] of [['rise','pull'],['drift','push']]){
  let b=f[w]+k*f[x],p=Math.exp(-k*dt);
  f[x]=(f[x]+b*dt)*p;f[w]=(f[w]-k*b*dt)*p
 }
 let sway=tank?0:(u.posture==='prone'?.00043:u.crouch?.00096:.0019)*(1+.68*f.pace)*(1-.78*f.focus);
 if(marksman)sway=(u.posture==='prone'?.00094:u.crouch?.00186:.00345)*(1+1.7*f.pace+.64*+(u.recover>0)+1.2*+(u.suppressed>0))*(1-.95*f.focus);
 f.breath=sway*Math.sin(s.t*2.3);f.breathYaw=sway*Math.cos(s.t*1.51)*.74;
 f.tilt=damp(f.tilt,tank?0:(-.023*lat*(1-.77*f.ads)+.0058*Math.sin(f.step)*f.stride+.014*f.surge),12,dt);
 if(s.client)return;
 if(f.trigger>0||f.held&&(u.kind!=='rifle'&&u.kind!=='sniper'||emplaced(s,u))){
  if(fire(s,f,u))f.trigger=0;else f.trigger=Math.max(0,f.trigger-dt)
 }
 if(u.kind==='tank'&&held('KeyG'))fire(s,f,u,true)
}
// Optional quick start. Both armies still use the ordinary economy, orders and victory rules.
// Let the player orient at spawn, then bring the patrol online together.
// Assisted starts keep their longer grace period.
const patrolDelay=(s,i)=>[.95,.68,.53][s.level]+i*.085;
export function ridgeStart(s,town=false){
 const humans=s.assistSide;
 for(const side of [0,1]){
  const units=army(s,side),k=side?-1:1,foe=!s.versus&&side!==humans;
  const slots=town?[[-118,21],[-111,18],[-102,16],[-94,7.1],[-104,74]]:
   [[0,19],[-4,12],[4,24],[-12,29.2],[40,65]];
  const n=foe&&s.level<=0?s.rules.center??4:5;
  units.slice(0,n).forEach((u,i)=>{
   const [x,z]=slots[i];u.x=x*k+(town?-104*(1-k):0);u.z=z*k;
   u.angle=side?Math.PI:0;u.pitch=0;
   if(town&&i===3){u.deck=3.35;u.angle-=.36;u.pitch=-.085}
   u.cd=s.versus?.12:foe?(s.level<0?3.4+i*.41:patrolDelay(s,i)):.12;
   // Watch the approach from the raised firing step, facing over the parapet.
   if(!town&&u.kind==='sniper'){u.angle-=.12;u.pitch=-.006;return}
   if(s.versus)return;
   // In a battle against AI, leave the first bend or room to the player.
   // These are existing troops, with the same damage and reaction delays.
   if(foe&&i===0){
    if(town){u.x=-104+15*k;u.z=-11*k}
    else{u.x=.62*k;u.z=-4.63*k}
    return
   }
   if(!foe&&!town&&i>0&&i<3){
    if(i===1){u.x=.83*k;u.z=15.2*k;command(s,[u],12*k,12*k)}
    else command(s,[u],-4*k,12*k);
    return
   }
   if(i===4){command(s,[u],town?-104:40,32*k);return}
   if(i===3&&town)return;
   // A raiding party pushes the opposite house. The main force contests the street.
   if(foe&&town&&i===2){
    command(s,[u],-104+14*k,-16.5*k);return
   }
   if(foe&&!town&&i===2){command(s,[u],-12*k,-.5*k);return}
   if(foe||i>0)command(s,[u],town?-104+2*(i-1):i===2?12*k:0,(3+i)*k)
  });
  if(!s.versus&&s.level>=0&&(!foe||s.level===2)){
   for(const j of [0,1]){
    const p=s.major[town?(j?2:1):j*2];
    command(s,units.slice(5+3*j,8+3*j),p.x,p.z)
   }
  }
 }
 return army(s,humans)[0]
}
export function forwardStart(s,town=false){
 if(s.ffa)return army(s,s.assistSide)[0];
 if(s.ridge)return ridgeStart(s,town);
 if(s.large){
  for(const side of [0,1]){
   const sign=side?-1:1,team=army(s,side);
   const delayed=!s.versus&&side!==s.assistSide;
   const positions=[['fort','delta'].includes(s.map)?[6,17]:[0,17],[-4,20],[4,21],[-7,27],[2,77]];
   team.slice(0,delayed&&s.level<0?s.rules.center:5).forEach((u,i)=>{
    u.x=positions[i][0]*sign;u.z=positions[i][1]*sign;
    u.pitch=Math.atan2(1.25-eye(u),Math.abs(2*u.z));u.cd=s.versus?1.4:delayed?(s.level<0?2.2+i*.5:patrolDelay(s,i)):.15;
    if(!s.versus&&i<4&&(i||delayed))command(s,[u],u.x,sign*3)
   });
   if(!s.versus&&!delayed&&s.level>=0)for(const j of [0,1]){
    const p=s.major[j*2];command(s,team.slice(5+3*j,8+3*j),p.x,p.z)
   }
  }
  return army(s,s.assistSide)[0]
 }
 for(let side of [0,1]){
  let group=army(s,side),sign=side?-1:1;
  let positions=side?[[-4,8],[5,-4],[.5,-10],[-8,-8],[3,-81]]:
     [[-4,26.5],[-6.8,22],[.1,21],[-9.4,25.8],[5,86]];
  // The small patrol fights at the yard while the other enemy troops wait for deployment.
  let patrol=side&&s.level<=0;
  group.slice(0,patrol?(s.rules.center??4):5).forEach((u,i)=>{
   [u.x,u.z]=positions[i];u.cd=side&&!s.versus&&s.level>=0?patrolDelay(s,i):
    i===0&&!side?.12:(patrol?(s.level<0?3.4:2.15):1.18)+i*.48;
   if(i)command(s,[u],i===4?0:u.x,5+sign*(i===4?30:1.2))
  });
  if(s.level>=0&&(!side||s.level===2))for(let j=0;j<2;j++){
   let flank=group.slice(5+3*j,8+3*j);let pt=s.major[j*2];command(s,flank,pt.x,pt.z)
  }
  if(side)command(s,[group[0]],-2,4);
 }
 let u=s.men[0],target=army(s,1)[0];
 u.angle=Math.atan2(target.x-u.x,u.z-target.z);
 u.pitch=Math.atan2(ground(target.x,target.z)+1.27-ground(u.x,u.z)-eye(u),dist(u,target));return u
}
