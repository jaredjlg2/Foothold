// The Val de Saire front. Roads, crossings and occupied footprints are shared by the renderer and navigation.
export const X=168,Z=196,HQ=161,RIVER=57,CAP=9.6,LIMIT=200,BUILD=32;
export const bridges=[-144,-72,0,72,144];
export const flags=[
 {x:-106,z:-6,code:'A',name:'Saint-Roch',sup:2,fuel:0},
 {x:0,z:5,code:'B',name:'Freight yard',sup:1,fuel:.5},
 {x:107,z:0,code:'C',name:'Sawmill',sup:0,fuel:.93},
 ...[-1,1].flatMap(k=>[{x:-70,z:72*k,name:'Supply cache',code:'S',sup:1.5,fuel:0,aux:true},{x:85,z:72*k,name:'Fuel dump',code:'F',sup:0,fuel:.58,aux:true}])
];
export const roads=[
 [8,[0,-220],[0,-133],[-4,-102],[2,-62],[3,-23],[0,4],[-2,45],[3,74],[1,118],[0,162],[0,220]],
 [7,[-103,-220],[-103,-138],[-105,-115],[-106,78],[-97,124],[-102,220]],
 [7,[110,-220],[109,-132],[102,-96],[108,-63],[103,-34],[107,4],[101,48],[108,88],[98,137],[105,220]],
 [8,[-225,-6],[-106,-6],[-57,-6],[-24,2],[0,5],[37,0],[57,0],[114,0],[225,14]],
 ...[-1,1].flatMap(k=>[
  [5,[-217,72*k],[-101,72*k],[-66,72*k],[-24,77*k],[18,70*k],[52,72*k],[100,72*k],[165,79*k]],
  [6,[-222,143*k],[-88,138*k],[-9,145*k],[63,144*k],[135,144*k],[214,136*k]],
  [5,[-102,133*k],[-70,105*k],[-70,72*k],[-36,39*k],[-31,3*k]],
  [4,[0,128*k],[-24,104*k],[-68,72*k]],
  [5,[1,113*k],[35,87*k],[54,72*k]],
  [4,[110,3*k],[133,34*k],[131,103*k],[104,144*k]],
  [4,[85,72*k],[81,45*k],[107,2*k]],
  [4,[-150,165*k],[-135,75*k],[-133,-8*k]],
  [4,[-77,76*k],[-81,30*k],[-84,2*k]]
 ])
];
export const ground=(x,z)=>{
 let dx=Math.abs(x-RIVER);
 let ridge=.61*Math.sin((x+z)*.047)+.53*Math.sin(z*.067)*Math.cos(x*.073)+.112*Math.sin(x*.29)*Math.sin(z*.13);
 let ramp=Math.min(1,Math.max(0,(dx-7)/15));
 if(dx<7.1&&bridges.some(b=>Math.abs(b-z)<7.15))return 0;
 return ridge*ramp-Math.min(1,Math.max(0,(6.4-dx)/2.7))*1.02
};
export function onRoad(x,z,extra=0,network=roads){
 for(let [w,...points] of network)for(let j=1;j<points.length;j++){
  let [a,b]=points[j-1],[c,d]=points[j],u=c-a,v=d-b,t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
  if((x-a-t*u)**2+(z-b-t*v)**2<(w/2+extra)**2)return true
 }
 return false
}
export function battlefield(){
 let seed=370,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),list=[];
 function add(kind,x,z,w,d,h,extra){list.push({kind,x,z,w,d,h,...extra})}
 function block(kind,x,z,w,d,h,variant=0,turn=0){add(kind,x,z,w,d,h,{variant,turn})}
 let last=-Z-3;
 for(let b of bridges.concat([Z+10])){
  let end=b-7.5;add('river',RIVER,(last+end)/2,10.4,end-last,-1.5);last=b+7.5
 }
 // Old town. Alternating street widths and alleys around the church square.
 block('church',-124,-23,11,18,12);
 for(let i=0;i<4;i++)for(let j=0;j<8;j++){
  let x=[-148,-121,-94,-69][i],z=[-90,-57,-36,-17,14,34,56,94][j];
  if(i===1&&(j===2||j===3)||Math.hypot(x+106,z+6)<18||i===3&&j===7)continue;
  let turn=(i+j)%4,type=(i*3+j)%5;
  let d=type===1?16:13,w=type===1?6.8:8.7;
  if(turn%2)[w,d]=[d,w];
  if(type===3)block('debris',x,z,12,11,3.6);
  else if(type===4)block('farm',x,z,8.8,11.1,7.4,j%3);
  else block('home',x,z,w,d,type===1?6.8:9.5,type,turn)
 }
 for(let k of [-1,1]){
  for(let x of [-146,-121,-93,-69]){
   if(x===-121&&k<0)continue;
   add('wall',x,5*k-5.8,10.7,.84,1.14)
  }
  add('bags',-111,12*k-6,7,1.3,.98);add('bags',-101,24*k-6,8,1,.98);
  add('hedge',-47,22*k,2.7,24,2.35);
  add('hedge',-50,51*k,20,2.7,2.65);
  add('wall',-88,43*k,11,1,1.1);
  add('truck',-79,13*k-5,2.7,5.6,2.5);
  block('farm',-118,110*k,10,12,7.5,1);block('shed',-84,119*k,12,9,5);
  block('home',-121,151*k,10,16,10,0,k<0?2:0);
  add('bags',-96,126*k,8,1,.96);
  // Rail loading platforms, storage yards and rolling stock.
  block('warehouse',-28,24*k,13,25,7.6,0);
  block('shed',22,32*k,11,13,5.4);
  block('freight',-13,19*k,3.08,12.9,4.3,0);
  block('freight',-13,55*k,3.08,12.9,4.3,1);
  block('freight',-18,55*k,3.08,12.9,4.3,0);
  block('freight',-18,40*k,3.08,12.9,4.3,1);
  block('freight',-13,92*k,3.08,12.9,4.3,1);
  block('freight',-13,107*k,3.08,12.9,4.3,0);
  add('wall',7*k,17*k,12,.94,1.1);add('bags',-5*k,25*k,7,1.02,1.09);
  add('cargo',10,6*k+3,4,4,2.1);add('cargo',-24,44*k,7,3.5,2);
  add('cargo',-34,53*k,4,8,2);add('truck',-6,41*k,2.5,5.4,2.4);
  add('hedge',11,53*k,17,2.4,2.2);add('bags',-24,65*k,9,1,.96);
  block('debris',28,13*k,12,10,3.3);
  block('home',-28,87*k,8.7,14,9,0,k<0?2:0);
  block('farm',15,89*k,9,10,7,2);add('truck',39,79*k,2.4,5.5,2.4);
  // Sawmill, logging roads, windbreaks and timber stacks.
  block('shed',127,14*k,12,16,6);block('logs',112,19*k,8,4,2.1);
  block('logs',92,17*k,4,11,2.33,1);add('bags',98,7*k,5,1,.96);
  block('cabin',84,33*k,9,10,5.9);
  block('logs',119,50*k,12,4,2);
  add('cargo',91,83*k,4,5,1.85);
  add('wall',75,63*k,11,.9,1.17);
  add('hedge',36,44*k,3,23,2.33);add('hedge',42,107*k,3,26,2.46);
  add('hedge',-43,120*k,3,27,2.4);add('hedge',-69,151*k,24,3,2.38);
  add('hedge',-80,172*k,2.5,19,2.6);add('hedge',128,161*k,2.5,23,2.55);
  add('bags',102,117*k,9,1,.96);block('cabin',111,105*k,10,9,5);
  // Forward approaches and staging pockets.
  block('home',-28,122*k,10,16,9.85,2,1);
  block('farm',17,119*k,9.6,11,7.35,1);
  block('shed',34,147*k,13,8,5.2);
  block('debris',-32,154*k,14,12,4.2);
  add('truck',-19,133*k,2.5,5.4,2.4,{burning:true});
  add('bags',-5.6*k,133*k,6.26,1.1,.97);
  add('bags',8*k,126*k,7,.9,1.02);
  add('bags',5*k,174*k,6,1,.99);
  add('hedge',-36,90*k,2.4,16,2.32);
  add('hedge',28,102*k,18,2.5,2.6);
  add('hedge',12,179*k,17,2.6,2.56);
  block('tower',-34,169*k,4,4,8);
  add('wall',-65,86*k,7,.9,1.1);
 }
 for(let z of bridges)for(let side of [-1,1])add('rail',RIVER,z+side*6.88,14.8,.72,1.04);
 block('waterTower',117,-5,5,5,11);block('waterTower',-34,-45,5,5,11);
 for(let i=0;i<1900;i++){
  let x=rand()*332-166,z=rand()*386-193;
  if(x<49&&rand()<.61||Math.abs(x-RIVER)<7.8||Math.abs(z)>130&&Math.abs(x)<37||Math.abs(Math.abs(x)-102)<12&&Math.abs(z)>106||Math.abs(x+13)<3||Math.abs(x+18)<3||onRoad(x,z,1.7))continue;
  if(flags.some(o=>Math.hypot(o.x-x,o.z-z)<10)||list.some(o=>Math.abs(o.x-x)<o.w/2+3.7&&Math.abs(o.z-z)<o.d/2+3.7))continue;
  add('tree',x,z,.78,.78,5.6,{height:6.6+rand()*8.2,poplar:rand()<.27,turn:rand()*6.283})
 }
 return list
}
