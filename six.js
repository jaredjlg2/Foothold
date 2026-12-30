// Six Roads. Every spoke has the same distance to the ring road and its nearest
// junction. Two neighboring armies approach each victory point from opposite sides.
import {onRoad} from './front.js';
export const sixRadius=435,sixBounds={X:480,Z:560};
const {X,Z}=sixBounds;
export const posts=['South','Southwest','Northwest','North','Northeast','Southeast'];
export const colors=['#8fcff7','#ff876e','#ffd15c','#d4a0ff','#5be0b0','#ff8abb'];
export const relativeSide=(k,home,count)=>k<0?k:(k-home+count)%count;
export const angle=k=>-k*Math.PI/3;
export function spoke(k,r,offset=0){
 const a=angle(k),sin=Math.sin(a),cos=Math.cos(a);
 return {x:r*sin+offset*cos,z:r*cos-offset*sin}
}
export const starts=posts.map((_,k)=>spoke(k,sixRadius));
export const homePoint=(k,radius=sixRadius)=>spoke(k,radius-11);
export const facingIn=k=>(Math.round(angle(k)*2/Math.PI)+4)%4;
export const sectors=[
 ...['Chapel','Foundry','Orchard'].map((name,i)=>({...spoke(.5+2*i,156),name,code:'ABC'[i],sup:1.3,fuel:.4})),
 ...posts.map((name,k)=>({...spoke(k,368),name:name+' depot',code:'S',sup:1.25,fuel:.1,aux:true})),
 ...posts.map((name,k)=>({...spoke(k+.5,254),name:name+' fuel yard',code:'F',sup:0,fuel:.52,aux:true}))
];
const xy=({x,z})=>[x,z];
export const sixRoads=[
 ...posts.map((_,k)=>[8,xy(spoke(k,528)),xy(spoke(k,368)),xy(spoke(k,261,6)),xy(spoke(k,156)),xy(spoke(k,93,-4)),[0,0]]),
 ...[156,254,368].map(r=>[5,...Array.from({length:13},(_,i)=>xy(spoke(i/2,r)))]),
 ...posts.map((_,k)=>[5,xy(spoke(k+.5,432)),xy(spoke(k+.5,254)),xy(spoke(k+.5,156)),xy(spoke(k+.5,15))])
];
// Mild ridges between approaches, level construction ground around each HQ.
export function sixGround(x,z){
 const r=Math.sqrt(x*x+z*z);
 return 1.3*Math.cos(.046*r)+.38*Math.cos(.082*x)*Math.cos(.082*z)+.64*Math.sin(.032*x)*Math.sin(.045*z)
}
export function sixProps(){
 const out=[];
 let seed=681;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function add(kind,{x,z},w,d,h,extra={}){
  if(Math.abs(x)+w/2>X||Math.abs(z)+d/2>Z||
   out.some(o=>Math.abs(x-o.x)<(w+o.w)/2+1.1&&Math.abs(z-o.z)<(d+o.d)/2+1.1))return;
  out.push({kind,x,z,w,d,h,...extra})
 }
 for(let k=0;k<6;k++){
  const flank=Math.abs(Math.sin(angle(k)))>.6;
  const cover=(type,r,x,w,d,h)=>add(type,spoke(k,r,x),flank?d:w,flank?w:d,h);
  // A second belt of small farms breaks up the long approaches to the fuel ring.
  cover('wall',286,9,8,.85,1.28);
  cover('bags',250,-9,6,1,1);
  cover('truck',240,14,2.4,5.6,2.7);
  cover('logs',202,-12,8,3.4,2.15);
  add('home',spoke(k,280,24),10,12,7.2,{variant:k%3,turn:(k+1)%4});
  add('debris',spoke(k,240,-24),12,10,3.6);
  add('cargo',spoke(k+.5,302,-10),5,4,2);
  add('bags',spoke(k+.5,358,9),6,1,1);
  add('hedge',spoke(k+.5,342,-18),flank?20:2.6,flank?2.6:20,2.4);
  add('logs',spoke(k+.5,225,11),8,3.2,2.1);
  // Gaps at both ends of the hedges leave vehicles room to turn.
  cover('bags',374,-6,6,1,1);cover('wall',361,7,6,.8,1.2);
  cover('logs',326,10,8,3.2,2.15);cover('hedge',299,-14,2.6,21,2.45);
  cover('bags',222,-8,7,1,1);cover('wall',163,9,8,.8,1.2);
  add('home',spoke(k,326,-23),11,12,7,{variant:(k+1)%3,turn:k%4});
  add('debris',spoke(k,192,19),12,10,3.6);
  add('cargo',spoke(k+.5,263,-9),5,4,2);
  add('truck',spoke(k+.5,244,8),2.4,5.6,2.75);
  add('tower',spoke(k+.5,273,15),4,4,7);
  add('wall',spoke(k+.5,322,8),9,.8,1.2);
  add('hedge',spoke(k+.5,416,-18),flank?19:2.6,flank?2.6:19,2.4);
  cover('hedge',118,-15,2.5,16,2.35);cover('logs',96,13,7,3.3,2.2);
  cover('bags',61,9,6,1,1);cover('cargo',31,-9,4,4,2);
  add('home',spoke(k,118,22),10,11,7.4,{variant:k%3,turn:k%4});
  add('debris',spoke(k+.5,45),10,9,3.6);
  add('home',spoke(k+.5,389,14),11,12,7.6,{variant:(k+1)%3,turn:(k+1)%4});
  add('truck',spoke(k+.5,405,6),2.4,5.6,2.75);
  add('hedge',spoke(k+.5,207,-9),flank?14:2.6,flank?2.6:14,2.4)
 }
 for(let i=0;i<3;i++){
  let k=.5+i*2;
  add(['church','warehouse','farm'][i],spoke(k,171,-12),11,13,[12,8,7][i]);
  add(['debris','waterTower','shed'][i],spoke(k,170,12),i===1?4:9,i===1?4:10,i===1?11:5);
  for(let sign of [-1,1]){
   add('bags',spoke(k,153,sign*8),i===1?1:5,i===1?5:1,1);
   add('wall',spoke(k,146,sign*5),i===1?6:.8,i===1?.8:6,1.2);
   add('cargo',spoke(k,184,sign*7),4,4,2)
  }
 }
 // Copse clusters shelter infantry moving between adjacent command posts.
 for(let i=0;i<320;i++){
  let x0=(rand()*2-1)*X,z0=(rand()*2-1)*Z;
  for(let n=0;n<6;n++){
   const x=x0+rand()*26-13,z=z0+rand()*26-13,p={x,z};
   if(x*x+z*z<30*30||onRoad(x,z,2,sixRoads)||starts.some(h=>Math.hypot(x-h.x,z-h.z)<34)||
    sectors.some(h=>Math.hypot(x-h.x,z-h.z)<12))continue;
   add('tree',p,.78,.78,5.6,{height:7+rand()*8,poplar:rand()<.3,turn:rand()*6.283})
  }
 }
 return out
}
