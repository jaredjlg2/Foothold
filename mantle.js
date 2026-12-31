import {near,rayBox} from './navigation.js';
import {canStep,feet} from './ridge-physics.js';
import {inside} from './sim.js';

const cover=new Set(['hedge','bush','truck','cargo','logs','freight']);
const roofs={tank:{w:2.9,d:5.6,h:2.65},transport:{w:2.4,d:5.4,h:2.65}};
const clear=(s,u,x,z,except)=>Math.abs(x)<s.X&&Math.abs(z)<s.Z&&
 !near(s,x,z).some(b=>b!==except&&inside(x,z,b,u.r+.02));

function onRoof(o,x,z,pad=0){
 const a=o.hull||0,c=Math.cos(a),t=Math.sin(a);
 return inside((x-o.x)*c+(z-o.z)*t,(z-o.z)*c-(x-o.x)*t,{x:0,z:0,...roofs[o.kind]},pad)
}

// Look for a reachable lip. The approach and the landing both need clearance.
export function handhold(s,u){
 if(u.deck||u.lift||u.vy||u.climb||u.vault||u.swing||u.landing>0)return;
 const dx=Math.sin(u.angle),dz=-Math.cos(u.angle);
 let best=1.85,hold;
 function check(o,d,mobile){
  if(d>=best)return;
  const x=u.x+dx*(d+.78),z=u.z+dz*(d+.78);
  if(mobile?!onRoof(o,x,z,-.1):!inside(x,z,o,-.1))return;
  const top=mobile?feet(s,o)+roofs[o.kind].h:(o.y??s.ground(o.x,o.z))+o.h;
  if(top-feet(s,u)>3.15||top-feet(s,u)<.45||!clear(s,u,x,z,o))return;
  if(near(s,u.x,u.z).some(b=>b!==o&&rayBox(u.x,u.z,dx,dz,b,u.r*.8)<d+.78))return;
  best=d;hold={o,x,z,top,mobile}
 }
 for(const o of near(s,u.x,u.z))if(cover.has(o.kind))check(o,rayBox(u.x,u.z,dx,dz,o),false);
 for(const o of s.men)if(roofs[o.kind]&&o.hp>0&&Math.hypot(o.x-u.x,o.z-u.z)<5.2){
  const c=Math.cos(o.hull),t=Math.sin(o.hull);
  check(o,rayBox((u.x-o.x)*c+(u.z-o.z)*t,(u.z-o.z)*c-(u.x-o.x)*t,dx*c+dz*t,dz*c-dx*t,{x:0,z:0,...roofs[o.kind]}),true)
 }
 return hold
}

export function mantle(s,u,hold){
 const {o,x,z,top,mobile}=hold;
 u.vault=.4;u.jump={x:u.x,z:u.z,y:feet(s,u)};
 u.perch={o,mobile,x:o.x,z:o.z,angle:o.hull};
 u.x=x;u.z=z;u.deck=top-s.ground(x,z);
 s.events.push({type:'vault',from:u})
}

function drop(s,u,x,z){
 const y=feet(s,u)+u.lift;
 u.x=x;u.z=z;u.deck=0;u.perch=null;
 u.lift=Math.max(0,y-s.ground(x,z));u.path=[];u.repath=0
}

export function roofStep(s,u,x,z){
 const {o,mobile}=u.perch;
 if(!clear(s,u,x,z,o))return false;
 if(mobile?onRoof(o,x,z):inside(x,z,o,u.r+.03)){
  const y=feet(s,u);
  u.x=x;u.z=z;u.deck=y-s.ground(x,z);
  return true
 }
 if(!canStep(s,{...u,deck:0},x,z))return false;
 drop(s,u,x,z);return true
}

// A released soldier needs a walkable position before ground AI resumes.
export function dismount(s,u){
 const {o,mobile}=u.perch;
 if(mobile&&o.hp<=0){drop(s,u,u.x,u.z);return true}
 for(let r=.25;r<=6;r+=.25)for(let i=0;i<16;i++){
  const x=u.x+r*Math.sin(i*Math.PI/8),z=u.z+r*Math.cos(i*Math.PI/8);
  if((!mobile||!onRoof(o,x,z,u.r))&&clear(s,u,x,z)&&!near(s,u.x,u.z).some(b=>b!==o&&rayBox(u.x,u.z,x-u.x,z-u.z,b,u.r)<1)){
   drop(s,u,x,z);return true
  }
 }
 return false
}

export function ride(s,u){
 const p=u.perch,{o,mobile}=p;
 if(!mobile){
  if(!s.blocks.includes(o))drop(s,u,u.x,u.z);
  return
 }
 if(o.hp<=0||!s.men.includes(o)){drop(s,u,u.x,u.z);return}
 const a=p.angle-o.hull,c=Math.cos(a),t=Math.sin(a);
 const x=o.x+(u.x-p.x)*c+(u.z-p.z)*t,z=o.z+(u.z-p.z)*c-(u.x-p.x)*t;
 if(!clear(s,u,x,z,o)){drop(s,u,u.x,u.z);return}
 u.x=x;u.z=z;u.deck=feet(s,o)+roofs[o.kind].h-s.ground(x,z);
 p.x=o.x;p.z=o.z;p.angle=o.hull
}
