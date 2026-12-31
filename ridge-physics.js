import {bay,DECK,houseAt,levelAt,ridgeSurface} from './ridge.js';
import {rayBox} from './navigation.js';

export const feet=(s,o)=>(o.yBase??s.ground(o.x,o.z))+(o.deck||0);
export function canStep(s,u,x,z){
 if(!s.ridge)return true;
 if(u.kind==='hunter'||u.kind==='tank'||u.kind==='transport')return !bay(x,z)&&!houseAt(x,z);
 if(x>-79&&!(u.deck>0))return true;
 const deck=levelAt(x,z,u.deck);
 if(Math.abs(deck-(u.deck||0))>.63)return false;
 const h=houseAt(x,z);
 if(h&&deck>.01&&(Math.abs(x-h.x)>5.47||Math.abs(z-h.z)>5.47))return false;
 return true
}
// Ground orders always have a way back out of the upper storey.
export function stairsOut(u){
 const h=houseAt(u.x,u.z);if(!h||!u.deck)return;
 const k=h.sign,a=(u.x-h.x)*k,b=(u.z-h.z)*k;
 const mark=(x,z)=>({x:h.x+x*k,z:h.z+z*k});
 if(a>3.7||a>3&&b>=-3.36)return mark(4.42,4.54);
 if(b>-3.6)return mark(1.9,-4.39);
 return mark(4.42,-4.35)
}
export function solid(o,x,y,z){
 if(y<-.25||y>o.h)return false;
 if(o.kind==='slit')return y<1.07||y>2.1||Math.abs(x-o.x)>3.35;
 if(o.kind==='facade'){
  const a=Math.abs(o.i?z-o.z:x-o.x);
  if(o.door&&y<2.67&&a<1.4)return false;
  if(o.door&&y<2.67)return true;
  if(o.house&&o.i===o.house.sign&&o.t===0)return true;
  const l=y>=DECK?y-DECK:y;
  if(l>.87&&l<2.49&&a<1.12)return false
 }
 return true
}
// A slab can be hit through its top or underside even when the ray starts
// directly above it. Windows and embrasures share their rendered openings.
export function obstacle(s,o,x,y,z,dx,dy,dz,max){
 let t=rayBox(x,z,dx,dz,o);
 if(t>=max)return Infinity;
 const base=o.y??s.ground(o.x,o.z),low=o.air?0:-.24;
 let h=y+t*dy-base;
 if(h<low||h>o.h){
  if((h<low&&dy<=0)||(h>o.h&&dy>=0))return Infinity;
  t=((h<low?low:o.h)+base-y)/dy;
  if(t>=max||Math.abs(x+t*dx-o.x)>o.w*.5+.001||Math.abs(z+t*dz-o.z)>o.d*.5+.001)return Infinity;
  h=Math.max(0,Math.min(o.h,y+t*dy-base))
 }
 return solid(o,x+t*dx,h,z+t*dz)?t:Infinity
}
export function clearRay(s,from,to,y,y2){
 let dx=to.x-from.x,dz=to.z-from.z,dy=y2-y;
 for(const o of s.solids){
  if(o===from||o===to)continue;
  if(obstacle(s,o,from.x,y,from.z,dx,dy,dz,1)<1)return false
 }
 if(Math.min(y,y2)>12.1)return true;
 const d=Math.hypot(dx,dz);
 for(let i=1;i<d;i+=1.2){
  const f=i/d;
  if(y+dy*f<s.ground(from.x+dx*f,from.z+dz*f))return false
 }
 return true
}
export function breakCover(s,x,z,y,damage,r,direct,fragment){
 if(!s.ridge)return [];
 let gone=[];
 for(const o of s.fragile){
  if(s.breaches.includes(o.breakId))continue;
  const d=Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w/2),Math.max(0,Math.abs(z-o.z)-o.d/2),
   Math.max(0,Math.abs(y-(o.y??s.ground(o.x,o.z))-1.45)-1.65));
  if(d>r&&o!==direct)continue;
  // A shell on the upper floor chips the facade. Direct ground hits open a breach.
  o.strength-=damage*(fragment?.37:1)*(direct===o?1:Math.max(0,1-d/r))*(o.kind==='facade'&&y>3.62?.36:1);
  if(o.strength<=0)gone.push(o.breakId)
 }
 return gone
}
export function breach(s,ids){
 if(!s.ridge||!ids?.length)return;
 const set=new Set(ids);s.breaches.push(...ids);
 s.props=s.props.filter(o=>!set.has(o.breakId));
 // A breached lower bay leaves an intact firing position above the opening.
 for(const o of s.fragile)if(set.has(o.breakId)&&o.kind==='facade')
  s.props.push({...o,pass:true,air:true,breakId:null,y:.25+DECK,h:DECK,upper:true});
 return true
}
export function rim(s,x,z){
 return s.ridge&&bay(x,z)?ridgeSurface(x,z):s.ground(x,z)
}
