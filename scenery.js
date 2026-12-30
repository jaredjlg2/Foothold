import {box,bar,group,cyl,rock,V,PI,wood,iron} from './mesh.js';
import {rng} from './sim.js';

// All trim stays attached to the same baked lot as the original cover.
export function roofDetails(p,o,h,pitch){
 const {w,d}=o,slate=0x484b48,cream=0xc6baa1;
 const slope=Math.atan(pitch);
 for(const k of [-1,1]){
  const x=k*(w/2+.29);
  cyl(p,x,h-.18,0,.09,d+.85,slate,'steel',8,1,PI/2);
  for(const side of [-1,1]){
   const z=side*(d/2-.33);
   cyl(p,k*(w/2+.095),h/2-.13,z,.072,h-.16,slate,'steel',7);
   for(let y=.43;y<h;y+=1.46)cyl(p,k*(w/2+.095),y,z,.089,.064,iron,'steel',7);
   box(p,k*w/4,h+pitch*w/4,side*(d/2+.42),Math.hypot(w/2,pitch*w/2)+.75,.21,.09,cream,'wood',0,0,-k*slope);
   for(let i=0;i<h/.4-1;i++){
    box(p,k*(w/2-.12),.38+i*.4,side*(d/2-.1),i%2?.37:.49,.38,i%2?.49:.37,i%3?cream:0xa7987e,'stone')
   }
  }
  if(o.kind==='warehouse'){
   for(let z=-d/2+2;z<d/2;z+=4)box(p,k*(w/2+.08),h/2,z,.29,h,.43,0x8c6654,'brick');
   for(let z=-d*.33;z<=d*.34;z+=d*.33){
    box(p,k*w*.26,h+pitch*w*.24+.16,z,w*.26,.09,2.12,0x52666b,'steel',0,0,-k*slope);
    for(let j=-2;j<=2;j++)box(p,k*w*.26,h+pitch*w*.24+.22,z+j*.52,w*.27,.055,.052,iron,'steel',0,0,-k*slope)
   }
  }
  const g=group(p,0,0,k*(d/2+.3));if(k<0)g.rotation.y=PI;
  const y=h+.13*w;
  box(g,0,y,-.255,1.04,1.06,.12,0x293130,'steel');
  for(let i=-3;i<=3;i++)box(g,0,y+i*.145,-.15,1.06,.069,.16,0x716a55,'wood',.32);
  box(g,0,y-.56,-.12,1.27,.11,.36,cream,'stone');
  box(g,0,2.83,.19,2.41,.13,1.03,slate,'tile',.21);
  for(const a of [-1,1])bar(g,V(a*.93,2.13,-.22),V(a*.93,2.68,.56),.055,wood,'wood',5);
 }
}
export function railDetails(p){
 for(const k of [-1,1]){
  const g=group(p);if(k<0)g.rotation.y=PI;
  for(const z of [-4.5,-3,3,4.5]){
   box(g,1.58,2.67,z,.06,.098,3.27,0x493e33,'steel',Math.sign(z)*1.13);
   for(const y of [1.32,2.6,4.03])box(g,1.6,y,z,.067,.115,.115,0xb19976,'steel')
  }
  for(let j=0;j<8;j++)box(g,1.565,1.4+j*.36,-5.64,.1,.06,.63,iron,'steel');
  for(let j=0;j<3;j++)box(g,1.59,2.82-j*.18,5.21,.03,.078,j===1?.52:.78,0xd2c298);
  box(g,1.68,2.81,1.19,.08,.53,.07,0xb18e5b,'steel');
  box(g,0,1,6.44,2.92,.32,.23,iron,'steel');
  for(const x of [-.94,.94])cyl(g,x,1,6.67,.24,.34,iron,'steel',10,1,PI/2)
 }
}
export function verge(p,o){
 const rand=rng(Math.floor(Math.abs(321*o.x+543*o.z))+91);
 const len=Math.max(o.w,o.d);
 for(const k of [-1,1]){
  for(let j=0;j<len*2;j++){
   const x=(rand()-.5)*len,z=k*(.43+rand()*.46);
   rock(p,x,.104,z,.14+rand()*.25,.08+rand()*.2,.21,rand()>.45?0x8f694d:0x918c79,'stone',rand(),rand()*3,rand())
  }
  if(o.kind!=='wall')continue;
  for(let j=0;j<=len/2;j++){
   const x=j*2-len/2;
   box(p,x,.51,k*.39,.096,1.05,.11,wood,'wood',0,0,(rand()-.5)*.17);
   if(j>=1)for(const y of [.42,.82])box(p,x-1,y,k*.445,2,.088,.06,0x69543a,'wood',0,0,(rand()-.5)*.05)
  }
 }
}
