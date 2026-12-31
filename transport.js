import {dist,order,takeControl,inside,posture} from './sim.js';
import {rayBox} from './navigation.js';
import {canStep} from './ridge-physics.js';

export const seats=5;
export const vehicle=u=>u.kind==='hunter'||u.kind==='tank'||u.kind==='transport'||u.kind==='plane';
export const loadCount=t=>t.cargo?.length??t.passengers??0;
export const aboardCount=(s,k)=>s.men.reduce((n,u)=>n+(u.side===k&&u.kind==='transport'?loadCount(u):0),0);
const eligible=(u,t)=>u.hp>0&&u.side===t.side&&!u.building&&!vehicle(u)&&!u.climb&&!u.deck&&!u.vault&&!u.lift&&!u.aboard;
const pending=(u,t)=>u.order?.board===t.id;
export function canEmbark(s,u,t){
 return t?.kind==='transport'&&t.hp>0&&eligible(u,t)&&loadCount(t)<seats&&dist(u,t)<=4.8&&
  !s.blocks.some(o=>rayBox(u.x,u.z,t.x-u.x,t.z-u.z,o,u.r)<1)
}
export function embark(s,u,t){
 takeControl(u);posture(u,'stand');u.aboard=t.id;
 (t.cargo??=[]).push(u);
 for(const a of s.men){
  if(a.aim===u){a.aim=null;a.scan=0}
  if(a.order?.target===u)a.order.target=null
 }
}
export function boardTeam(s,side,truck,team,commander){
 if(!truck||truck.kind!=='transport'||truck.hp<=0||truck.side!==side)return 'Choose a friendly truck';
 const free=seats-loadCount(truck)-s.men.filter(a=>a.hp>0&&pending(a,truck)).length;
 if(free<=0)return 'Truck full or seats reserved';
 const group=team.filter(a=>eligible(a,truck)&&!a.pilot&&a!==s.controlled&&!pending(a,truck))
  .sort((a,b)=>dist(a,truck)-dist(b,truck)).slice(0,free);
 if(group.length&&!truck.pilot&&truck!==s.controlled)takeControl(truck);
 for(const a of group){
  const leg=order(s,a,truck.x,truck.z,null,true);
  leg.board=truck.id;leg.byMap=true;
  if(s.leads){a.bot=0;a.humanOrder=true;s.scores.assign(a,commander,side)}
 }
 return group.length?'Boarding truck · '+group.length+' assigned':'Select infantry on the ground'
}
export function boarding(s,u,leg){
 const t=s.men.find(a=>a.id===leg.board);
 if(!t||t.hp<=0||loadCount(t)>=seats){takeControl(u);return true}
 if(canEmbark(s,u,t)){embark(s,u,t);return true}
 if(dist(leg,t)>1){leg.x=t.x;leg.z=t.z;u.repath=0}
 return false
}
export function unload(s,t,wreck=false){
 if(t.kind!=='transport')return;
 for(const a of s.men)if(pending(a,t))takeControl(a);
 if(!t.cargo?.length)return 'Truck empty';
 const left=[];
 for(const u of t.cargo){
  let spot;
  for(let i=0;i<64;i++){
   const a=t.hull+Math.PI+i*2.4,r=3.4+Math.floor(i/12)*.75;
   const x=t.x+r*Math.sin(a),z=t.z-r*Math.cos(a);
   if(Math.abs(x)>s.X-u.r||Math.abs(z)>s.Z-u.r||!canStep(s,u,x,z))continue;
   if(s.blocks.some(b=>rayBox(t.x,t.z,x-t.x,z-t.z,b,u.r+.05)<=1)||s.rooms.some(b=>inside(x,z,b,u.r)))continue;
   if(s.men.some(b=>b!==t&&!b.aboard&&b.hp>0&&dist({x,z},b)<u.r+b.r+.15))continue;
   spot={x,z};break
  }
  if(!spot&&!wreck){left.push(u);continue}
  Object.assign(u,spot||{x:t.x,z:t.z},{aboard:0,angle:t.hull,hull:t.hull,cd:Math.max(u.cd,wreck?2:.65)});
  if(wreck){u.hp=Math.max(1,Math.floor(u.hp*.5));u.suppressed=3;u.quiet=0}
  if(!s.men.includes(u))s.men.push(u)
 }
 t.cargo=left;
 return left.length?'Exit blocked · '+left.length+' aboard':'Infantry unloaded'
}
