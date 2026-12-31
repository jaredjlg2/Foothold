import {teamFronts,teamTerrain} from './frontiers.js';
import {onRoad} from './front.js';

export const theaters={
 ...teamFronts,
 pass:{name:'Blackpine Pass',X:264,Z:308,HQ:266,lane:162,
  names:['Abbey','High pass','Logging camp'],
  brief:'Cross the valley below the alpine peaks, climb the wooded pass or flank through the logging camp. Fourteen supply and fuel sites support the long push to HQ.'},
 canal:{name:'Canal Works',X:240,Z:280,HQ:240,lane:144,
  names:['Docks','Lock bridge','Foundry'],
  brief:'Fight through city blocks to the lock or flank along the outer bridges. Capture fourteen supply and fuel sites among the quays, rail yards and warehouses.'}
};
export const isTheater=map=>Object.hasOwn(theaters,map);
export const crossings=[-214,-144,-76,0,76,144,214];
export const bridgeHalf=x=>x%144===0?11:7;
function canalGround(x,z){
 const a=Math.abs(z);
 if(a<=12&&crossings.some(b=>Math.abs(x-b)<=bridgeHalf(b)+.6))return 0;
 if(a<=12)return -1.42*Math.min(1,Math.max(0,(12-a)/3));
 const fade=Math.min(1,(a-12)/38);
 return fade*(.45*Math.sin(x*.077)*Math.cos(z*.06)+.29*Math.sin(z*.093))
}
function passGround(x,z){
 const y=Math.abs(z),r=Math.abs(x);
 const saddle=8.1*Math.exp(-((x/85)**2+(z/94)**2));
 const ridge=5.3*Math.exp(-(((r-82)/35)**2+((y-126)/72)**2));
 return saddle+ridge+Math.min(1,y/60)*(.63*Math.cos(x*.051)*Math.cos(z*.067)+.29*Math.cos(x*.13)*Math.sin(y*.098))
}
export function theater(map){
 if(Object.hasOwn(teamFronts,map))return teamTerrain(map);
 const data=theaters[map],{X,Z,HQ,lane,names}=data,canal=map==='canal',out=[];
 const flags=names.map((name,i)=>({x:(i-1)*lane,z:0,name,code:'ABC'[i],sup:1,fuel:.37}));
 const roads=[];
 let seed=canal?719:348;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const add=(kind,x,z,w,d,h,extra={})=>{
  if(Math.abs(x)+w/2>X||Math.abs(z)+d/2>Z||canal&&Math.abs(z)-d/2<13||
     Math.abs(x)<36&&Math.abs(z)>HQ-36||Math.abs(Math.abs(x)-lane)<15&&Math.abs(z)>HQ-37||
     Math.abs(x)<10&&Math.abs(z)<88||
     flags.some(p=>Math.hypot(p.x-x,p.z-z)<6+Math.max(w,d)*.5)||
     out.some(o=>Math.abs(x-o.x)<(w+o.w)/2+1.25&&Math.abs(z-o.z)<(d+o.d)/2+1.25))return;
  out.push({kind,x,z,w,d,h,...extra})
 };
 if(canal){
  let start=-X;
  for(const x of [...crossings,X+7]){
   const w=x-bridgeHalf(x)-start;
   out.push({kind:'river',x:start+w/2,z:0,w,d:19,h:-1.42});
   start=x+bridgeHalf(x)
  }
  for(const x of crossings)roads.push([x%144?5:9,[x,-82],[x,82]])
 }else roads.push([6,[-X,0],[-lane,0],[-96,16],[0,0],[96,-16],[lane,0],[X,0]]);
 for(const k of [-1,1]){
  const rear=(HQ-63)*k,forward=78*k;
  for(const x of [-lane,0,lane])flags.push({x,z:rear,name:(x<0?'West':x>0?'East':'Central')+' stores',code:'S',sup:1.12,fuel:0,aux:true});
  for(const sign of [-1,1])flags.push({x:sign*(canal?76:90),z:forward,name:(sign<0?'West':'East')+' fuel',code:'F',sup:0,fuel:.51,aux:true});
  roads.push([8,[0,0],[0,forward],[8*k,127*k],[0,rear],[0,Z*k]],
   [6,[-X,rear],[-lane,rear],[0,rear],[lane,rear],[X,rear]],
   [5,[-X,forward],[-lane,forward],[-84,forward],[0,forward],[84,forward],[lane,forward],[X,forward]]);
  if(canal)roads.push([7,[-X,21*k],[X,21*k]]);
  for(const sign of [-1,1]){
   const x=lane*sign,fuel=(canal?76:90)*sign;
   roads.push([7,[x,0],[x,forward],[x+sign*16,119*k],[x,rear],[x,Z*k]],
    [5,[0,rear],[fuel,forward],[x,canal?22*k:0]],
    [4,[x,rear],[fuel,forward],[0,canal?22*k:0]]);
   for(const q of [-1,1]){
    add('bags',x+q*9,rear-k*7,6,1,1);
    add('cargo',fuel+10*q,forward+8*k,4,4,1.95);
    add('wall',fuel+7*q,forward-8*k,7,.8,1.3);
    add('home',x+q*22,rear-23*k,10,12,7,{variant:q+1,turn:q+1});
    add('hedge',x+q*21,rear-43*k,2.7,18,2.4)
   }
   add('bags',sign*8,rear-k*7,6,1,1);
   add('truck',sign*13,rear+11*k,2.4,5.6,2.7);
   add('debris',sign*31,k*124,12,11,3.8);
   add('tower',sign*57,k*139,4,4,7.4);
   add('hedge',sign*18,151*k,2.8,22,2.5);
   add('cargo',x-sign*14,111*k,5,4,2);
   add('bags',sign*13,23*k,6,1,1);
   add('wall',sign*18,44*k,.8,15,1.3);
   if(canal){
    // A dockside warehouse wall gives way to open shipping yards at the east locks.
    add(sign<0?'warehouse':'waterTower',x+sign*23,39*k,sign<0?17:5,sign<0?21:5,sign<0?9:11);
    add('debris',x-sign*18,38*k,11,12,3.6);
    for(const bridge of [x,fuel,214*sign]){
     add('bags',bridge+8*sign,k*16,7,1,1);
     add('truck',bridge-8*sign,k*28,2.4,5.6,2.75)
    }
    for(let i=0;i<6;i++){
     add(i%2?'cargo':'freight',sign*(30+i*34),56*k,4,12,3.8,{variant:i%3});
     add(i%2?'warehouse':'debris',sign*(39+i*31),108*k,13,15,i%2?8:3.5)
    }
    add('warehouse',sign*29,k*29,13,16,8);
    add('cargo',sign*16,k*16,4,4,2)
   }else{
    // Abbey courtyard to the west, stacked logs and foresters' huts to the east.
    add(sign<0?(k<0?'church':'debris'):'cabin',x+sign*19,k*19,11,16,sign<0?(k<0?12:4):6);
    add('bags',x+sign*7,k*7,6,1,1);
    add('wall',x-sign*11,k*12,.8,13,1.35);
    add('home',sign*28,23*k,10,12,7.8,{variant:k+1,turn:1});
    add('debris',sign*31,54*k,10,11,3.8);
    add('wall',sign*13,k*9,6,.8,1.25);
    for(let i=0;i<5;i++){
     add(sign<0?'home':'logs',x+sign*(i%2?27:-27),k*(16+i*13),sign<0?10:8,sign<0?11:3.5,sign<0?7:2.2,{variant:i%3,turn:i%4});
     add(i%2?'hedge':'logs',sign*(52+i*17),k*(i%2?57:29),i%2?2.8:7,i%2?17:3.3,2.3)
    }
   }
  }
 }
 // Canal city: four mirrored districts with narrow cross streets, courtyards
 // and a broad avenue leading to each bridge. Use enterable two-storey homes.
 if(canal)for(const side of [-1,1])for(const bank of [-1,1]){
  for(const x of [28,45,60,96,112,128])for(const z of [37,63,94,127,144]){
   if(onRoad(x*side,z*bank,5,roads))continue;
   add('home',side*x,bank*z,10,11,7,{variant:(x+z)%3,turn:bank+1})
  }
  for(const x of [27,42,92,108,123,163,180,197]){
   for(const z of [46,65]){
    if(!onRoad(side*x,bank*z,4,roads))add('home',side*x,bank*z,9,9,7,{variant:x%3,turn:x%4})
   }
   add('tree',side*x,bank*25,.72,.72,5,{height:8+x%4,poplar:true,turn:x})
  }
  add('church',side*184,bank*86,11,16,11);
  add('waterTower',side*54,bank*110,5,5,10)
 }
 // Plant in groves away from roads. Keep the approaches to both bases equally open.
 for(let j=0;j<(canal?103:198);j++){
  const a=rand()*2*X-X,b=rand()*2*Z-Z;
  for(let n=0;n<7;n++){
   const x=a+rand()*29-14.5,z=b+rand()*30-15;
   if(canal&&Math.abs(z)<64||onRoad(x,z,2,roads))continue;
   add('tree',x,z,.76,.76,5.5,{height:8+rand()*10,poplar:!canal&&rand()<.63,turn:rand()*6.28})
  }
 }
 if(!canal)for(const k of [-1,1])for(const j of [-1,1]){
  // Sheltered stands below the snow line, with clear gaps at the switchbacks.
  for(const [cx,cz] of [[180,89],[202,112],[235,108],[195,174],[97,200],[44,126]]){
   for(let i=0;i<16;i++){
    const x=j*(cx+rand()*34-17),z=k*(cz+rand()*24-12);
    if(!onRoad(x,z,2,roads))add('tree',x,z,.8,.8,5.5,{height:9+rand()*9,poplar:false,turn:rand()*6.28})
   }
  }
 }
 return {...data,roads,flags,props:out,ground:canal?canalGround:passGround}
}
