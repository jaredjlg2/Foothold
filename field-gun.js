import {group,box,cyl,bar,bake,V,PI,metal,coal} from './mesh.js';
import {art} from './library.js';
import {infantryBody} from './figures.js';

// The carriage rolls independently of the recoiling breech and barrel.
export function fieldGun(side,first=false){
 const p=group(),frame=group(p),gun=group(p,0,1.29,0);
 const paint=side?0x655849:0x50616a,edge=side?0x817359:0x73828a;
 const tube=(z,r,l,c)=>cyl(gun,0,0,z,r,l,c,'steel',20,1,PI/2);
 box(frame,0,.64,0,1.85,.18,.31,paint,'steel');
 box(frame,0,.88,0,.72,.38,.68,paint,'steel');
 box(frame,0,.42,-.4,1.52,.32,.06,paint,'steel',-.16);
 box(frame,0,.23,-.43,1.46,.08,.08,metal,'steel');
 box(gun,0,-.16,-.57,.28,.18,1.84,paint,'steel');
 box(gun,0,0,.31,.36,.32,.72,edge,'steel');
 box(gun,0,0,.69,.24,.24,.08,metal,'steel');
 tube(-1.94,.088,3.84,paint);tube(-.66,.124,1.26,edge);
 tube(-3.53,.113,.11,metal);tube(-3.77,.164,.32,paint);
 tube(-3.94,.116,.02,coal);
 for(const k of [-1,1]){
  box(gun,k*.164,0,-3.78,.018,.11,.16,coal,'steel');
  box(frame,k*.275,1.125,-.27,.53,.97,.054,paint,'steel',-.11);
  box(frame,k*.756,1.126,-.15,.48,.94,.05,paint,'steel',-.11,-k*.49);
  box(frame,k*.275,1.61,-.32,.54,.028,.07,edge,'steel');
  for(const x of [.19,.47])for(const y of [.85,1.45])
   cyl(frame,k*x,y,-.29-.11*(y-1.12),.024,.09,metal,'steel',8,1,PI/2);
  bar(frame,V(k*.31,.61,.03),V(k*.88,.14,2.73),.097,paint,'steel',8);
  box(frame,k*.88,.16,2.75,.44,.32,.16,edge,'steel',-.23,k*.25);
  if(first)continue;
  const wheel=group(p,k*.95,.57,0);
  cyl(wheel,0,0,0,.565,.21,coal,'steel',32,1,0,PI/2);
  cyl(wheel,0,0,0,.452,.223,paint,'steel',28,1,0,PI/2);
  cyl(wheel,k*.12,0,0,.366,.03,metal,'steel',24,1,0,PI/2);
  cyl(wheel,k*.15,0,0,.138,.12,edge,'steel',16,1,0,PI/2);
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   bar(wheel,V(k*.15,0,0),V(k*.15,.435*Math.cos(a),.435*Math.sin(a)),.044,paint,'steel')
  }
  bake(wheel);wheel.name='wheel'+k;
  const crew=infantryBody(art,side);crew.position.set(k*.53,0,k<0?.83:1.24);
  crew.rotation.y=k*.33;crew.scale.setScalar(.94);p.add(crew)
 }
 cyl(frame,-.325,1.45,-.03,.079,.45,metal,'steel',14,1,PI/2);
 cyl(frame,-.325,1.45,.2,.056,.015,coal,'steel',14,1,PI/2);
 bake(frame);bake(gun);gun.name='breech';
 return {p,gun}
}
