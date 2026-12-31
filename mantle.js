import {DECK} from './ridge.js';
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
 for(const o of near(s,u.x,u.z))if(o.kind==='tree'){
  const d=rayBox(u.x,u.z,dx,dz,o,.16);
  if(d<best){
   const grip=branch(s,u,o);
   if(grip){hold=grip;best=d}
  }
 }
 for(const o of s.men)if(roofs[o.kind]&&o.hp>0&&Math.hypot(o.x-u.x,o.z-u.z)<5.2){
  const c=Math.cos(o.hull),t=Math.sin(o.hull);
  check(o,rayBox((u.x-o.x)*c+(u.z-o.z)*t,(u.z-o.z)*c-(u.x-o.x)*t,dx*c+dz*t,dz*c-dx*t,{x:0,z:0,...roofs[o.kind]}),true)
 }
 return hold
}

export function mantle(s,u,hold){
 const {o,x,z,top,mobile}=hold;
 if(o.kind==='tree'){
  u.perch={o,mobile,x,z};
  u.climb={x,z,startX:u.x,startZ:u.z,start:0,end:top-s.ground(x,z),time:0,duration:1.1};
  return
 }
 u.vault=.4;u.jump={x:u.x,z:u.z,y:feet(s,u)};
 u.perch={o,mobile,x:o.x,z:o.z,angle:o.hull};
 u.x=x;u.z=z;u.deck=top-s.ground(x,z);
 s.events.push({type:'vault',from:u})
}

export function drop(s,u,x=u.x,z=u.z){
 const y=feet(s,u)+u.lift;
 if(u.perch?.o.kind==='tree')u.climb=null;
 u.x=x;u.z=z;u.deck=0;u.perch=null;
 u.lift=Math.max(0,y-s.ground(x,z));u.path=[];u.repath=0
}

export function roofStep(s,u,x,z){
 const {o,mobile}=u.perch;
 if(!clear(s,u,x,z,o))return false;
 if(o.kind==='tree'){
  if(!clear(s,u,x,z))return false;
  if(Math.hypot(x-u.perch.x,z-u.perch.z)>.32)drop(s,u,x,z);
  else{u.x=x;u.z=z}
  return true
 }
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
 if(o.kind==='tree'||mobile&&o.hp<=0){drop(s,u,u.x,u.z);return true}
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

// Cross only the panel containing a real opening. Test both the approach
// and the far side so furniture and adjacent buildings still block entry.
export function windowExit(s,u){
 if(u.perch||u.onRoof||u.climb||u.vault||u.lift||u.vy||u.landing>0||u.swing)return;
 const dx=Math.sin(u.angle),dz=-Math.cos(u.angle),level=u.deck||0;
 const local=near(s,u.x,u.z);
 function opening(px,pz,nx,nz,width,wall){
  const dist=(px-u.x)*nx+(pz-u.z)*nz,face=dx*nx+dz*nz;
  if(Math.abs(face)<.68||dist*face<=0||dist/face>1.95||level&&face<0)return;
  const along=(u.x-px)*nz-(u.z-pz)*nx;
  const hit=along+dist/face*(dx*nz-dz*nx);
  if(Math.abs(hit)>width/2-.14||Math.abs(along)>width/2+.25||width<2*u.r+.04)return;
  const shift=Math.max(-width/2+u.r,Math.min(width/2-u.r,hit));
  const side=Math.sign(face),x=px+shift*nz+nx*side*1.06,z=pz-shift*nx+nz*side*1.06;
  if(!clear(s,u,x,z)||Math.abs(s.ground(x,z)-s.ground(u.x,u.z))>.8)return;
  if(local.some(b=>b!==wall&&rayBox(u.x,u.z,x-u.x,z-u.z,b,u.r*.9)<1))return;
  if(s.men.some(a=>a!==u&&a.hp>0&&!a.deck&&Math.hypot(a.x-x,a.z-z)<a.r+u.r))return;
  return {x,z}
 }
 for(const r of s.rooms){
  if(r.tower||r.nest||!inside(u.x,u.z,r,2))continue;
  for(const w of r.windows){
   if(!w.sill||Math.abs(w.y-level)>.04)continue;
   const nx=w.side?w.k:0,nz=w.side?0:w.k;
   const px=r.x+(nx?nx*(r.w/2-.15):w.center),pz=r.z+(nz?nz*(r.d/2-.15):w.center);
   const wall=r.blocks.find(b=>b.style==='wall'&&inside(px,pz,b,.01));
   if(!wall)continue;
   const target=opening(px,pz,nx,nz,w.size,wall);
   if(target)return target
  }
 }
 if(s.ridge&&(!level||Math.abs(level-DECK)<.04))for(const b of local){
  if(b.kind!=='facade'||!b.window||b.i===b.house.sign&&!b.t)continue;
  const target=opening(b.x,b.z,b.i,b.j,2.24,b);
  if(target)return target
 }
}

export function throughWindow(s,u,{x,z}){
 const y=feet(s,u);
 u.jump={x:u.x,z:u.z,y,window:true};u.vault=.4;
 u.x=x;u.z=z;u.deck=0;u.lift=Math.max(0,y-s.ground(x,z));
 s.events.push({type:'vault',from:u})
}

// Keep the soldier beside the trunk so the trunk still stops bullets.
function branch(s,u,o){
 const d=Math.hypot(u.x-o.x,u.z-o.z);
 if(!d||o.height<4)return;
 const a=Math.atan2(u.x-o.x,u.z-o.z);
 for(const offset of [.56,-.56,0]){
  const x=o.x+1.23*Math.sin(a+offset),z=o.z+1.23*Math.cos(a+offset);
  if(!clear(s,u,x,z)||near(s,u.x,u.z).some(b=>rayBox(u.x,u.z,x-u.x,z-u.z,b,u.r*.95)<1))continue;
  const top=s.ground(o.x,o.z)+Math.min(3.4,(o.height||6)*.41);
  if(top-s.ground(x,z)>1.5)return {o,x,z,top,mobile:false}
 }
}
