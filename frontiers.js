import {onRoad} from './front.js';
import {posts,spoke,sixRoads,sectors,sixRadius,starts} from './six.js';

export const teamFronts={
 fort:{name:'Fort St. Elme',X:174,Z:198,HQ:163,lane:98,names:['West battery','Parade ground','East battery'],
  brief:'Breach the inner courtyard or circle the ramparts. The twin batteries overlook both approaches. Hold two sectors to drain enemy points.'},
 delta:{name:'Willow Delta',X:212,Z:232,HQ:196,lane:132,names:['Boatyard','Mill square','Dry dock'],
  brief:'Wade across the reed beds, take the mill upstairs or race down the dry western bank. The outer yards offer fuel and flanking routes.'}
};
export const arenas={
 six:{name:'Six Roads',radius:sixRadius,brief:'Six long supply lines meet at three junctions. Take the nearest depot, then split your army between flags.'},
 crown:{name:'Crown Ring',radius:264,brief:'A short rush to three fortified gates. Strike through the courtyard or use the outer ring to flank a rival.'},
 estuary:{name:'Estuary Run',radius:352,brief:'Fight for three waterside trading posts. Cut across shallow channels or follow the raised roads to the fuel yards.'}
};
export const isFFA=id=>Object.hasOwn(arenas,id);
const xy=p=>[p.x,p.z];
const objective=(p,name,i)=>({...p,name,code:'ABC'[i],sup:1.3,fuel:.4});
const supply=(p,name,fuel=false)=>({...p,name,aux:true,code:fuel?'F':'S',sup:fuel?0:1.25,fuel:fuel?.52:.1});

// The lobby and simulation use the same deployment diagram.
export function arenaPlan(id){
 const {radius}=arenas[id];
 if(id==='six')return {radius,starts,flags:sectors,roads:sixRoads};
 const port=id==='estuary',inner=port?146:111,outer=port?219:174;
 const names=port?['Salt wharf','Old ferry','Fish market']:['Lion gate','Eagle gate','Wolf gate'];
 const flags=[
  ...names.map((name,i)=>objective(spoke(.5+2*i,inner),name,i)),
  ...posts.map((n,k)=>supply(spoke(k,radius-48),n+' depot')),
  ...posts.map((n,k)=>supply(spoke(k,outer),n+' fuel yard',true))
 ];
 const roads=[];
 for(const r of [inner,outer,radius-48])roads.push([r===outer?7:5,...Array.from({length:13},(_,i)=>xy(spoke(i/2,r)))]);
 for(let k=0;k<6;k++){
  roads.push([7,xy(spoke(k,radius+31)),xy(spoke(k,radius-48)),xy(spoke(k,outer)),xy(spoke(k,inner)),[0,0]]);
  roads.push([5,xy(spoke(k+.5,outer)),xy(spoke(k+.5,inner)),xy(spoke(k+.5,54)),[0,0]]);
  for(const dir of [-1,1])roads.push([5,xy(spoke(k,outer)),xy(spoke(k+.5*dir,inner))])
 }
 return {radius,inner,outer,starts:posts.map((_,i)=>spoke(i,radius)),flags,roads}
}

// Accept an entire reflected or rotational set together, including trees.
// This keeps one approach from losing cover because its twin did not fit.
function placeSets(region,clear){
 const {props,flags,roads,X,Z}=region;
 return (points,kind,w,d,h,extra={})=>{
  const tree=kind==='tree',pad=tree?1.4:.92;
  const clearOf=(p,q)=>Math.abs(q.x-p.x)>(q.w+w)/2+pad||Math.abs(q.z-p.z)>(q.d+d)/2+pad;
  const run=[];
  for(const p of points){
   if(Math.abs(p.x)+w/2>X||Math.abs(p.z)+d/2>Z||!clear(p,Math.max(w,d)/2)||
    flags.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<(q.aux?6:9)+Math.max(w,d)/2)||
    tree&&onRoad(p.x,p.z,2,roads)||!props.every(q=>clearOf(p,q))||!run.every(q=>clearOf(p,q)))return;
   run.push({...p,kind,w,d,h,...extra,turn:extra.turn??(tree?Math.sin(p.x*17+p.z*31)*Math.PI:0)})
  }
  props.push(...run)
 }
}
function groveSeed(){
 let n=93217;
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
export function teamTerrain(id){
 const info=teamFronts[id],{X,Z,HQ,lane,names}=info,marsh=id==='delta';
 const flags=names.map((n,i)=>objective({x:(i-1)*lane,z:0},n,i)),roads=[];
 const rear=HQ-59;
 for(const x of [-lane,0,lane])roads.push([7,[x,-Z],[x,Z]]);
 for(const k of [-1,1]){
  for(const x of [-lane,0,lane])flags.push(supply({x,z:k*rear},(x<0?'West':x?'East':'Central')+' stores'));
  for(const j of [-1,1]){
   const x=j*Math.round(lane*.55);
   flags.push(supply({x,z:82*k},(j<0?'West':'East')+' fuel',true));
   roads.push([5,[0,k*HQ],[x,82*k],[lane*j,0]],[5,[x,k*82],[0,0]])
  }
  roads.push([6,[-X,k*rear],[X,k*rear]])
 }
 roads.push([6,[-X,0],[X,0]]);
 const ground=(x,z)=>{
  const a=Math.abs(x),b=Math.abs(z),roll=Math.cos(a*.066)*Math.cos(b*.075);
  return marsh?.56*roll+.28*Math.cos(x*.115):5.1*Math.exp(-((x/51)**2+(z/55)**2))+2.7*Math.exp(-(((a-lane)/26)**2+(z/32)**2))+.45*roll
 };
 const region={...info,ground,props:[],roads,flags};
 const add=placeSets(region,({x,z},r)=>{
  const a=Math.abs(x),b=Math.abs(z);
  return !(a<11+r&&b<85+r||b>HQ-38-r&&(a<35+r||Math.abs(a-lane)<13+r)||
   (marsh?a<101+r&&b>27-r&&b<67+r||a>=101&&Math.abs(b-47)<14+r:a>111-r&&Math.abs(b-127)<24+r))
 });
 const quad=(x,z,...args)=>add([{x,z},{x:-x,z},{x,z:-z},{x:-x,z:-z}],...args);
 const pair=(x,...args)=>add([{x,z:0},{x:-x,z:0}],...args);
 if(marsh){
  pair(26,'warehouse',14,23,8);quad(16,19,'bags',6,1,1);
  quad(53,13,'shed',11,10,6);quad(76,11,'logs',6,3,1.6);
  quad(lane-14,19,'warehouse',13,18,8);quad(lane+17,12,'cargo',5,7,2);
  quad(lane+29,28,'tower',4,4,7);quad(lane,29,'bags',6,1,1);
  quad(60,99,'farm',11,10,7);quad(89,84,'hedge',3,19,2.2)
 }else{
  pair(35,'tower',4,4,7);
  quad(24,21,'wall',22,1,3.1);quad(35,11,'wall',1,13,3.1);
  quad(17,11,'bags',6,1,1);quad(42,32,'home',9,10,7);
  quad(57,11,'debris',12,11,4);quad(lane-18,12,'tower',4,4,7);
  quad(lane+15,14,'cabin',10,11,7);quad(lane,19,'bags',7,1,1);
  quad(73,52,'hedge',2,21,2.3);quad(31,66,'debris',11,11,4)
 }
 // Offset revetments shelter each frontline spawn while keeping the centre road open.
 for(const k of [-1,1]){
  region.props.push({kind:'wall',x:5.9*k,z:12*k,w:6,d:1,h:2.2});
  region.props.push({kind:'bags',x:-6.4*k,z:14*k,w:5,d:1,h:1})
 }
 quad(lane+14,78,'home',10,9,7);quad(42,91,'truck',2.5,5.4,2.5,{burning:true});
 quad(lane-13,rear-9,'bags',6,1,1);quad(21,rear-5,'shed',11,8,6);
 quad(22,45,'wall',7,1,1.2);quad(16,74,'logs',6,3,1.6);
 quad(lane+25,99,'cabin',10,9,7);quad(lane-13,63,'wall',7,1,1.2);
 if(marsh){
  quad(151,77,'farm',11,10,7);quad(170,90,'shed',10,8,6);
  quad(102,109,'cabin',9,10,6)
 }else{
  quad(52,28,'home',10,11,7);quad(64,29,'home',9,11,7);
  quad(45,49,'shed',11,9,6);quad(116,37,'wall',19,1,2.6)
 }
 const random=groveSeed();
 for(let j=0;j<65;j++){
  const cx=14+random()*(X-15),cz=random()*(Z-15);
  for(let i=0;i<8;i++){
   const h=6+random()*8;
   quad(cx+random()*18-9,cz+random()*18-9,'tree',1,1,3.5,{height:h,poplar:marsh||i%4===0})
  }
 }
 return region
}
export function arenaTerrain(id){
 const plan=arenaPlan(id),{radius,inner,outer}=plan,port=id==='estuary';
 const size=radius+52,region={...plan,X:size,Z:size,HQ:radius,props:[]};
 const add=placeSets(region,(p,r)=>{
  if(plan.starts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<35+r))return false;
  for(let k=0;k<6;k++){
   const dir=spoke(k+(k%2?-.25:.25),1),t=p.x*dir.x+p.z*dir.z,b=p.z*dir.x-p.x*dir.z;
   if(t>radius*.59-25-r&&Math.abs(b)<22+r)return false
  }
  return true
 });
 const ring=(a,r,offset,...args)=>add(posts.map((_,k)=>spoke(k+a,r,offset)),...args);
 for(const sign of [-1,1]){
  ring(.5,inner,18*sign,port?'warehouse':'home',port?12:9,port?13:9,7);
  ring(.5,inner+16,7*sign,'bags',5,1,1);
  ring(0,outer+10,13*sign,'wall',5,1,1.25);
  ring(0,inner-13,13*sign,port?'cargo':'tower',4,4,port?2:7);
  ring(.5,outer,12*sign,'logs',5,3,1.8)
 }
 ring(0,inner+15,0,'debris',10,10,4);
 ring(0,radius-61,9,'bags',6,1,1);
 ring(.5,inner-26,0,'truck',2.55,5.4,2.5);
 ring(.5,outer+26,0,port?'waterTower':'farm',port?5:10,port?5:10,8);
 ring(.5,54,0,port?'warehouse':'tower',port?12:4,port?13:4,7);
 ring(0,40,9,'wall',9,1,2.3);ring(0,24,-6,'bags',6,1,1);
 add([{x:0,z:0}],port?'waterTower':'church',port?5:11,port?5:16,10);
 if(port){
  // Quayside terraces, with alleys between the waterfront and the inner road.
  for(const offset of [-31,-15,15,31]){
   ring(.5,inner-38,offset,'home',10,10,7);
   ring(.5,inner+37,offset,'warehouse',12,12,8)
  }
  ring(0,inner+36,19,'waterTower',5,5,9)
 }else{
  ring(0,72,13,'home',10,10,7);ring(0,72,-13,'home',10,10,7);
  ring(.5,80,12,'wall',9,1,2.6);ring(.5,80,-12,'wall',9,1,2.6)
 }
 const random=groveSeed();
 for(let j=0;j<65;j++){
  const a=random(),r=65+random()*(radius-44);
  for(let i=0;i<7;i++)ring(a,r+random()*21-10,random()*24-12,'tree',1,1,3.5,{height:6+random()*7,poplar:port})
 }
 region.ground=(x,z)=>{
  const d=Math.hypot(x,z);
  return port?.76*Math.cos(d*.061):5.4*Math.exp(-((d/57)**2))+2.7*Math.exp(-(((d-inner)/23)**2))+.52*Math.sin(d*.086)
 };
 return region
}

// Extra caches use mirrored lanes or rotated spokes. Keep these separate from
// terrain generation so the existing roads, obstacle layout and spawns stay put.
// Team maps use [x, z], arenas use [lateral offset, radial distance].
const cacheSites={
 saire:[[116,42],[-108,50]],ridge:[[110,42],[-102,46]],
 fort:[[30,47],[-30,47]],delta:[[35,63],[-57,41]],
 canal:[[43,52],[-43,52]],pass:[[49,88],[-49,88]],
 six:[[135,274],[-75,191]],crown:[[82,164],[-1,113]],estuary:[[109,218],[-29,158]]
};
export function extraCaches(map){
 const arena=isFFA(map);
 return (arena?posts:['South','North']).flatMap((name,k)=>
  cacheSites[map].map(([x,z],fuel)=>({
   ...(arena?spoke(k,z,x):{x,z:k?-z:z}),aux:true,sector:k,
   name:name+(fuel?' fuel reserve':' supply post'),code:fuel?'F':'S',
   sup:fuel?0:.8,fuel:fuel?.26:0
  })))
}
