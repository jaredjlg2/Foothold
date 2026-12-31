// Operation Iron Ridge. Coordinates and material footprints are shared by every
// client, the room simulation, pathfinding and the tactical map.
export const DECK=3.35,DEPTH=1.83;
export const ridgeFlags=[
 {x:-104,z:0,code:'A',name:'Bellcourt village',sup:2,fuel:0},
 {x:0,z:0,code:'B',name:'Hill 317',sup:1,fuel:.5},
 {x:104,z:0,code:'C',name:'Cider orchard',sup:0,fuel:.93},
 ...[-1,1].flatMap(k=>[{x:-72,z:76*k,name:'Quartermaster',code:'S',sup:1.5,fuel:0,aux:true},{x:84,z:76*k,name:'Fuel yard',code:'F',sup:0,fuel:.58,aux:true}])
];
export const ridgeRoads=[
 [7,[-104,-209],[-104,-64],[-104,64],[-104,209]],
 [6,[104,-209],[104,-100],[111,-68],[104,-33],[104,33],[111,68],[104,100],[104,209]],
 [6,[-205,0],[-72,0],[-44,0],[-34,0]],
 [6,[34,0],[50,0],[88,0],[200,0]],
 ...[-1,1].flatMap(k=>[
  [8,[0,k*213],[0,k*137],[-6,k*94],[0,k*70],[0,k*44]],
  [6,[-187,k*150],[-104,k*134],[-44,k*139],[2,k*140],[104,k*134],[184,k*153]],
  [5,[-186,k*64],[-104,k*61],[-72,k*76],[-22,k*62],[41,k*58],[84,k*76],[140,k*64]],
  [5,[-5,k*129],[-72,k*76],[-104,k*60]],
  [5,[12,k*136],[84,k*76],[104,k*62]],
  ...[-1,1].flatMap(j=>[
   [6,[0,k*91],[j*28,k*68],[j*39,k*38],[j*40,0]],
   [5,[j*104,k*44],[j*62,k*27],[j*36,k*24],[j*22,k*24]]
  ])
 ])
];
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t));
export function ridgeSurface(x,z){
 const a=Math.abs(x),b=Math.abs(z);
 if(a<41&&b<52)return 12;
 if(a>80&&a<132&&b<55)return .25;
 const top=Math.max(0,a-41)**2/39**2+Math.max(0,b-52)**2/62**2;
 const bump=.62*Math.cos(x*.057)*Math.sin(b*.063)+.72*Math.sin(x*.104+b*.047);
 const fields=bump*(1-smooth((b-119)/22))*(1-smooth((x-124)/15)*.4);
 const village=smooth(Math.max(80-a,a-132,b-55)/12);
 return 12+(fields*village+.25*(1-village)-12)*smooth(Math.sqrt(top))
}
// Four-metre trench bays. Connected sides stay open. Dead ends marked as exits
// slope continuously up to grade, with additional lateral firing steps.
const cells=new Map(),key=(x,z)=>Math.floor((x+2)/4)+64*Math.floor((z+2)/4);
function run(...path){
 let [x,z]=path[0];
 function mark(){if(!cells.has(key(x,z)))cells.set(key(x,z),{x,z})}
 mark();
 for(const [a,b] of path.slice(1))while(x!==a||z!==b){x+=4*Math.sign(a-x);z+=4*Math.sign(b-z);mark()}
}
export function bay(x,z){return Math.abs(x)<40&&Math.abs(z)<50?cells.get(key(x,z)):undefined}
function ramp(x,z,i,j,step=false){Object.assign(bay(x,z),{ramp:[i,j],step})}
run([-32,0],[32,0]);
for(const k of [-1,1]){
 run([0,44*k],[0,36*k],[8*k,36*k],[8*k,28*k],[0,28*k],[0,12*k],[-4*k,12*k],[-4*k,4*k],[0,4*k],[0,0]);
 run([-32,k*24],[32,k*24]);run([-20,0],[-20,24*k]);run([20,0],[20,k*24]);
 run([-20,k*12],[20,k*12]);
 ramp(0,k*44,0,k);
 for(const j of [-1,1]){
  ramp(j*32,k*24,j,0);ramp(j*32,0,j,0);
  run([j*12,k*24],[j*12,k*28]);ramp(j*12,k*28,0,k,true);
  run([j*20,k*8],[j*24,k*8]);ramp(j*24,k*8,j,0,true);
  run([j*12,0],[j*12,k*4]);ramp(j*12,k*4,0,k,true)
 }
}
export const trenchBays=[...cells.values()];
export function cut(c,x,z){
 if(!c.ramp)return DEPTH;
 return DEPTH-clamp(.5+((x-c.x)*c.ramp[0]+(z-c.z)*c.ramp[1])/4)*(c.step?1.01:DEPTH)
}
export function ridgeGround(x,z){const c=bay(x,z);return c?12-cut(c,x,z):ridgeSurface(x,z)}
export const houses=[-1,1].flatMap(sign=>[-118,-90].flatMap(x=>[12,38].map(d=>({x,z:d*sign,sign}))));
export const houseAt=(x,z)=>x<-80&&x>-130&&Math.abs(z)<45?houses.find(h=>Math.abs(h.x-x)<=6&&Math.abs(h.z-z)<=6):undefined;
export function levelAt(x,z,old=0){
 const h=houseAt(x,z);if(!h)return 0;
 const a=(x-h.x)*h.sign,b=(z-h.z)*h.sign;
 if(a>3&&Math.abs(b)<3.2)return DECK*(3.2-b)/6.4;
 return old>DECK/2?DECK:0
}
export function ridgeProps(){
 const list=[];let serial=0,seed=317;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function add(kind,x,z,w,d,h,extra={}){const o={kind,x,z,w,d,h,...extra};list.push(o);return o}
 function fragile(o,hp){o.breakId=++serial;o.strength=hp;return o}
 for(const c of trenchBays){
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(bay(c.x+4*i,c.z+4*j)||!c.step&&c.ramp?.[0]===i&&c.ramp[1]===j)continue;
   const x=c.x+i*2,z=c.z+j*2,high=c.step&&c.ramp[0]===i&&c.ramp[1]===j;
   add('revet',x,z,i?.23:4.03,j?.23:4.03,high?1.02:DEPTH+.13,{i,j,y:12-(high?.82:DEPTH),c})
  }
 }
 // A landing at either end of the stair flight. Ground-level wall modules
 // breach independently of the lintels and upper storey.
 for(const h of houses){
  const {x,z,sign:k}=h;
  for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
   for(let t of [-4,0,4]){
    const door=!t&&j,window=!door;
    const wall=add('facade',x+6*i+t*Math.abs(j),z+6*j+t*Math.abs(i),i?.38:4,j?.38:4,6.7,
     {y:.25,door:!!door,window,i,j,t,house:h,pass:!!door});
    // A narrow central opening has solid jambs and a real lintel.
    if(!door)fragile(wall,118);
    else for(const sign of [-1,1])add('jamb',x+sign*1.7,z+6*j,.6,.38,2.67,{y:.25,house:h})
   }
  }
  add('stairBlock',x+4.5*k,z,3,6.4,0,{routeOnly:true});
  add('stair',x+3*k,z,.15,6.45,3.73,{house:h,y:.25});
  add('partition',x-2*k,z,4,.34,3.26,{house:h,y:.25});
  add('ceiling',x-1.5*k,z,9,12,.17,{y:.25+DECK-.17,air:true});
  for(const side of [-1,1])add('ceiling',x+4.5*k,z+side*4.6,3,2.8,.17,{y:.25+DECK-.17,air:true});
  add('ceiling',x,z,12,12,.19,{y:.25+6.5,air:true});
 }
 for(const k of [-1,1]){
  // Concrete fighting positions face each approach to the crest.
  for(const j of [-1,1]){
   const x=16*j,z=36*k;
   for(const side of [-1,1])add('casemate',x+side*4,z,.64,6,3.2);
   add('slit',x,z+k*3,8,.72,3.2);
   add('casemate',x-2.7*j,z-3*k,2.6,.6,3.2);
   add('casemate',x+2.7*j,z-3*k,2.6,.6,3.2);
   add('roof',x,z,9,7,.58,{air:true,y:15.18});
   for(const [a,b] of [[8,19],[26,17],[26,29],[28,5],[8,41],[31,35],[9,52],[18,61]]){
    fragile(add('bags',j*a,k*b,6.2,1,1.08),88)
   }
   add('debris',j*31,k*45,8,7,3.9);
   add('hedge',j*54,k*56,3,18,2.36);
   add('wall',j*46,k*84,8,.8,1.1);
   add('farm',j*64,k*103,9,11,7.2,{variant:1});
   add('home',j*38,k*124,9,14,8.7,{variant:1,turn:0});
   add('bags',j*16,k*128,6,1,1.04);
   add('tower',j*34,k*168,4,4,8)
  }
  add('church',-146,23*k,11,18,12);
  add('debris',-71,14*k,9,12,4);
  add('truck',-99,19*k,2.7,5.4,2.5);
  for(const x of [-135,-119,-91,-75]){
   fragile(add('wall',x,k*3,9,.75,1.12),93);
   fragile(add('wall',x,k*26,9,.75,1.12),93)
  }
  for(const x of [-149,-129,-94,-71]){
   add('home',x,87*k,9,14,8.8,{variant:x===-94?1:0,turn:0});
   add('hedge',x,106*k,17,2.5,2.25)
  }
  add('bags',-109,k*10,4.8,1,1.06);
  add('cargo',-97,k*5,3.3,2.5,1.8);
  add('wall',-99,k*51,6,.85,1.1);
  add('truck',-65,k*80,2.6,5,2.5);
  for(let x of [69,80,125,139,151])for(let z of [10,20,30,40,50]){
   add('tree',x+rand()-.5,k*(z+rand()-.5),.77,.77,5,{height:5.5+rand()*3.2,turn:rand()*6.28,poplar:false,orchard:true})
  }
  for(let x of [87,118])for(let z of [18,45])fragile(add('hedge',x,z*k,2.5,15,2.23),96);
  for(let x of [65,139])fragile(add('hedge',x,k*58,23,2.2,2.33),96);
  for(let x of [97,111])fragile(add('bags',x,k*7,6.2,1,1.1),86);
  add('logs',97,27*k,8,3,1.94);add('cargo',112,19*k,3.4,3,1.82);
  add('farm',124,89*k,9,12,7.8,{variant:1});add('shed',92,92*k,12,9,5);
  add('waterTower',136,79*k,5,5,12);add('debris',109,110*k,9,12,4);
  add('wall',90,70*k,5,.84,1.12);add('truck',19,130*k,2.8,5.34,2.44);
 }
 for(let n=0;n<1450;n++){
  const x=332*rand()-166,z=386*rand()-193,a=Math.abs(x),b=Math.abs(z);
  if(a<42&&b<68||a<43&&b>116||b<72&&x>-136&&x<155||Math.abs(a-103)<10&&b>80||b<97&&a<40||b>129&&b<151)continue;
  if(ridgeFlags.some(p=>Math.hypot(p.x-x,p.z-z)<14)||list.some(o=>Math.abs(o.x-x)<o.w/2+4.2&&Math.abs(o.z-z)<o.d/2+4.2))continue;
  add('tree',x,z,.8,.8,6,{height:7+rand()*8,turn:rand()*6.28,poplar:rand()<.24})
 }
 return list
}

// The gun covers the downhill approach. Step away, turn around or duck to release.
export function emplaced(s,u){
 if(!s.ridge||!u||u.kind==='tank'||u.kind==='transport'||u.kind==='plane'||u.crouch||u.lift>0||u.vault>0||u.reload>0||u.swing>0)return false;
 return Math.abs(Math.abs(u.x)-16)<.95&&Math.abs(Math.abs(u.z)-37.47)<.95&&
  -Math.cos(u.angle)*Math.sign(u.z)>.56&&Math.abs(u.pitch)<.49
}
