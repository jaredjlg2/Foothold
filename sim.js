import {windowExit,throughWindow,drop,handhold,mantle,roofStep,ride,dismount} from './mantle.js';
import {defendInside} from './room-defense.js';
import {sculpt} from './relief.js';
import {vehicle,boarding,unload,aboardCount} from './transport.js';
import {isFFA,arenaTerrain,extraCaches} from './frontiers.js';
import {landscape,paceAt,terrainAt,concealment,hiddenByGrass} from './biomes.js';
import {defendRoom,prepare,TOWER_LIMIT,towerLoad,roomAt,roomHit,ladderNear,climbStep,touchesPanel} from './interiors.js';
import {ruinWalls} from './ruins.js';
import {blood} from './engine.js';
import {emplaced,ridgeFlags,ridgeProps,ridgeGround,houseAt,levelAt,DECK,bay,trenchBays} from './ridge.js';
import {canStep,stairsOut,feet,solid,obstacle,clearRay,breakCover,breach} from './ridge-physics.js';
import {isTheater,theater} from './theaters.js';
import {sixBounds,sixRadius,sixRoads,sixProps,sixGround,sectors,starts,spoke,angle,posts,facingIn} from './six.js';
import {Scorebook} from './score.js';
import {react,maneuver,incoming,returningFire,defensePost} from './fieldcraft.js';
import {difficulty} from './difficulty.js';
import {newLeader,leadershipTick,combatCredit,earn,dismiss,guide,pin,inLane} from './squad.js';
import {X,Z,CAP,LIMIT,BUILD,HQ,ground,battlefield,flags,RIVER} from './front.js';
import {route,rayBox,near,refresh} from './navigation.js';
export {X,Z,CAP,LIMIT,BUILD,HQ,ground,battlefield,refresh,rayBox};
// Coordinates in metres. North is negative Z. Simulation has no renderer dependency.
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const heading=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export function rng(seed=42){
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 next.state=()=>seed;return next
}
export const spec={
 sniper:{name:'Sniper',gun:'M43 · 4–12×',price:98,fuel:8,hp:78,speed:4.05,r:.39,range:155,damage:82,delay:1.58,clip:5,reload:3.65,time:12,from:'barracks',tip:'155 m standard AI range. 320 m scoped reach. Scroll while scoped to zoom. V marks a target. Two per team. Use grenades against nearby tanks.'},
 rifle:{name:'Rifleman',gun:'M1 Garand',price:46,fuel:0,hp:100,speed:4.7,r:.39,range:51,damage:47,delay:.23,clip:8,reload:1.95,time:5,from:'hq',tip:'Long-range infantry. Fight from cover and screen your anti-tank team.'},
 assault:{name:'Assault',gun:'M1A1 Thompson',price:65,fuel:0,hp:118,speed:5.1,r:.4,range:26,damage:24,delay:.094,clip:30,reload:2.2,time:6,from:'barracks',tip:'Close-range specialist. Cross open ground under smoke, then rush rifles.'},
 hunter:{name:'Tank Hunter',gun:'75 mm field gun',price:190,fuel:26,hp:100,speed:2.85,r:1.1,range:78,damage:282,delay:.6,clip:1,reload:2.85,time:16,from:'barracks',tip:'Wheeled anti-tank gun. Stop to fire. Shield reduces tank cannon damage by 64%. Exposed crew is weak to infantry. Cannot capture or enter buildings.'},
 rocket:{name:'Anti-tank',gun:'M1 Bazooka',price:82,fuel:9,hp:100,speed:4.15,r:.42,range:57,damage:205,delay:.6,clip:1,reload:3.45,time:9,from:'barracks',tip:'Ambush vehicles from cover. Aim for the rear. Reloads slowly.'},
 mg:{name:'MG team',gun:'Belt-fed LMG',price:148,fuel:8,hp:105,speed:3.55,r:.43,range:60,damage:22,delay:.105,clip:48,reload:4,time:14,from:'barracks',tip:'Gunner and rifle escort. Two slots. Settle or go prone for accurate suppressive bursts. Slow to move and reload.'},
 engineer:{name:'Engineer',gun:'Field carbine',price:75,fuel:5,hp:95,speed:4.45,r:.4,range:34,damage:28,delay:.32,clip:12,reload:2.1,time:8,from:'barracks',tip:'Build a watchtower or MG nest within 10 m anywhere on dry open ground. Stay nearby to build twice as fast. H for nest, Y for tower in first person.'},
 plane:{name:'Striker',gun:'Wing guns',price:275,fuel:95,hp:115,speed:28,r:1.65,range:80,damage:18,delay:.098,clip:32,reload:4,time:21,from:'hq',tip:'One light aircraft per team. Automatic low flight. Mouse steers, W boosts, S slows, A/D turn. Strafe with left click. Vulnerable to small arms. Cannot capture.'},
 transport:{name:'Transport',gun:'Unarmed truck',price:135,fuel:35,hp:210,speed:12,r:1.65,range:0,damage:0,delay:1,clip:0,reload:0,time:12,from:'barracks',tip:'Carries 5 infantry. Select troops and right-click this truck to board. U unloads. Unarmed and vulnerable to rifle fire. Limit 2.'},
 tank:{name:'Medium tank',gun:'M4 Sherman · 75 mm',price:300,fuel:85,hp:490,speed:6.7,r:1.73,range:77,damage:171,delay:.6,clip:1,reload:3.95,time:22,from:'motor',tip:'Strong front armor, slow turret (50°/s). Use infantry to guard its flanks. Repair near HQ.'},
 hq:{name:'Headquarters',hp:3600,w:10,d:8,h:5,building:true},
 supply:{name:'Supply depot',hp:445,w:6,d:5,h:3.1,price:90,fuel:0,building:true,time:8,tip:'+2 supplies and +0.3 fuel per second. Two per side.'},
 barracks:{name:'Barracks',hp:580,w:9,d:5.8,h:4,price:110,fuel:0,building:true,time:9,tip:'Trains infantry, MG teams, engineers and transports. Set a rally point to use this Barracks for reinforcements.'},
 motor:{name:'Tank works',hp:750,w:9,d:8,h:5.2,price:650,fuel:170,building:true,time:18,tip:'Builds medium tanks. Each tank takes 22 seconds to train.'},
 tower:{name:'Watchtower',hp:340,w:5,d:5,h:5.99,price:90,fuel:5,building:true,time:9,tip:'Select infantry and right-click the tower to send up to three soldiers. In first person, press Space at the ladder.'},
 cannon:{name:'HQ cannon',hp:1400,w:5,d:5,h:3.2,price:320,fuel:65,building:true,time:24,range:92,damage:375,delay:1.85,hqRadius:18,tip:'One rotating cannon within 18 m of HQ. Engages vehicles at 92 m and infantry at 46 m. Keep its line of fire clear.'},
 bunker:{name:'MG nest',hp:400,w:4.8,d:4,h:2.35,price:80,fuel:5,building:true,time:8,range:47,tip:'Keep a friendly soldier within 10 m during construction. R rotates the firing arc.'},
 smoke:{name:'Smoke kit',tech:'smoke',price:85,fuel:6,time:10,from:'barracks',tip:'Infantry lay smoke to break sight and escape suppression. Press E in either view.'},
 skirts:{name:'Side skirts',tech:'skirts',price:118,fuel:34,time:18,from:'motor',tip:'Armor choice. Cut side hits by 35%. Rear stays vulnerable. Excludes AP shells.'},
 ap:{name:'AP shells',tech:'ap',price:120,fuel:28,time:18,from:'motor',tip:'Armor choice. +35% vs tanks, smaller blast against troops. Excludes side skirts.'},
 research:{tech:'radio',name:'Field radio',price:105,fuel:20,time:14,from:'barracks',tip:'Unlocks artillery strikes in both views.'},
 barrage:{name:'Artillery',price:72,fuel:12,tip:'Seven shells on a marked position. 32s cooldown.'}
};
export const kits={
 fragKit:{name:'Grenadier',price:40,fuel:4,for:['rifle','assault'],excludes:'atKit',icon:'barrage',tip:'All riflemen and assault troops get wider fragmentation blasts every 8s. Locks out AT grenades for this match.'},
 atKit:{name:'AT grenades',price:55,fuel:9,for:['rifle','assault'],excludes:'fragKit',icon:'tank',tip:'All riflemen and assault troops trade frags for AT grenades. Hits slow armor for 4s. Range 20m, cooldown 16s. Locks out Grenadier.'},
 piercer:{name:'HEAT rockets',price:52,fuel:12,for:['rocket'],icon:'rocket',tip:'Bazooka teams deal 25% more damage to armor. No bonus against troops or buildings.'},
 medic:{name:'Field dressings',price:32,fuel:0,for:['rifle','assault','rocket','sniper','mg','engineer'],icon:'skirts',tip:'All infantry recover 8 HP per second after 4s without taking damage. Veterans recover 10 HP per second. Works alongside weapon kits.'}
};
export function kitOffer(s,k,kind){
 const side=s.sides[k];
 if(typeof kind!=='string'||!Object.hasOwn(kits,kind)||!side||side.out)return {error:'Unavailable'};
 const {price,fuel,excludes}=kits[kind],owned=side.kits||[];
 const active=owned.includes(kind),blocked=owned.includes(excludes);
 const error=!s.tanks&&(kind==='atKit'||kind==='piercer')?'Tanks disabled':
  active?'Already active for your team':blocked?kits[excludes].name+' already chosen':
  side.sup<price?'Need '+Math.ceil(price-side.sup)+' supplies':side.fuel<fuel?'Need '+Math.ceil(fuel-side.fuel)+' fuel':'';
 return {price,fuel,active,blocked,error}
}
// Keep the weapon in the existing unit row. The team research flag supplies
// the healing bonus even when a soldier also carries a weapon upgrade.
function issueKit(u,kind){
 if(kits[kind].for.includes(u.kind)&&(!u.kit||u.kit==='medic'))u.kit=kind
}
export function hasDressings(s,u){
 return u.kit==='medic'||(s.sides[u.side].kits?.includes('medic')&&kits.medic.for.includes(u.kind))
}
export function equip(s,k,kind){
 const {price,fuel,error}=kitOffer(s,k,kind);
 if(error)return error;
 const side=s.sides[k];
 side.sup-=price;side.fuel-=fuel;side.kits.push(kind);
 for(const u of s.men){
  if(u.side!==k||u.hp<=0)continue;
  issueKit(u,kind);
  if(u.cargo)for(const passenger of u.cargo)if(passenger.side===k&&passenger.hp>0)issueKit(passenger,kind)
 }
 return kits[kind].name+' active for your team'
}
export const TICKETS=720;
export const ARTILLERY=false;
export const support=ARTILLERY?['smoke','research','ap','skirts','barrage']:['smoke','ap','skirts'];
export const units=['rifle','assault','rocket','tank','sniper','transport','mg','engineer','plane','hunter'],buildings=['barracks','supply','motor','bunker','tower','cannon'];
export const inside=(x,z,o,pad=0)=>Math.abs(x-o.x)<o.w/2+pad&&Math.abs(z-o.z)<o.d/2+pad;
function gap(x,z,o){return Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w/2),Math.max(0,Math.abs(z-o.z)-o.d/2))}
export function create(level=1,seed=79,assistSide=0,versus=false,map="saire",occupied=null,tanks=true){
 const rules=difficulty[level];
 const ridge=map==='ridge',ffa=isFFA(map),region=isTheater(map)?theater(map):ffa&&map!=='six'?arenaTerrain(map):null;
 const s={tanks,post:0,radius:region?.radius??sixRadius,starts:region?.starts??starts,X:region?.X??(ffa?sixBounds.X:X),Z:region?.Z??(ffa?sixBounds.Z:Z),HQ:region?.HQ??HQ,lane:region?.lane??102,large:ffa||!!region,roads:region?.roads??(ffa?sixRoads:undefined),map:region?map:ffa?'six':ridge?'ridge':'saire',ffa,limit:LIMIT,ridge,ground:region?.ground??(ffa?sixGround:ridge?ridgeGround:ground),breaches:[],scores:new Scorebook(!ffa),rules,assistSide,versus,lead:newLeader(),t:0,next:1,level,random:rng(seed),sides:[],men:[],bases:[],props:region?.props??(ffa?sixProps():ridge?ridgeProps():battlefield()),blocks:[],grids:{},events:[],controlled:null,over:null,arty:[],rounds:[],intel:Array.from({length:ffa?6:2},()=>[]),shells:[],think:1,aiBuy:2.5,aiOrders:rules.advance,captures:0};
 s.ruins=s.props.filter(o=>o.kind==='debris');
 s.props=s.props.flatMap(ruinWalls);sculpt(s);landscape(s);prepare(s);
 s.fragile=s.props.filter(o=>o.breakId);
 s.tankGates=ridge?trenchBays.filter(c=>c.ramp&&!c.step).map(c=>({x:c.x,z:c.z,w:4,d:4})):[];
 s.points=(region?region.flags:ffa?sectors:ridge?ridgeFlags:flags).concat(extraCaches(s.map)).map(p=>({...p,owner:-1,value:0}));s.major=s.points.filter(p=>!p.aux);s.smokes=[];
 for(let side=0;side<s.intel.length;side++){
  let d=side?-1:1;
  s.sides.push({sup:290,fuel:52,kits:[],radio:false,smoke:false,skirts:false,ap:false,cool:0,tickets:TICKETS,lost:0,kills:0,built:0,trained:0});
  if(ffa){
   if(occupied&&!occupied.has(side)){
    Object.assign(s.sides[side],{out:true,empty:true,tickets:0,sup:0,fuel:0});
    continue
   }
   s.scores.join(side?8+side:1,side,side?posts[side]+' command':'Commander',!!side);
   if(!versus&&side===assistSide&&level<0)Object.assign(s.sides[side],{sup:rules.supplies,fuel:rules.fuel});
   const home=s.starts[side];
   s.sides[side].facing=facingIn(side);
   makeBase(s,side,'hq',home.x,home.z,true);
   for(const [kind,r,x] of [['rifle',130,0],['rifle',132,-3],['assault',128,3],['rocket',134,5],['sniper',134,-6],['rifle',125,-2]]){
    const p=spoke(side,r+s.radius-145,x);spawn(s,side,kind,p.x,p.z)
   }
   continue
  }
  if(side===assistSide&&level<0){s.sides[side].sup=rules.supplies;s.sides[side].fuel=rules.fuel}
  makeBase(s,side,'hq',0,s.HQ*d,true);
  let assisted=side!==assistSide&&level<0;
  for(let [kind,x,z] of [['rifle',-3.5,43],['rifle',-.8,41],['assault',-5.6,40],[versus||side===assistSide||level===2?'sniper':'rifle',4.6,44],['rifle',2.4,38.5]].slice(0,assisted?rules.center:5))spawn(s,side,kind,x*d,(z+s.HQ-59)*d);
  for(let lane of [-1,1])for(let i=0;i<(assisted?rules.wings:3);i++)spawn(s,side,['rifle','assault','rocket'][i],lane*s.lane+i*2-2,(s.HQ-24+i*2)*d);
 }
 return s
}
export const MG_COS=.43,mgAngle=facing=>facing*Math.PI/2;
export function siteSpec(kind,facing=0){
 const a=spec[kind];
 return kind==='bunker'&&facing%2?{...a,w:a.d,d:a.w}:a
}
function makeBase(s,side,kind,x,z,ready=false,facing=side*2){
 let info=siteSpec(kind,facing),b={id:s.next++,kind,side,x,z,w:info.w,d:info.d,h:info.h,max:info.hp,hp:ready?info.hp:info.hp*.22,building:true,progress:ready?1:0,queue:[],cd:0,hit:0};
 if(kind==='bunker')b.facing=facing;
 if(kind==='cannon'){b.angle=heading(b,{x:0,z:0});b.scan=0;b.pitch=0}
 s.bases.push(b);refresh(s);return b
}
export function spawn(s,side,kind,x,z){
 let a=spec[kind],u={id:s.next++,side,kind,x,z,kills:0,suppressed:0,smoke:0,angle:side?Math.PI:0,hull:side?Math.PI:0,pitch:0,hp:a.hp,max:a.hp,r:a.r,ammo:a.clip,reload:0,cd:.2,grenade:0,coax:0,hit:0,quiet:0,walk:0,moving:false,posture:"stand",height:1.61,lift:0,vy:0,landing:0,vault:0,swing:0,meleeWait:0,heat:0,flinch:0,fireAge:kind==='sniper'?10:1,aim:null,order:null,path:[],repath:0,scan:0,crouch:false,burst:0};
 if(s.ffa)u.angle=u.hull=angle(side);
 if(kind==='hunter')u.settle=0;
 if(kind==='plane'){u.deck=16;u.pitch=-.22;u.patrol={x,z}}
 for(const kit of s.sides[side].kits||[])issueKit(u,kit);
 s.men.push(u);return u
}
export const army=(s,k)=>s.men.filter(u=>u.side===k&&u.hp>0);
export const bases=(s,k,type)=>s.bases.filter(b=>b.side===k&&b.hp>0&&(!type||b.kind===type));
export const hq=(s,k)=>s.bases.find(b=>b.side===k&&b.kind==='hq');
export const ready=(s,k,type)=>bases(s,k,type).filter(b=>b.progress>=1);
export function income(s,k){
 let n=ready(s,k,'supply').length,sup=3+2*n,fuel=.44+.3*n;
 for(let o of s.points)if(o.owner===k){sup+=o.sup;fuel+=o.fuel}
 return {sup,fuel}
}
function pay(s,k,type){let a=spec[type];s.sides[k].sup-=a.price;s.sides[k].fuel-=a.fuel}
export const armorOnly=type=>['motor','tank','ap','skirts','hunter'].includes(type);
export const QUEUE_LIMIT=10;
export const produces=(b,type)=>b.kind===spec[type].from||type==='rifle'&&b.kind==='barracks';
function productionPool(s,k,type,site){
 return site==null?ready(s,k,spec[type].from):bases(s,k).filter(b=>b.id===site&&produces(b,type))
}
const slots=kind=>spec[kind].tech?0:kind==='mg'?2:1;
export function reason(s,k,type,site){
 if(!s.tanks&&armorOnly(type))return 'Tanks disabled';
 if(s.sides[k].out)return 'HQ destroyed · Spectating';
 if(!ARTILLERY&&(type==='research'||type==='barrage'))return 'Artillery disabled';
 let a=spec[type],side=s.sides[k],bs=bases(s,k);
 if(a.tech){
  let research=t=>side[t]||bs.some(b=>b.queue.some(q=>spec[q.kind].tech===t));
  if(research(a.tech))return side[a.tech]?'Upgrade active':'Research underway';
  if(type==='ap'&&research('skirts')||type==='skirts'&&research('ap'))return 'Armor choice locked'
 }
 if(type==='barrage'){if(!side.radio)return 'Research Field radio';if(side.cool>0)return 'Ready in '+Math.ceil(side.cool)+'s'}
 if(type==='cannon'&&bs.some(b=>b.kind==='cannon'))return 'One cannon per HQ';
 if(type==='supply'&&bases(s,k,type).length>=2)return 'Depot limit reached';
 if(type==='plane'&&(army(s,k).some(u=>u.kind===type)||bs.some(b=>b.queue.some(q=>q.kind===type))))return 'One aircraft per team';
 if(type==='transport'&&army(s,k).filter(u=>u.kind===type).length+bs.reduce((n,b)=>n+b.queue.filter(q=>q.kind===type).length,0)>=2)return 'Two transports per team';
 if(type==='sniper'&&army(s,k).filter(u=>u.kind==='sniper').length+bs.reduce((n,b)=>n+b.queue.filter(q=>q.kind==='sniper').length,0)>=2)return 'Two snipers per team';
 if(a.from){
  const pool=productionPool(s,k,type,site);
  if(site!=null&&!pool.length)return 'Training building unavailable';
  if(pool[0]?.progress<1)return 'Training building under construction';
  if(!pool.length)return 'Requires '+spec[a.from].name;
  if(pool.every(b=>b.queue.length>=QUEUE_LIMIT))return 'Production queue full';
  if(!a.tech&&army(s,k).length+aboardCount(s,k)+bs.reduce((n,b)=>n+b.queue.reduce((m,q)=>m+slots(q.kind),0),0)+slots(type)>s.limit)return 'Company at capacity'
 }
 if(side.sup<a.price)return 'Need '+Math.ceil(a.price-side.sup)+' supplies';
 if(side.fuel<a.fuel)return 'Need '+Math.ceil(a.fuel-side.fuel)+' fuel';
 return ''
}
export const NEST_RADIUS=10;
export const hasBuilder=(s,side,site)=>s.men.some(u=>
 u.side===side&&u.hp>0&&!vehicle(u)&&dist(u,site)<=NEST_RADIUS);
export const engineerNear=(s,k,p)=>s.men.some(u=>u.kind==='engineer'&&u.side===k&&u.hp>0&&!u.aboard&&!u.deck&&!u.climb&&!u.lift&&dist(u,p)<=NEST_RADIUS);
const fieldWork=type=>type==='tower'||type==='bunker';
export function canPlace(s,k,type,x,z,facing=s.sides[k].facing??k*2){
 if(s.sides[k].out)return 'HQ destroyed · Spectating';
 if(type==='bunker'&&(!Number.isInteger(facing)||facing<0||facing>3))return 'Invalid MG facing';
 if(type==='cannon'){
  const home=hq(s,k);
  if(!home||home.hp<=0||!(dist(home,{x,z})<=spec.cannon.hqRadius))return 'Build within 18 m of HQ'
 }
 const a=siteSpec(type,facing);
 if(!a?.building||type==='hq')return 'Invalid structure';
 if(s.ridge&&(houseAt(x,z)||bay(x,z)))return 'Use open ground outside buildings and trenches';
 for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
  if(s.biome?.water(x+i*a.w,z+j*a.d)?.edge<1)return 'Build on dry ground'
 }
 if(s.map==='saire'&&Math.abs(x-RIVER)<10)return 'Keep the river crossing clear';
 if(s.map==='canal'&&Math.abs(z)<15)return 'Keep the bridges clear';
 if(Math.abs(x)+a.w/2>s.X-1||Math.abs(z)+a.d/2>s.Z-1)return 'Outside battlefield';
 if(!(fieldWork(type)&&engineerNear(s,k,{x,z}))&&![hq(s,k),...s.points.filter(p=>p.owner===k)].some(p=>dist({x,z},p)<=(p.kind?BUILD:21)))return fieldWork(type)?'Move an engineer within 10 m or build near HQ or a captured flag':'Build near HQ or a captured flag';
 if(s.rooms.some(r=>inside(x,z,r,1))||s.blocks.some(o=>Math.abs(x-o.x)<(a.w+o.w)/2+1.35&&Math.abs(z-o.z)<(a.d+o.d)/2+1.35)||s.points.some(o=>dist({x,z},o)<7.6))return 'Ground obstructed';
 if(s.men.some(u=>Math.abs(x-u.x)<a.w/2+u.r+.35&&Math.abs(z-u.z)<a.d/2+u.r+.35))return 'Unit in the way';
 if(type==='bunker'&&!hasBuilder(s,k,{x,z}))return 'Move a friendly soldier within '+NEST_RADIUS+' m of the MG nest';
 return reason(s,k,type)
}
export function build(s,k,type,x,z,commander,facing=s.sides[k].facing??k*2){
 if(canPlace(s,k,type,x,z,facing))return false;
 pay(s,k,type);const site=makeBase(s,k,type,x,z,false,facing);
 if(fieldWork(type)&&![hq(s,k),...s.points.filter(p=>p.owner===k)].some(p=>dist(site,p)<=(p.kind?BUILD:21)))site.fieldWork=true;
 s.scores.assign(site,commander,k);s.sides[k].built++;return true
}
const trainingSites=new Set(units.map(kind=>spec[kind].from));
export const canRally=b=>b.hp>0&&trainingSites.has(b.kind);
export function setRallyPoint(s,side,ids,x,z){
 const sites=s.bases.filter(b=>b.side===side&&canRally(b)&&ids.includes(b.id));
 if(!sites.length)return 'Select a training building';
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>s.X||Math.abs(z)>s.Z)return 'Choose a location on the battlefield';
 const clear=sites.some(b=>inside(x,z,b));
 for(const site of sites)site.rallyPoint=clear?null:{x,z};
 return (clear?'Rally point cleared':'Rally point set')+' · '+(sites.length===1?spec[sites[0].kind].name:sites.length+' buildings')
}
export function train(s,k,type,commander,site){
 if(!spec[type]?.from||reason(s,k,type,site))return false;
 const pool=productionPool(s,k,type,site);
 const b=pool.sort((a,b)=>a.queue.length-b.queue.length)[0];
 pay(s,k,type);
 const work={kind:type,left:spec[type].time};
 s.scores.assign(work,commander,k);b.queue.push(work);return true
}
export function artillery(s,k,x,z){
 if(reason(s,k,'barrage'))return false;
 pay(s,k,'barrage');s.sides[k].cool=32;
 for(let i=0;i<7;i++){
  let a=s.random()*6.28,r=i===0?0:7*Math.sqrt(s.random());
  s.arty.push({x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,side:k,left:1.9+i*.47});
 }
 s.events.push({type:'barrage',x,z,side:k});return true
}
function finish(s,b,q){
 if(spec[q.kind].tech){s.sides[b.side][spec[q.kind].tech]=true;message(s,b.side,spec[q.kind].name+' operational');return true}
 const r=spec[q.kind].r,point=b.rallyPoint;
 if(q.kind==='plane'){
  const air=spawn(s,b.side,q.kind,b.x,b.z);
  if(point)order(s,air,point.x,point.z);
  s.scores.finish(q,air);s.sides[b.side].trained++;message(s,b.side,'Striker airborne');return true
 }
 const facing=point?heading(b,point):s.ffa?angle(b.side):b.side?Math.PI:0;
 let exit,attempts=0;
 for(let i=0;i<90;i++){
  const a=facing+i*2.4,dx=Math.sin(a),dz=-Math.cos(a);
  // Start outside the exit facing the rally point, trying other sides if crowded.
  const l=point?Math.min((b.w/2+r+.65)/Math.abs(dx),(b.d/2+r+.65)/Math.abs(dz))+i*.07:
   Math.max(b.w,b.d)/2+r+.5+i*.07;
  const x=b.x+dx*l,z=b.z+dz*l;
  if((point||q.kind==='transport')&&s.rooms.some(room=>inside(x,z,room,r+.2)))continue;
  if(Math.abs(x)>=s.X||Math.abs(z)>=s.Z||s.blocks.some(o=>inside(x,z,o,r+.2))||s.men.some(u=>dist({x,z},u)<u.r+r))continue;
  if(!point){exit={x,z};break}
  // A physically empty gap may still be a dead end for a tank. Check a
  // bounded number of exits and keep the closest approach for blocked flags.
  const candidate={x,z,kind:q.kind,r};
  const path=route(s,candidate,{...point,rally:true});
  const remaining=dist(path.at(-1)||candidate,point);
  if(!exit||remaining<exit.remaining)exit={x,z,path,remaining};
  if(remaining<2||++attempts>=6)break
 }
 if(!exit)return false;
 const u=spawn(s,b.side,q.kind,exit.x,exit.z);
 if(point){
  const leg=order(s,u,point.x,point.z);
  leg.rally=leg.byMap=true;
  if(leg.x===point.x&&leg.z===point.z){u.path=exit.path;u.repath=3.8}
  if(s.leads)u.humanOrder=true
 }
 if(q.escortId){
  const ally=s.men.find(a=>a.id===q.escortId&&a.hp>0);
  if(ally)Object.assign(order(s,u,ally.x,ally.z),{mission:'escort',escort:ally,byMap:true})
 }
 s.scores.finish(q,u);s.sides[b.side].trained++;
 if(q.kind==='mg'){
  // The second slot remains reserved if a crowded exit delays the escort.
  q.kind='rifle';q.escortId=u.id;q.left=.15;message(s,b.side,'MG team deploying');return false
 }
 message(s,b.side,spec[q.kind].name+' deployed');return true
}
export function message(s,k,text){
 if(s.leads)s.events.push({type:'msg',team:k,text});
 else if(!k)s.events.push({type:'msg',text})
}
export const MAX_STOPS=12;
function beginLeg(u,leg){
 if(u.kind==='plane')u.extendUntil=0;
 u.indoor=u.towerPost=u.post=u.guardHere=null;
 u.shelter=u.escape=null;if(u.ducking){posture(u,'stand');u.ducking=false}
 u.order=leg;u.path=[];u.repath=0;u.scan=0;u.aim=null;u.progressCheck=null;u.blockedTime=0
}
// Taking direct control replaces the whole route, including saved squad orders.
export function takeControl(u){
 dismiss(u);
 beginLeg(u,null);
 if(u.kind==='plane')u.patrol={x:u.x,z:u.z};
 u.sideStep=null;u.lowUntil=0
}
function nextLeg(u){
 const pending=u.order?.next;
 let leg;
 while(pending?.length){leg=pending.shift();if(!(leg.target?.hp<=0))break;leg=null}
 if(leg&&pending.length)leg.next=pending;
 beginLeg(u,leg||null)
}
export function order(s,u,x,z,target=null,move=false,append=false){
 if(u.hp<=0||u.building)return;
 dismiss(u);
 if(s.ridge&&vehicle(u)&&u.kind!=='plane'&&!target&&bay(x,z)){
  // Armor covers the nearest entrance instead of trying to fit through a trench.
  const gate=s.tankGates.reduce((a,b)=>dist(b,u)+dist(b,{x,z})<dist(a,u)+dist(a,{x,z})?b:a);
  const [i,j]=bay(gate.x,gate.z).ramp;x=gate.x+5*i;z=gate.z+5*j
 }
 const leg={x:clamp(x,-s.X,s.X),z:clamp(z,-s.Z,s.Z),target:move?null:target,move};
 if(append&&u.order){
  const pending=u.order.next??=[];
  if(pending.length>=MAX_STOPS-1)return;
  pending.push(leg)
 }else beginLeg(u,leg);
 return leg
}
export function command(s,group,x,z,target=null,move=false,append=false){
 let n=group.length;
 return group.map((u,i)=>{
  let l=n<2||target?0:Math.min(5,1.52*Math.sqrt(i+.3));
  return order(s,u,x+Math.cos(i*2.4)*l,z+Math.sin(i*2.4)*l,target,move,append)
 })
}
export function travel(s,u,dx,dz){
 if(u.kind==='plane'){u.x=clamp(u.x+dx,-s.X,s.X);u.z=clamp(u.z+dz,-s.Z,s.Z);return Math.hypot(dx,dz)}
 if(u.climb||u.onRoof)return 0;
 let pace=paceAt(s,u);
 // Climbing exposed slopes costs time. Keep trenches, ladders and fords
 // on their own movement rules and leave a usable route even for armor.
 const step=Math.sqrt(dx*dx+dz*dz);
 if(step>.0001&&!u.deck&&!u.lift&&!s.ridge&&pace>=.9){
  const rise=s.ground(u.x+dx,u.z+dz)-s.ground(u.x,u.z);
  pace*=1-Math.min(.45,Math.max(0,rise/step-.14)*(vehicle(u)?.78:.52))
 }
 dx*=pace;dz*=pace;
 let ox=u.x,oz=u.z;
 const room=u.deck>0&&roomAt(s,u);
 const free=(x,z)=>room?inside(x,z,room,-.3-u.r):
  (!vehicle(u)||!s.rooms.some(r=>inside(x,z,r,u.r)))&&canStep(s,u,x,z)&&!near(s,x,z).some(o=>!(u.deck>=DECK-.01&&o.kind==='partition')&&inside(x,z,o,u.r));
 let x=clamp(ox+dx,-s.X,s.X),z=clamp(oz+dz,-s.Z,s.Z);
 if(u.perch){
  if(!roofStep(s,u,x,z)){
   if(x===ox||!roofStep(s,u,x,oz))roofStep(s,u,ox,z)
  }
 }else{
  if(free(x,oz))u.x=x;if(free(u.x,z))u.z=z;
  if(s.ridge&&!room)u.deck=levelAt(u.x,u.z,u.deck)
 }
 let d=dist({x:ox,z:oz},u);if(d>.00001){u.walk+=d;u.moving=true;if(u.kind==='hunter')u.settle=.45;u.hull=Math.atan2(dx,-dz)}
 return d
}
export function eye(u){return u.kind==='hunter'?1.29:u.kind==='cannon'?2.55:u.building?1.55:u.kind==='transport'?2.07:u.kind==='tank'?2.42:(u.height??1.61)+(u.lift||0)}
// Resolve each press against the current simulation stance, including rapid online taps.
export function changeStance(s,u,pose){
 if(pose==='cycle'){
  if(u.posture==='stand')pose='kneel';
  else if(u.posture==='kneel'&&terrainAt(s,u)!=='ford')pose='prone';
  else pose='stand'
 }else if(pose==='toggleProne')pose=u.posture==='prone'?'stand':'prone';
 if(posture(u,pose))s.events.push({type:'gear',from:u})
}
export function posture(u,pose){
 if(vehicle(u)||u.vault>0||u.lift>0||!['stand','kneel','prone'].includes(pose))return false;
 u.posture=pose;u.crouch=pose!=='stand';return true
}
export function garrison(s,side,selected,point,commander){
 const room=roomAt(s,point);
 if(!room?.tower||room.owner&&room.owner.side!==side)return 'Choose a completed friendly or neutral tower';
 const {x,z}=room.ladder;
 const pending=u=>u.hp>0&&!u.deck&&!u.climb&&u.order?.mission==='garrison'&&u.order.x===x&&u.order.z===z;
 const free=TOWER_LIMIT-towerLoad(s,room)-s.men.filter(pending).length;
 if(free<=0)return 'Tower full or all spots reserved';
 const group=selected.filter(u=>u.side===side&&u.hp>0&&!u.pilot&&u!==s.controlled&&!u.building&&!vehicle(u)&&!u.deck&&!u.climb&&!pending(u))
  .sort((a,b)=>dist(a,room.ladder)-dist(b,room.ladder)).slice(0,free);
 if(!group.length)return 'Select infantry on the ground';
 for(const u of group){
  const leg=order(s,u,x,z,null,true);
  leg.mission='garrison';leg.byMap=true;
  if(s.leads){u.bot=0;u.humanOrder=true;s.scores.assign(u,commander,side)}
 }
 return 'Sent '+group.length+' to the tower'
}
export function jump(s,u){
 if(!u||u.climb||vehicle(u)||u.lift>0||u.vy>0||u.landing>0||u.vault>0||u.swing>0)return false;
 if(u.posture==='prone')return posture(u,'kneel');
 posture(u,'stand');
 if(u.perch?.o.kind==='tree'){drop(s,u);return true}
 const ladder=ladderNear(s,u);
 if(ladder){
  const room=roomAt(s,u);
  if(!u.deck&&room.tower&&towerLoad(s,room)>=TOWER_LIMIT){
   message(s,u.side,'Tower full');return false
  }
  const {x,z,top}=ladder;
  u.climb={x,z,startX:u.x,startZ:u.z,start:u.deck||0,end:u.deck?0:top,time:0,duration:top/2.4};
  return true
 }
 if(u===s.controlled||u.pilot){
  const opening=windowExit(s,u);
  if(opening){throughWindow(s,u,opening);return true}
  const hold=handhold(s,u);
  if(hold){mantle(s,u,hold);return true}
 }
 if(vault(s,u)){s.events.push({type:'vault',from:u});return true}
 u.vy=4.72;s.events.push({type:'jump',from:u});return true
}
export function closeTarget(s,u,controlled=true){
 let reach=controlled?(u.posture==='prone'?1.52:2.13):1.44,target=null;
 for(let v of s.men){
  if(v.side===u.side||vehicle(v)||v.hp<=0)continue;
  let d=dist(u,v);if(d>reach||Math.cos(heading(u,v)-u.angle)<(controlled?.76:.65))continue;
  if(Math.abs(feet(s,u)+eye(u)-feet(s,v)-eye(v))>1.54)continue;
  if(near(s,u.x,u.z).some(o=>o.h>0&&rayBox(u.x,u.z,v.x-u.x,v.z-u.z,o)<1))continue;
  target=v;reach=d
 }
 return target
}
export function melee(s,u){
 if(!u||u.climb||u.hp<=0||vehicle(u)||u.swing>0||u.meleeWait>0||u.vault>0||s.over)return false;
 let own=!!u.pilot||s.controlled===u;
 s.scores.launched(s,u,u);
 u.knife=own;u.swing=u.swingTime=own?.62:.94;u.meleeWait=own?.66:1.24;u.struck=false;
 s.events.push({type:'swing',from:u,own});return true
}
function bodyTick(s,u,dt){
 u.landing=Math.max(0,u.landing-dt);u.fireAge+=dt;u.heat=Math.max(0,u.heat-dt*2.1);u.flinch=Math.max(0,u.flinch-dt);
 if(vehicle(u))return;
 if(u.posture==='prone'&&terrainAt(s,u)==='ford')posture(u,'kneel');
 let h=u.posture==='prone'?.49:u.posture==='kneel'?1.06:1.61;
 u.height+=clamp(h-u.height,-dt*3.5,dt*3.9);
 if((u.lift>0||u.vy>0)&&!(u.vault&&u.jump?.window)){
  u.lift+=dt*(u.vy-7.7*dt);u.vy-=15.4*dt;
  if(u.lift<=0){u.lift=u.vy=0;u.landing=.24;s.events.push({type:'land',from:u})}
 }
 u.meleeWait=Math.max(0,u.meleeWait-dt);
 if(u.swing>0){
  u.swing=Math.max(0,u.swing-dt);
  if(!u.struck&&u.swingTime-u.swing>=(u.knife?.156:.345)){
   u.struck=true;
   const victim=closeTarget(s,u,u.knife);
   if(victim){
    victim.flinch=.25;
    s.events.push({type:'strike',from:u,to:victim,own:!!u.pilot||u===s.controlled});
    hurt(s,victim,u.knife?145:44,u.side,u,false,true,u)
   }
  }
 }
}
export function smoke(s,u,x,z){
 if(!s.sides[u.side].smoke||u.smoke>0||vehicle(u)||u.hp<=0)return false;
 let k=Math.min(1,25/Math.max(.1,dist(u,{x,z})));
 s.smokes.push({x:u.x+(x-u.x)*k,z:u.z+(z-u.z)*k,t:11,r:7.8});u.smoke=32;u.suppressed=0;return true
}
export function obscured(s,u,v){
 if(!s.smokes.length||dist(u,v)<5)return false;
 for(let p of s.smokes){
  let x=v.x-u.x,z=v.z-u.z,t=clamp(((p.x-u.x)*x+(p.z-u.z)*z)/(x*x+z*z),0,1);
  if(Math.hypot(u.x+t*x-p.x,u.z+t*z-p.z)<p.r)return true
 }return false
}
export function sight(s,u,v){
 if(obscured(s,u,v)||hiddenByGrass(s,u,v,dist(u,v)))return false;
 let a=feet(s,u)+eye(u),b=feet(s,v)+(v.building?v.h*.45:eye(v)*.77);
 if(roomHit(s,u,a,v.x-u.x,b-a,v.z-u.z,1,v))return false;
 if(s.ridge)return clearRay(s,u,v,a,b);
 {
  const steps=Math.ceil(dist(u,v)/3);
  for(let i=1;i<steps;i++){
   const t=i/steps;
   if(s.ground(u.x+(v.x-u.x)*t,u.z+(v.z-u.z)*t)>a+(b-a)*t)return false
  }
 }
 if(blood)return blood.clear(s,s.sightBlocks,u,v,0,a,b-a);
 for(let o of s.sightBlocks){
  if(o===u||o===v)continue;
  let t=rayBox(u.x,u.z,v.x-u.x,v.z-u.z,o);
  if(t<1&&s.ground(o.x,o.z)+o.h>a+(b-a)*t)return false;
 }
 return true
}
export function cover(s,u){
 if(u.building||u.kind==='tank'||u.kind==='plane')return false;
 if(roomAt(s,u)&&near(s,u.x,u.z).some(o=>o.roomWall&&gap(u.x,u.z,o)<1.35))return true;
 if(s.ridge&&(bay(u.x,u.z)||houseAt(u.x,u.z)&&near(s,u.x,u.z).some(o=>o.kind==='facade'&&gap(u.x,u.z,o)<1.25)))return true;
 return near(s,u.x,u.z).some(o=>o.h>0&&o.h<1.5&&gap(u.x,u.z,o)<1.85)
}
export function armorMultiplier(s,tank,attacker){
 if(!attacker)return 1;
 let facing=Math.cos(heading(tank,attacker)-tank.hull);
 let vs=attacker.kind==='rocket'?1.15*(attacker.kit==='piercer'?1.25:1):attacker.kind==='tank'&&s.sides[attacker.side].ap?1.35:1;
 return vs*(facing>.57?.7:facing<-.55?1.61:s.sides[tank.side].skirts?.72:1.11)
}
function hurt(s,v,amount,k,by,head=false,hand=false,attack){
 if(v.hp<=0||v.aboard||v.side===k)return;
 if(v.kind==='transport'&&!attack?.sniperRound&&by&&['rifle','assault','sniper'].includes(by.kind)&&!attack?.arc)amount*=.58;
 if(!hand&&!attack?.sniperRound&&!v.building&&v.kind!=='tank'&&!by?.pilot&&by!==s.controlled&&cover(s,v))amount*=.58;
 if(v.kind==='tank'){
  if(attack?.kit==='atKit'){
   if(amount>=65)v.disabledUntil=s.t+4
  }else if(attack?.sx!=null){
   // Judge facing from the throw, even if the soldier moves during the fuse.
   amount*=armorMultiplier(s,v,{x:attack.sx,z:attack.sz})
  }else amount*=armorMultiplier(s,v,by)
 }
 if(!hand&&by?.kind==='rocket'&&!v.building&&v.kind!=='tank')amount*=.48;
 if(v.kind!=='plane'&&(v.pilot||v===s.controlled))amount*=.72;
 if(s.level<0&&v.side===s.assistSide)amount*=s.rules.damage;
 const hp=v.hp;
 v.hp=Math.max(0,v.hp-amount);v.hit=.16;v.quiet=0;
 if(!v.building)v.recovery=null;
 if(v.hp<hp)s.scores.damage(s,v,by,hp-v.hp,attack);
 if(by&&(attack?.sniperRound?attack.pilot||!s.online&&s.controlled===by:by.pilot||by===s.controlled)){
  let angle=v.kind==='tank'?Math.cos(heading(v,by)-v.hull):0;
  let flank=v.kind!=='tank'?'':angle<-.55?'REAR HIT':angle>.57?'FRONT ARMOR':'SIDE HIT';
  s.events.push({type:'hit',team:by.side,audience:attack?.sniperRound?attack.pilot:by.pilot,range:attack?.sniperRound?Math.round(attack.d):undefined,kill:v.hp===0,head,flank,hand,x:v.x,z:v.z})
 }
 if(!v.building&&v.kind!=='tank'&&by&&v.hp<=0)v.fall=heading(by,v);
 if(v.pilot||v===s.controlled){
  // Freeze the incoming bearing before either unit moves or a network frame is built.
  const bearing=attack?.sniperRound?Math.atan2(-attack.dx,attack.dz):
   attack?.sx!=null?heading(v,{x:attack.sx,z:attack.sz}):by?heading(v,by):null;
  s.events.push({type:'hurt',team:v.side,audience:v.pilot,victim:v.id,bearing})
 }
 if(!v.hp){
  for(const pins of s.intel)for(let i=pins.length-1;i>=0;i--)if(!pins[i].shot&&pins[i].targetId===v.id)pins.splice(i,1);
  if(v.pilot||v===s.controlled){
   const fired=attack&&s.scores.attacks.get(attack);
   const owner=fired?fired.row:s.scores.owner(by);
   const direct=fired?fired.direct:!!by?.pilot;
   s.events.push({type:'down',team:v.side,audience:v.pilot||0,name:owner?.name,direct,
    weapon:hand?'Melee':attack?.sniperRound?'Sniper':attack?.arc!=null?'Grenade':spec[by?.kind]?.name||'Explosion',
    range:attack?.sniperRound?Math.round(attack.d):attack?.arc!=null?Math.round(Math.hypot(attack.sx-v.x,attack.sz-v.z)):by?Math.round(dist(v,by)):null})
  }
  combatCredit(s,v,by);
  if(by&&!by.building&&by.hp>0){by.kills++;if(by.kills===3)message(s,by.side,'Veteran '+spec[by.kind].name+'  /  Faster reloads')}
  s.events.push({type:'dead',fall:v.fall,u:v,x:v.x,z:v.z,heavy:v.building||vehicle(v)});
  if(!v.building){s.sides[k].kills++;s.sides[v.side].lost++}
  else{refresh(s);message(s,v.side,spec[v.kind].name+' lost')}
  if(v.kind==='hq'){
   if(s.ffa)eliminate(s,v.side);
   else s.over={winner:k,why:'Headquarters destroyed'}
  }
 }
}
export function eliminate(s,k,drained=false){
 if(s.sides[k].out||s.over)return;
 Object.assign(s.sides[k],{out:true,tickets:0});
 for(const u of s.men)if(u.side===k)u.hp=0;
 for(const b of s.bases)if(b.side===k){b.hp=0;b.queue=[]}
 for(const p of s.points)if(p.claim===k||p.owner===k)Object.assign(p,{owner:-1,claim:-1,value:0});
 refresh(s);
 const alive=s.bases.filter(b=>b.kind==='hq'&&b.hp>0);
 for(const [i] of s.sides.entries())message(s,i,k===i?(drained?'Out of victory points  /  Spectating':'Your HQ fell  /  Spectating'):posts[k]+' eliminated  /  '+alive.length+' remain');
 if(alive.length===1)s.over={winner:alive[0].side,why:posts[alive[0].side]+(drained?' drained the last opposing victory points':' holds the last headquarters')}
}
function blast(s,x,z,k,damage,r,by,direct,fragment=false,attack,impactY){
 const y=impactY??attack?.y??(direct&&!direct.building&&direct.side!=null?feet(s,direct)+.7:s.ground(x,z)+.64);
 s.events.push({type:'blast',x,z,r,y});
 const broken=breakCover(s,x,z,y,damage,r,direct,fragment);
 for(let item of [...s.men,...s.bases]){
  if(item.hp<=0||item.side===k)continue;
  let d=item===direct?0:item.building?gap(x,z,item):Math.max(0,dist(item,{x,z})-item.r);
  if(item!==direct&&item.kind==='plane'&&Math.abs(feet(s,item)-y)>r)continue;
  if(item!==direct&&!item.building){
   const elevation=feet(s,item)+eye(item)*.52;
   if(s.ridge||item.deck||y-s.ground(x,z)>2.8)d=Math.hypot(d,Math.max(0,Math.abs(elevation-y)-1));
   if(d<r&&roomHit(s,{x,z},y+.1,item.x-x,elevation-y-.1,item.z-z,1))continue;
   if(s.ridge&&d<r&&(fragment||item.deck>0||y-s.ground(x,z)>2.8)&&!clearRay(s,{x,z},item,y+.1,elevation))continue
  }
  if(d>=r)continue;
  if(!s.ridge&&fragment&&!item.building&&s.sightBlocks.some(o=>o.h>1.6&&rayBox(x,z,item.x-x,item.z-z,o)<1))continue;
  let scale=item.building?.83:item.kind==='tank'&&d>0?.56:1;
  if(item.kind==='hunter'&&by?.kind==='tank'&&!fragment)scale*=.36;
  if(by?.kind==='hunter'&&item.kind!=='tank')scale*=item.building?.23:.12;
  if(fragment&&item.kind==='tank'){
   // Full damage needs a hull hit. Ordinary grenades lose punch at range.
   const at=attack.kit==='atKit',range=Math.hypot(x-attack.sx,z-attack.sz);
   const power=at?250:attack.kit==='fragKit'?105:145;
   scale=power/damage*(at?1:clamp(1-(range-14)/12,.35,1))*(d>0?.56:1)
  }else if(fragment&&attack?.kit==='atKit')scale=item.building?.37:.28;
  else if(fragment&&attack?.kit==='fragKit'&&item.building)scale*=.68;
  hurt(s,item,damage*(1-d/r)*scale,k,by,false,false,attack)
 }
 if(breach(s,broken))refresh(s)
}
export function reload(u){
 if(u.ammo>=spec[u.kind].clip||u.reload>0||u.swing>0||u.vault>0)return false;
 u.reload=u.reloadTime=spec[u.kind].reload*(u.kills>=3?.78:1);
 u.emptyReload=!u.ammo;return true
}
export function reloadPhase(u){return u.reload>0?1-u.reload/(u.reloadTime||spec[u.kind].reload):0}
export function spreadFor(u,ads,mg=false){
 if(u.kind==='plane')return ads?.009:.014;
 if(u.kind==='mg')return (u.moving?.048:u.posture==='prone'?.0027:u.crouch?.0045:.008)*(ads?1:1.8)*(1+.47*u.heat)*(u.suppressed>0?2:1);
 const automatic=u.kind==='assault',heavy=u.kind==='tank'||antiTank(u);
 let base=!mg&&u.kind==='sniper'?(ads?(u.moving?.0052:.00024):.058):mg?.018:heavy?.002:ads?(automatic?.0034:.00088):automatic?.023:.016;
 if(u.kind==='tank')return base;
 return base*(1+u.heat*(ads?1.6:1.14))*(u.suppressed>0?2.85:1)*(u.moving?1.45:1)*(u.posture==='prone'?.44:u.crouch?.67:1)*(u.lift>0?4.5:1+u.landing*5)
}
// Raycast against world cover and two hit regions per combatant.
export function trace(s,u,yaw,pitch,maxDist=185,origin=u){
 let dx=Math.sin(yaw),dz=-Math.cos(yaw),dy=Math.tan(pitch),y=origin===u?feet(s,u)+eye(u):origin.y;
 let result=null,head=false,d=maxDist;
 if(blood&&!s.ridge){
  [result,d]=blood.trace(s,u,origin,y,dx,dy,dz,d)
 }else for(let o of s.solids){
  if(o===u||o.hp<=0)continue;
  if(s.ridge){
   const t=obstacle(s,o,origin.x,y,origin.z,dx,dy,dz,d);
   if(t<d){d=t;result=o}
   continue
  }
  let t=rayBox(origin.x,origin.z,dx,dz,o);
  if(t>=d)continue;
  let base=s.ground(o.x,o.z),height=y+dy*t-base;
  if(height<=o.h&&height>=-.28){d=t;result=o}
  else if(height>o.h&&dy<0&&o.h>0){
   let top=(base+o.h-y)/dy;
   if(top<d&&inside(origin.x+dx*top,origin.z+dz*top,o,.001)){d=top;result=o}
  }
 }
 const wall=roomHit(s,origin,y,dx,dy,dz,d);
 if(wall){result=wall.hit;d=wall.d}
 for(let o of s.men){
  if(o===u||o.side===u.side||o.hp<=0||o.aboard)continue;
  // In prone the eye stays at the origin while hips and boots trail it.
  // Overlapping low volumes follow the facing direction, even from the side.
  if(o.height<1.04&&o.kind!=='tank'){
   const reach=clamp((1.06-o.height)/.57,0,1);
   for(let j=1;j<=4;j++){
    const length=.35*j*reach,px=o.x-Math.sin(o.angle)*length,pz=o.z+Math.cos(o.angle)*length;
    const x=px-origin.x,z=pz-origin.z,along=dx*x+dz*z,off=Math.abs(dx*z-dz*x);
    if(off>.31||along<.06)continue;
    const t=Math.max(.04,along-Math.sqrt(.31*.31-off*off));
    const h=y+dy*t-s.ground(px,pz)-(o.deck||0);
    if(t<d&&h>=-.02&&h<=.4-.036*j){d=t;head=false;result=o}
   }
  }
  let x=o.x-origin.x,z=o.z-origin.z,along=dx*x+dz*z,off=Math.abs(dx*z-dz*x),tank=vehicle(o);
  if(along<.06||along-o.r>d||off>(o.kind==='hunter'?1.1:tank?1.83:.48))continue;
  let t=Math.max(.04,along-Math.sqrt(Math.max(0,o.r*o.r-off*off))*.8);
  if(t>=d)continue;
  let h=y+dy*t-feet(s,o),top=o.kind==='hunter'?1.8:tank?2.98:eye(o)+.24;
  if(h<-.08||h>top)continue;
  if(!tank&&h>top-.35&&off>.3)continue;
  head=!tank&&h>top-.39;result=o;d=t;
 }
 let step=dy<-.18?.12:.75;
 for(let i=step;i<d;i+=step)if(y+i*dy<s.ground(origin.x+dx*i,origin.z+dz*i)){
  d=i;result=null;head=false;break
 }
 return {x:origin.x+dx*d,y:y+dy*d,z:origin.z+dz*d,target:result,d,head}
}
// One radio report per observer. Coordinates are copied once. Never send a
// reference that could follow a unit behind hard cover or through smoke.
function reportContact(s,side,observer,target,shot=false){
 const list=s.intel[side];
 const pin={source:observer.id,targetId:target.id,kind:target.kind,x:target.x,z:target.z,y:feet(s,target)+eye(target),
  shot,until:s.t+(shot?3:7)};
 const index=list.findIndex(a=>a.source===observer.id&&a.shot===shot);
 if(index<0)list.push(pin);else list[index]=pin
}
export function spot(s,u,yaw,pitch,aimed){
 if(!u||u.kind!=='sniper'||u.hp<=0||s.over)return 'Select a sniper';
 if(!aimed||u.reload||u.vault||u.swing||emplaced(s,u))return 'Aim through the scope to spot';
 if(u.radioAt>s.t)return 'Radio ready in '+Math.ceil(u.radioAt-s.t)+'s';
 const result=trace(s,u,yaw,pitch,REACH),v=result.target;
 if(!v||v.side==null||v.side===u.side||v.building||obscured(s,u,v))return 'Sight a visible enemy soldier or tank';
 reportContact(s,u.side,u,v);u.radioAt=s.t+5;
 message(s,u.side,'Spotted '+spec[v.kind].name.toLowerCase()+'  /  '+Math.round(result.d)+' m  ·  position marked for 7s');
 return ''
}
function signature(s,u){
 // Only nearby observers who can see the shooter report the muzzle flash.
 const seen=new Set([u.side]);
 for(const v of s.men)if(!seen.has(v.side)&&v.hp>0&&dist(v,u)<(v.kind==='sniper'?REACH:160)&&sight(s,v,u)){
  seen.add(v.side);reportContact(s,v.side,u,u,true)
 }
}
export const ZERO=75,VELOCITY=680,REACH=320;
function launchRound(s,u,yaw,pitch){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw),rise=Math.tan(pitch);
 const b={sniperRound:true,u,x:u.x,y:feet(s,u)+eye(u),z:u.z,dx,dz,rise,d:0,speed:VELOCITY*Math.cos(pitch),pilot:u.pilot||0};
 s.scores.launched(s,b,u);s.rounds.push(b);
 signature(s,u);
 // The report and muzzle flash happen immediately. Resolve impact after flight.
 s.events.push({type:'shot',own:true,from:u,flight:true,to:{x:b.x+dx*REACH,z:b.z+dz*REACH,y:b.y+rise*REACH}})
}
function flight(s,dt){
 for(let i=s.rounds.length-1;i>=0;i--){
  const b=s.rounds[i],u=b.u;
  const step=Math.min(b.speed*dt,REACH-b.d);
  const slope=blood?blood.slope(b.rise,ZERO,b.d,step,b.speed):b.rise+4.905*(ZERO-2*b.d-step)/(b.speed*b.speed);
  const hit=trace(s,u,Math.atan2(b.dx,-b.dz),Math.atan(slope),step,b);
  b.d+=hit.d;b.x=hit.x;b.z=hit.z;b.y=hit.y;
  if(!hit.target&&hit.d===step&&b.d<REACH-.001)continue;
  s.rounds.splice(i,1);
  incoming(s,u,hit);
  s.events.push({type:'impact',from:u,to:hit,own:true});
  const v=hit.target;
  if(!v||v.side==null||v.side===u.side||v.kind==='tank'||v.building)continue;
  // Preserve the original damage curve through 160 m, then taper at extreme range.
  const falloff=b.d<=160?Math.min(1,1-(b.d-110)*.005):.75-.1*(b.d-160)/(REACH-160);
  const power=(hit.head?192:spec.sniper.damage)*falloff;
  hurt(s,v,power,u.side,u,hit.head,false,b)
 }
}
export function shoot(s,u,yaw,pitch,ads=false,coax=false){
 if(u.kind==='hunter'&&u.settle>0)return false;
 if(u.kind==='transport'||u.aboard)return false;
 let a=spec[u.kind],mg=coax&&(u.kind==='tank'||emplaced(s,u)),heavy=!mg&&(antiTank(u)||u.kind==='tank');
 if(u.climb||u.hp<=0||s.over||u.swing>0||u.vault>0||(!mg&&(u.cd>0||u.reload>0||u.ammo===0))||(mg&&u.coax>0))return false;
 if(mg)u.coax=.092+clamp(u.coax,-.019,0);
 else{u.cd=a.delay+(u.kind==='assault'&&u.fireAge<.15?clamp(u.cd,-.024,0):0);u.ammo--;if(!u.ammo)reload(u)}
 let spread=mg&&u.kind!=='tank'?(.0045+.006*u.heat)*(ads?.69:1):spreadFor(u,ads,mg);
 u.heat=Math.min(1.8,u.heat+(mg?.14:u.kind==='assault'?.36:.47));u.fireAge=0;
 // Circular distribution gives a stable centre and no diagonal extremes.
 let theta=s.random()*Math.PI*2,radius=Math.sqrt(s.random())*spread;
 if(!mg&&u.kind==='sniper'){
  launchRound(s,u,yaw+Math.cos(theta)*radius,pitch+Math.sin(theta)*radius);return true
 }
 let result=trace(s,u,yaw+Math.cos(theta)*radius,pitch+Math.sin(theta)*radius,u.kind==='plane'?100:185);
 if(!heavy)incoming(s,u,result);
 if(u.kind==='mg')pinDown(s,u,result);
 let v=result.target;
 s.events.push({type:'shot',from:u,to:result,heavy,coax:mg,own:u===s.controlled||!!u.pilot});
 if(heavy){
  if(result.y-s.ground(result.x,result.z)<7||v)blast(s,result.x,result.z,u.side,a.damage*clamp(2-result.d/a.range,.23,1),antiTank(u)?2.65:s.sides[u.side].ap?3.25:5.8,u,v,false,null,result.y);
 }else if(v&&v.side!=null&&v.side!==u.side){
  let power=(mg?28:a.damage)*clamp(1.61-result.d/(mg?59:a.range),.27,1);
  if(v.building)power*=v.kind==='hq'?.12:.23;
  else if(v.kind==='tank')power*=u.kind==='plane'?.4:.013;
  else if(result.head)power*=u.kind==='plane'?1:3.25;
  else if((u.pilot||u===s.controlled)&&!mg&&result.d<12)power*=u.kind==='rifle'?1.31:1.2;
  hurt(s,v,power,u.side,u,result.head);
 }
 return true
}
// Both the sight preview and the visible grenade use this trajectory.
export function grenadePoint(g,t){
 t=clamp(t,0,1);
 return {x:g.sx+(g.x-g.sx)*t,z:g.sz+(g.z-g.sz)*t,y:blood?blood.arc(g.sy,g.y,g.arc,t):g.sy+(g.y-g.sy)*t+g.arc*4*t*(1-t)}
}
export function grenadePath(s,u,yaw,pitch){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw);
 let d=clamp(18+pitch*(pitch<0?28:19),3,u.kit==='atKit'?20:31);
 let g={u,side:u.side,kit:u.kit,sx:u.x,sz:u.z,sy:feet(s,u)+eye(u)-.16,left:1.48};
 // Land on the near side if the arc intersects a roof, tree, or wall.
 for(let pass=0;pass<6;pass++){
  g.x=u.x+dx*d;g.z=u.z+dz*d;g.y=s.ground(g.x,g.z)+.09;
  if(u.deck&&roomAt(s,u)&&roomAt(s,g)===roomAt(s,u))g.y+=u.deck;
  else if(s.ridge&&u.deck>1.8&&houseAt(g.x,g.z)===houseAt(u.x,u.z))g.y+=DECK;
  g.arc=.27+.164*d;g.flight=clamp(.25*Math.sqrt(d),.45,1.38);
  let stop=d;
  for(let k=1,n=Math.ceil(d/.16);k<=n;k++){
   let p=grenadePoint(g,k/n);
   const blocked=s.ridge?s.solids.some(o=>inside(p.x,p.z,o,.07)&&solid(o,p.x,p.y-(o.y??s.ground(o.x,o.z)),p.z)):near(s,p.x,p.z).some(o=>!o.roomWall&&o.h>0&&inside(p.x,p.z,o,.07)&&s.ground(o.x,o.z)+o.h>=p.y-.07);
   if(Math.abs(p.x)>s.X||Math.abs(p.z)>s.Z||blocked||touchesPanel(s,p)||p.y<s.ground(p.x,p.z)){
    stop=Math.max(.12,(k-1)/n*d-.13);g.blocked=true;break
   }
  }
  if(stop>=d)break;
  d=stop
 }
 return g
}
export function grenade(s,u,yaw,pitch){
 if(u.climb||vehicle(u)||u.grenade>0||u.hp<=0||u.swing>0||u.vault>0||u.reload>0||s.over)return false;
 let g=grenadePath(s,u,yaw,pitch);if(dist(g,u)<.55)return false;
 s.scores.launched(s,g,u);u.grenade=u.kit==='atKit'?16:u.kit==='fragKit'?8:12;s.shells.push(g);return true
}
const hunting=o=>o?.mission==='armor'||o?.mission==='infantry';
const preferred=(o,v)=>!v.building&&(v.kind==='tank')===(o.mission==='armor');
// A seen muzzle flash gives small arms a longer, less accurate return shot.
const counterRange=u=>u.kind==='rifle'?65:u.kind==='assault'?41:0;
const grenadeRange=u=>u.kit==='atKit'?20:14;
const antiTank=u=>u.kind==='rocket'||u.kind==='hunter';
const needsGrenade=(u,v)=>v.kind==='tank'&&!u.building&&!antiTank(u)&&u.kind!=='tank';
// Keep the opening lanes in the teaching scenarios safe from longer AI shots.
export const engagementRange=(s,u)=>u.kind==='sniper'&&s.level<0?110:spec[u.kind].range;
// Track one target through the traverse. Recheck the shot at the muzzle
// so smoke, a crest, or an intervening wall can break the lock.
function defendHQ(s,b,dt){
 const gun=spec.cannon;
 b.cd=Math.max(0,b.cd-dt);b.scan-=dt;
 const valid=u=>u&&u.hp>0&&!u.aboard&&u.side!==b.side&&dist(b,u)<=(vehicle(u)?gun.range:gun.range/2);
 if(b.scan<=0){
  b.scan=.22;
  let best=Infinity;
  b.aim=null;
  for(const u of s.men){
   if(!valid(u))continue;
   const score=(u.kind==='tank'?0:u.kind==='transport'?100:200)+dist(b,u)+u.hp/u.max*20;
   if(score<best&&sight(s,b,u)){b.aim=u;best=score}
  }
 }
 const v=b.aim;
 if(!valid(v))return;
 const delta=heading(b,v)-b.angle,diff=Math.atan2(Math.sin(delta),Math.cos(delta));
 const turn=1.55*dt;
 b.angle+=clamp(diff,-turn,turn);
 const y=feet(s,v)+eye(v)*.77;
 b.pitch=Math.atan2(y-feet(s,b)-eye(b),dist(b,v));
 if(b.cd>0||Math.abs(diff)>turn||!sight(s,b,v))return;
 b.cd=gun.delay;
 const to={x:v.x,z:v.z,y,target:v};
 s.events.push({type:'shot',from:b,to,heavy:true,own:false});
 // Solid shot has no area damage. Infantry can spread out and rush the gun.
 s.events.push({type:'blast',x:v.x,z:v.z,y,r:1.35});
 hurt(s,v,vehicle(v)?gun.damage:54,b.side,b)
}
function acquire(s,u){
 const support=u.task?.role==='support',mark=support?u.task.mark:null;
 const range=engagementRange(s,u);let best=Infinity,v=null;
 for(let o of [...s.men,...s.bases]){
  if(o.hp<=0||o.aboard||o.side===u.side||o.building&&(u.post||u.order?.mission==='defend'))continue;
  let d=dist(u,o);
  if(d>range+(o.building?o.w*.32:0)&&!(d<=counterRange(u)&&returningFire(s,u,o)))continue;
  if(u.kind==='sniper'&&o.building)continue;
  if(needsGrenade(u,o)&&(u.grenade>0||d>grenadeRange(u)))continue;
  if(support&&(o.building||o.kind==='tank'||!inLane(u,mark,o)))continue;
  if(u.kind==='bunker'&&(Math.cos(heading(u,o)-mgAngle(u.facing??u.side*2))<MG_COS||o.kind==='tank'||o.building))continue;
  // An explicit map target takes precedence over autonomous role scoring.
  if(u.order?.byMap&&!hunting(u.order)&&u.order.target===o&&sight(s,u,o))return o;
  let heavy=antiTank(u)||u.kind==='tank';
  let score;
  if(blood){
   score=blood.score(d,!!o.building,o.kind==='bunker',o.kind==='tank',antiTank(u),heavy,
    u.kit==='atKit'&&u.grenade<=0,u.order?.target===o||u.order?.focusId===o.id)
  }else{
   score=d+(o.building?(o.kind==='bunker'?3:13):0)+(o.kind==='tank'?(antiTank(u)?-76:heavy?-19:41):0);
   if(antiTank(u)&&!o.building&&o.kind!=='tank')score+=65;
   if(u.kit==='atKit'&&u.grenade<=0&&o.kind==='tank'&&d<=20)score-=97;
   if(u.order?.target===o||u.order?.focusId===o.id)score-=70;
  }
  if(needsGrenade(u,o)&&u.kit!=='atKit')score-=38;
  if(returningFire(s,u,o))score-=14;
  // Rank visible prey ahead of opportunistic fire, then by distance.
  if(hunting(u.order))score=preferred(u.order,o)?d-1000:d+(o.building?100:0);
  if(score>=best||!sight(s,u.crouch&&(u.task||u.ducking)?{...u,height:1.61}:u,o))continue;
  v=o;best=score
 }
 if(!v&&support&&dist(u,mark)<=range&&sight(s,u,mark))return {...mark,kind:'area',hp:1};
 return v
}
// Use player shot geometry for an unsupported infantryman. Tracking error
// grows with range and movement, then settles as the shooter holds aim.
function pinDown(s,u,to){
 for(const a of s.men)if(a.side!==u.side&&a.hp>0&&!vehicle(a)&&dist(a,to)<2.5&&sight(s,u,a))
  a.suppressed=Math.max(a.suppressed,.85)
}
function aimedShot(s,u,v,d){
 const a=spec[u.kind],rifle=u.kind==='rifle';
 const error=(1+concealment(s,v)*.68)*((rifle?.33+d*.0055:.18+d*.02)+(v.moving?.17:0)+(u.moving?.085:0))*
  (u.crouch?.85:1)*(u.fireAge>.6?1.18:1);
 const angle=s.random()*Math.PI*2,radius=Math.sqrt(s.random())*(error+d*spreadFor(u,true));
 const to=trace(s,u,u.angle+Math.atan2(Math.cos(angle)*radius,d),
  u.pitch+Math.atan2(Math.sin(angle)*radius,d),d+6);
 u.heat=Math.min(1.8,u.heat+(rifle?.47:.36));u.fireAge=0;
 incoming(s,u,to);
 s.events.push({type:'shot',from:u,to,heavy:false,own:false});
 const hit=to.target;
 if(hit?.side!=null&&hit.side!==u.side&&!hit.building&&hit.kind!=='tank'){
  const power=a.damage*clamp(1.61-to.d/a.range,.27,1);
  hurt(s,hit,power*(to.head?1.65:1),u.side,u,to.head)
 }
}
function autoFire(s,u,v,d){
 if(u.kind==='hunter'&&u.settle>0)return;
 let a=spec[u.kind],b=u.kind==='bunker',heavy=u.kind==='tank'||antiTank(u);
 const precise=u.kind==='sniper';
 if(u.cd>0||u.reload>0||u.readyAt>s.t||precise&&(v.building||d>engagementRange(s,u)))return;
 // Recheck geometry at the firing instant, including a newly lowered target.
 if((!v.building&&d>a.range&&!(d<=counterRange(u)&&returningFire(s,u,v)))||!sight(s,u,v)){u.scan=0;return}
 const armor=needsGrenade(u,v);
 if(!b&&u.grenade<=0&&((armor&&d<=grenadeRange(u))||
    (u.kit==='fragKit'&&v.kind!=='plane'&&d>=7&&d<25&&v.kind!=='tank'&&v.kind!=='area'&&!v.building))){
  // Stagger ordinary throws so the tank has time to move and the squad saves grenades.
  if(armor&&u.kit!=='atKit'&&s.shells.some(g=>g.side===u.side&&dist(g,v)<3))return;
  const yaw=heading(u,v),pitch=(d-18)/(d<18?28:19),path=grenadePath(s,u,yaw,pitch);
  if(!path.blocked&&dist(path,v)<2&&grenade(s,u,yaw,pitch)){
   u.cd=.85;s.events.push({type:'gear',from:u});return
  }
 }
 if(armor)return;
 if(!b){u.ammo--;if(!u.ammo)reload(u)}
 let delay=precise?2.3:b?.21:u.kind==='assault'?.165:u.kind==='rifle'?.79:1;
 const duel=u.duel&&u.suppressed<=0&&(v.pilot||v===s.controlled);
 if(duel&&u.kind==='rifle')delay=.34+.0007*d;
 else if(u.kind==='rifle'&&returningFire(s,u,v))delay=s.level===2?.34:.39;
 let spirit=u.spirit||0,support=u.task?.role==='support';
 u.cd=delay*(.87+s.random()*.34)*(1-spirit*.15)*(support?.65:1);
 if(precise){
  u.cd=Math.max(2.05,u.cd);signature(s,u);
  if(v.kind!=='area'&&!(u.radioAt>s.t)){reportContact(s,u.side,u,v);u.radioAt=s.t+10}
 }
 if(u.kind==='mg'){
  if(!u.burst)u.burst=6;
  u.cd=--u.burst?.125:.95
 }
 if(u.kind==='assault'&&!support){
  if(!u.burst)u.burst=d<11?6:returningFire(s,u,v)?5:d<18?4:3;
  u.cd=--u.burst?.105+s.random()*.023:(d<11?.36:d<18?.53:.68)*(1-.12*spirit)
 }
 if(duel||!heavy&&!precise&&returningFire(s,u,v))return aimedShot(s,u,v,d);
 u.fireAge=0;
 if(support)pin(s,u);
 let chance=v.building?.94:v.kind==='tank'?.86:clamp((heavy?.76:b?.67:.79)-d*(heavy?.0075:.0095)-(v.moving?.095:0)-(v.posture==='prone'&&d>7?.25:v.crouch?.12:0),.16,.83);
 if(b&&!v.building&&v.kind!=='tank'&&!cover(s,v)){v.suppressed=1.9;
  if((s.leads?v.bot:v.side!==s.assistSide)&&!v.pilot&&s.sides[v.side].smoke&&v.smoke<=0)smoke(s,v,u.x,u.z)
 }
 if(precise)chance=clamp(.84-d*.003-(d<18?.39:0)-(v.moving?.19:0)-(v.posture==='prone'?.28:v.crouch?.13:0),.16,.78);
 // Recruit affects autonomous opponents, never direct shots or a human team.
 if(s.level===0&&!s.versus&&u.side!==s.assistSide&&!v.building)chance*=.86;
 if(spirit)chance=Math.min(.95,chance+.09*spirit);
 if(support)chance*=.61;
 if(u.task&&u.order&&u.task.role!=='focus')chance*=.72;
 if(u.suppressed>0)chance*=.31;
 if(u.kills>=3)chance=Math.min(1,chance+.085);
 if(heavy&&v.kind!=='tank'&&!v.building)chance*=antiTank(u)?.34:.73;
 if(u.kind==='mg')chance*=u.moving?.32:.86;
 if(v.kind==='plane')chance=Math.min(.8,chance*(u.kind==='mg'?1.45:u.kind==='rifle'?.86:.73));
 chance*=1-concealment(s,v)*.45;
 let hit=s.random()<chance&&v.kind!=='area';
 let rad=hit?0:(heavy?3.6:.72)+s.random()*2.1,ang=s.random()*6.28;
 let x=v.x+Math.sin(ang)*rad,z=v.z+Math.cos(ang)*rad;
 let to={x,z,y:s.ground(x,z)+(v.deck||0)+(hit?(v.building?1.82:eye(v)*.8):s.random()*1.5)};
 if(hit)to.target=v;
 if(!heavy){
  // Misses strike the first intervening wall rather than passing through it.
  if(!hit){
   let y=feet(s,u)+eye(u),t=1;
   if(s.ridge){
    for(const o of s.solids){
     if(o===u)continue;
     const j=obstacle(s,o,u.x,y,u.z,x-u.x,to.y-y,z-u.z,t);
     if(j<t){t=j;to.target=o}
    }
   }else for(let o of s.sightBlocks){
    if(o===u||o.h<=0)continue;
    let j=rayBox(u.x,u.z,x-u.x,z-u.z,o);
    if(j<t&&y+(to.y-y)*j<=s.ground(o.x,o.z)+o.h){t=j;to.target=o}
   }
   const wall=roomHit(s,u,y,x-u.x,to.y-y,z-u.z,t);
   if(wall){t=wall.d;to.target=wall.hit}
   if(t<1){to.x=u.x+(x-u.x)*t;to.z=u.z+(z-u.z)*t;to.y=y+(to.y-y)*t}
  }
  if(u.kind==='mg')pinDown(s,u,to);
  incoming(s,u,to)
 }
 s.events.push({type:'shot',from:u,to,heavy,own:false});
 if(heavy)blast(s,x,z,u.side,a.damage*.83,antiTank(u)?2.3:s.sides[u.side].ap?3.12:4.66,u,hit?v:null,false,null,to.y);
 else if(hit)hurt(s,v,(b?16:precise?57:a.damage*.61)*(v.kind==='tank'?.009:v.building?.19:1),u.side,u);
}
export function vault(s,u){
 if(!u||vehicle(u)||u.vault>0||u.swing>0||u.lift>0||u.vy>0)return false;
 if(u.deck>0||u.climb)return false;
 let dx=Math.sin(u.angle),dz=-Math.cos(u.angle),d=Infinity,lip=null;
 for(let o of s.props){
  if((o.h>1.3&&o.kind!=='revet')||o.h<=0||o.air)continue;
  let q=rayBox(u.x,u.z,dx,dz,o);
  if(q<d){d=q;lip=o}
 }
 if(d>1.8)return false;
 for(let n=d+.85;n<d+3.4;n+=.14){
  let x=u.x+dx*n,z=u.z+dz*n;
  if(Math.abs(x)>=s.X||Math.abs(z)>=s.Z||s.blocks.some(o=>inside(x,z,o,u.r+.06)))continue;
  if(s.blocks.some(o=>o!==lip&&o.h>1.3&&rayBox(u.x,u.z,dx,dz,o,u.r)<n))return false;
  u.vault=.4;u.jump={x:u.x,z:u.z,y:feet(s,u)};u.x=x;u.z=z;return true
 }
 return false
}
function pursue(s,u,o){
 let prey=null,range=Infinity;
 for(const v of s.men){
  if(v.side===u.side||v.hp<=0||!preferred(o,v))continue;
  const d=dist(u,v);
  if(d<range){range=d;prey=v}
 }
 // A visible tank wins over a closer tank behind a building.
 if(u.aim&&preferred(o,u.aim))prey=u.aim;
 if(o.target!==prey){o.target=prey;u.path=[];u.repath=0}
 if(!prey){o.x=u.x;o.z=u.z}
}
export const HQ_RADIUS=17;
export function atBase(s,u){
 const b=hq(s,u.side);
 return !!b&&b.hp>0&&dist(u,b)<(u.kind==='plane'?30:HQ_RADIUS)
}
function recover(s,u,dt){
 // Damage resolves in this tick. Count only time spent recovering after it.
 if(u.hit>0&&u.quiet<=dt)return;
 if(u.hp>=u.max||!atBase(s,u)){
  u.recovery=null;
  const medic=hasDressings(s,u);
  if(u.order?.mission!=='retreat'&&u.quiet>(medic?4:7)&&u.kind!=='tank'&&u.kind!=='plane')
   u.hp=Math.min(u.max,u.hp+dt*(medic?(u.kills>=3?10:8):u.kills>=3?6.5:4.4));
  return
 }
 // A continuous stay restores the missing health in one training cycle.
 const r=u.recovery??={start:u.hp,elapsed:0};
 r.elapsed+=dt;
 const t=Math.min(1,r.elapsed/spec[u.kind].time);
 u.hp=t>=1-1e-9?u.max:r.start+(u.max-r.start)*t*(.35+.65*t)
}
// Turn along the shortest arc. Both axes move concurrently, including during reload.
export function traverseTank(u,yaw,pitch,dt){
 const delta=yaw-u.angle,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
 const rise=pitch-u.pitch,step=dt*Math.PI/180;
 u.angle+=clamp(turn,-50*step,50*step);
 u.pitch+=clamp(rise,-22*step,22*step);
 return Math.abs(turn)<=50*step+.008&&Math.abs(rise)<=22*step+.008
}
function guardArea(s,u,anchor,v,dt){
 const threat=v?.hp>0&&!v.building&&sight(s,{...u,height:1.61},v)?v:null;
 let p=u.post;
 // Reconsider a compromised position without following unseen targets.
 const flanked=threat&&p&&(p.bearing==null||Math.cos(heading(p,threat)-p.bearing)<.5);
 if(!p||s.t>=p.check&&(flanked||p.barrier&&!s.props.includes(p.barrier))){
  const goal=p?.anchor||{x:anchor.x,z:anchor.z};
  p=u.post=defensePost(s,u,goal,threat);
  p.anchor=goal;p.check=s.t+1.5;
  if(threat)p.bearing=heading(p,threat);
  u.path=[];u.repath=0
 }
 let moving=dist(u,p)>.34;
 if(moving){
  while(p.path.length&&dist(u,p.path[0])<.25)p.path.shift();
  const step=p.path[0];
  if(step){
   const yaw=heading(u,step),l=Math.min(dist(u,step),dt*spec[u.kind].speed*(u.suppressed>0?.48:.94));
   if(travel(s,u,l*Math.sin(yaw),-l*Math.cos(yaw))<l*.1)p.stuck=(p.stuck||0)+dt;
   else p.stuck=0;
   if(!threat&&u.kind!=='tank')u.angle=yaw
  }
  if(!step||p.stuck>.65){
   if(!p.retried){
    p.path=route(s,u,p,true);p.retried=true;p.stuck=0
   }else{p.x=u.x;p.z=u.z;moving=false}
  }
 }
 if(!vehicle(u)){
  const peek=threat&&!u.reload&&u.cd<.23&&!sight(s,{...u,height:1.06},threat);
  u.ducking=!moving&&!peek;
  posture(u,u.ducking?'kneel':'stand')
 }
 return !moving
}
// The pilot sets a heading and throttle. A terrain-following autopilot
// handles clearance and turns back before the aircraft leaves the map.
export function fly(s,u,dt,speed){
 const x=u.x,z=u.z,alt=s.ground(x,z)+u.deck;
 const vx=Math.sin(u.angle),vz=-Math.cos(u.angle);
 if(Math.abs(x+vx*speed*.95)>s.X-3||Math.abs(z+vz*speed*.95)>s.Z-3)
  u.angle=heading(u,{x:0,z:0});
 const delta=u.angle-u.hull;
 u.hull+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-2.15*dt,2.15*dt);
 const turn=u.angle-u.hull;
 u.angle=u.hull+clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.54,.54);
 const dx=Math.sin(u.hull),dz=-Math.cos(u.hull);
 travel(s,u,dx*speed*dt,dz*speed*dt);
 const ground=s.ground(u.x,u.z);
 let safe=ground+16;
 for(const d of [7,14,22])safe=Math.max(safe,s.ground(u.x+d*dx,u.z+d*dz)+16-d*.25);
 u.deck=Math.max(14,alt+clamp(safe-alt,-12*dt,24*dt)-ground);
 u.moving=true;u.walk+=speed*dt
}
function sortie(s,u,dt){
 let leg=u.order;
 if(hunting(leg)&&(!leg.target||leg.target.hp<=0))pursue(s,u,leg);
 if(leg?.target?.hp<=0||leg?.escort?.hp<=0||leg&&!leg.escort&&!leg.target&&!hunting(leg)&&dist(u,leg)<14){
  u.patrol={x:leg.x,z:leg.z};nextLeg(u);leg=u.order
 }
 u.scan-=dt;
 if(u.scan<=0){
  u.scan=.22;u.aim=null;
  if(!leg?.move){
   let score=Infinity;
   for(const v of s.men){
    if(v.hp<=0||v.aboard||v.side===u.side)continue;
    const d=dist(u,v);
    if(d>spec.plane.range||d<17||Math.cos(heading(u,v)-u.hull)<.7)continue;
    const value=d-(leg?.target===v?100:0);
    if(value<score&&sight(s,u,v)){u.aim=v;score=value}
   }
  }
 }
 const enemy=u.aim,target=leg?.target||leg?.escort||leg||u.patrol;
 const d=dist(u,target),orbit=!leg||leg.mission==='defend'||leg.mission==='escort';
 let speed=spec.plane.speed;
 if(!orbit&&d<18)u.extendUntil=s.t+1.48;
 if(orbit&&d<25){
  speed=17;u.angle=heading(u,target)+Math.PI/2+clamp((11-d)*.07,-.8,.8)
 }else if(!orbit&&d<18||u.extendUntil>s.t)u.angle=u.hull;
 else u.angle=heading(u,target);
 u.pitch=-.17;
 if(enemy?.hp>0&&dist(u,enemy)>15&&Math.cos(heading(u,enemy)-u.hull)>.82&&sight(s,u,enemy)){
  const yaw=heading(u,enemy);
  u.pitch=Math.atan2(feet(s,enemy)+eye(enemy)*.72-feet(s,u)-eye(u),dist(u,enemy));
  if(!orbit&&!(u.extendUntil>s.t))u.angle=yaw;
  if(shoot(s,u,yaw,u.pitch,true))u.cd=.19
 }
 fly(s,u,dt,speed)
}
function updateBot(s,u,dt){
 if(u.kind==='plane'){sortie(s,u,dt);return}
 if(u.swing>0||u.flinch>.1)return;
 if(u.task)guide(s,u,dt);
 let leg=u.order;
 if(leg?.board&&boarding(s,u,leg))return;
 if(leg?.mission==='garrison'){
  const room=roomAt(s,leg);
  if(!room?.tower||room.owner&&room.owner.side!==u.side||u.deck){nextLeg(u);return}
  if(ladderNear(s,u)===room.ladder){
   if(towerLoad(s,room)>=TOWER_LIMIT){nextLeg(u);return}
   if(jump(s,u)){
    nextLeg(u);
    // Leave the hatch clear. Claim separate corners even during simultaneous climbs.
    const dx=room.w/2-1,dz=room.d/2-1;
    u.towerPost=[[-dx,-dz],[dx,dz],[-dx,dz]].map(([x,z])=>({x:room.x+x,z:room.z+z}))
     .find(p=>!s.men.some(a=>a!==u&&a.hp>0&&(a.deck||a.climb)&&dist(a.towerPost||a,p)<1))
   }
   return
  }
 }
 if(u.towerPost){
  const p=u.towerPost,d=dist(u,p);
  if(!u.deck||leg||d<.12)u.towerPost=null;
  else{
   const f=Math.min(1,dt*spec[u.kind].speed/d);
   travel(s,u,(p.x-u.x)*f,(p.z-u.z)*f)
  }
 }
 if(leg?.mission==='retreat'&&atBase(s,u)){
  leg.move=false;
  if(u.hp>=u.max)nextLeg(u)
 }else if(leg?.mission==='retreat')leg.move=true;
 if(leg?.mission==='escort'){
  const ally=leg.escort;
  if(!ally||ally.hp<=0||ally.aboard)nextLeg(u);
  else{
   if(dist(leg,ally)>3){u.path=[];u.repath=0}
   leg.x=ally.x;leg.z=ally.z
  }
 }
 if(hunting(leg)&&leg.target?.hp<=0){
  if(leg.next?.length)nextLeg(u);
  else u.scan=0
 }
 leg=u.order;
 // An attack-move waypoint on a flag should finish the capture, even with a fast tank.
 const securing=u.kind!=='transport'&&leg?.capture&&leg.next?.length&&leg.capture.owner!==u.side&&
  !leg.capture.contested&&!u.deck&&dist(u,leg.capture)<CAP-.2&&dist(u,leg)<2.2;
 if(leg&&leg.mission!=='defend'&&!u.task&&!securing&&!hunting(leg)&&leg.mission!=='escort'&&leg.mission!=='retreat'&&(leg.target?.hp<=0||!u.deck&&!leg.target&&dist(u,leg)<(leg.next?.length?2.2:.58)))nextLeg(u);
 u.scan-=dt;u.repath-=dt;
 if(u.kind==='transport'){u.aim=null;u.scan=1}
 if(u.scan<=0){
  const last=u.aim;
  u.scan=.17+s.random()*.105;
  u.aim=u.order?.move&&!['wide','close','move'].includes(u.task?.role)?null:acquire(s,u);
  if(hunting(u.order))pursue(s,u,u.order);
  react(s,u,last)
 }
 let v=u.aim;
 const defending=leg?.mission==='defend';
 const guarding=u.task?.role==='guard'&&['hold','move','cover'].includes(u.task.id);
 const anchor=defending?leg:guarding?u:u.guardHere;
 const holdLevel=defending&&leg.here&&u.deck>0;
 const building=defending&&leg.indoor&&!u.deck&&defendRoom(s,leg,u.side);
 if(u.indoor&&!building){u.indoor=null;u.ducking=false;posture(u,'stand')}
 const local=building||holdLevel||anchor&&!u.deck&&(!!u.post||dist(u,anchor)<=12);
 if(building){
  if(defendInside(s,u,building,dt)&&leg.next?.length){nextLeg(u);return}
  if(v&&!sight(s,u,v))v=null
 }else if(holdLevel){
  if(leg.next?.length){nextLeg(u);return}
  u.ducking=!v||u.reload>0;
  posture(u,u.ducking?'kneel':'stand')
 }else if(local){
  if(guardArea(s,u,anchor,v,dt)&&leg?.next?.length){nextLeg(u);return}
 }else if(u.kind!=='transport'&&!defending&&!(u.deck&&roomAt(s,u)?.tower)&&maneuver(s,u,v,dt))return;
 if(local&&v?.building)v=null;
 if(v&&v.hp>0&&!obscured(s,u,v)){
  const d=dist(u,v),yaw=heading(u,v),pitch=Math.atan2(feet(s,v)+(v.building?1.5:eye(v)*.78)-feet(s,u)-eye(u),d);
  const aligned=u.kind!=='tank'||traverseTank(u,yaw,pitch,dt);
  if(u.kind!=='tank'){u.angle=yaw;u.pitch=pitch}
  if(d<=1.44&&u.kind!=='tank'&&v.kind!=='tank'&&!v.building&&u.meleeWait<=0&&closeTarget(s,u,false)&&melee(s,u))return;
  if(aligned)autoFire(s,u,v,d);
  const closing=needsGrenade(u,v)&&u.order?.target===v&&d>grenadeRange(u);
  const trailing=u.order?.mission==='escort'&&dist(u,u.order)>8;
  if(u.sideStep&&u.moving)return;
  const pushing=u.order?.push&&u.suppressed<=0&&!u.reload&&d>9&&
   !returningFire(s,u,v)&&dist(u,u.order)>4;
  if(!pushing&&!defending&&!closing&&!trailing&&!['follow','wide','close','move'].includes(u.task?.role)&&(!u.order||((!u.order.target||u.order.target===v)&&!(u.kind==='assault'&&d>13&&u.suppressed<=0)&&!(v.kind==='tank'&&!['tank','rocket','hunter'].includes(u.kind)&&!u.order.target))))return;
 }
 let o=u.order;if(local||!o||securing)return;
 // Hold throwing distance between volleys instead of walking into the hull.
 if(o.target&&needsGrenade(u,o.target)&&dist(u,o.target)<=grenadeRange(u)&&sight(s,u,o.target))return;
 if((o.mission==='retreat'&&!o.move)||(o.mission==='escort'&&dist(u,o)<5)||(hunting(o)&&!o.target))return;
 if(o.target?.hp<=0){nextLeg(u);return}
 if(o.target){o.x=o.target.x;o.z=o.target.z}
 if(!u.deck&&dist(u,o)<.58){nextLeg(u);return}
 // Check actual progress, including sideways sliding and separation from
 // other troops. Travel alone can report movement while a squad is pinned.
 const check=u.progressCheck,waypoint=u.path[0];
 let stalled=false;
 if(!u.deck&&(!check||check.p!==waypoint||s.t>=check.until)){
  const remaining=waypoint?dist(u,waypoint):dist(u,o);
  stalled=!!check&&check.p===waypoint&&remaining>.11&&check.remaining-remaining<.16;
  u.progressCheck={p:waypoint,remaining,until:s.t+.72}
 }
 if(!u.deck&&(stalled||u.repath<=0||!u.path.length&&u.repath<.8)){
  u.path=route(s,u,o,stalled||u.blockedTime>.3);u.repath=3.8+s.random();
  if(u.task&&!o.target){let last=u.path.at(-1)||u;if(dist(last,o)<2.8&&dist(last,o)>.05&&!s.blocks.some(b=>rayBox(last.x,last.z,o.x-last.x,o.z-last.z,b,u.r+.025)<1))u.path.push(o)}}
 const ladder=u.deck>0&&roomAt(s,u)?.ladder;
 if(ladder&&ladderNear(s,u)){jump(s,u);return}
 let p=ladder||(s.ridge&&u.deck>0?stairsOut(u):u.path[0]);
 if(!p){
  if(o.board){u.repath=Math.min(u.repath,.4);return}
  if(!u.task&&!o.target&&(dist(u,o)<3.5||o.next?.length&&(u.blockedTime=(u.blockedTime||0)+dt)>2))nextLeg(u);
  return
 }
 let d=dist(u,p);
 if(d<(u.path.length>1?.11:.32)){u.path.shift();return}
 let pace=u.task?.id==='follow'?(dist(u,u.task.leader)>8?1.48:1.08):u.task&&u.order.move?1:.84;
 if(u.task&&(u.task.leader.pilot||u.task.leader===s.controlled)&&(s.leads?.[u.side]||s.lead).rank>=3&&!(s.leads?.[u.side]||s.lead).shock)pace*=1.2;
 let a=heading(u,p),l=Math.min(d,dt*spec[u.kind].speed*pace*(u.disabledUntil>s.t?.52:1)*(u.suppressed>0?.38:1));
 if(!v||v.hp<=0){
  if(u.kind==='tank')traverseTank(u,a,0,dt);
  else{u.angle=a;u.pitch=0}
 }
 const descending=u.deck>0;
 if(travel(s,u,l*Math.sin(a),-l*Math.cos(a))<l*.1){
  u.repath=Math.min(.52,u.repath);u.blockedTime=(u.blockedTime||0)+dt;
  if(!u.task&&!o.target&&o.next?.length&&u.blockedTime>2.4)nextLeg(u)
 }else u.blockedTime=0;
 if(descending&&!u.deck){u.path=[];u.repath=0}
}
function sixPlan(s,k,force,level){
 const home=hq(s,k),nearest=(a,b)=>dist(home,a)-dist(home,b);
 const foes=s.men.filter(u=>u.side!==k&&u.hp>0).sort(nearest);
 const danger=foes.find(u=>dist(u,home)<39);
 const enemy=s.bases.filter(b=>b.kind==='hq'&&b.hp>0&&b.side!==k).sort(nearest)[0];
 const flags=s.major.filter(p=>p.owner!==k||p.contested).sort(nearest);
 const caches=s.points.filter(p=>p.sector===k&&(p.owner!==k||p.contested));
 const depot=s.points[3+k],attack=s.t>185-30*level&&enemy;
 for(const [i,u] of force.entries()){
  let target=danger&&(i<3||dist(u,home)<55)?danger:null;
  if(!target&&antiTank(u))target=foes.find(a=>a.kind==='tank'&&dist(u,a)<67);
  if(!target&&attack&&(u.kind==='tank'||antiTank(u)||i%4===0))target=enemy;
  if(target){
   if(u.order?.target!==target)order(s,u,target.x,target.z,target);
   continue
  }
  // The two resource scouts take the original sites first.
  const yard=s.points[9+k];
  let point=flags[0];
  if(i===0)point=depot.owner!==k||depot.contested?depot:caches.find(p=>p.code==='S')||point;
  if(i===2)point=yard.owner!==k?yard:caches.find(p=>p.code==='F')||point;
  if(!point||u.order&&dist(u,u.order)>6&&u.order.target?.hp!==0)continue;
  const goal=u.kind==='sniper'?{x:point.x*.73+home.x*.27,z:point.z*.73+home.z*.27}:point;
  if(dist(u,goal)>7)order(s,u,goal.x+s.random()*6-3,goal.z+s.random()*6-3)
 }
}
// Reassign small teams by objective, keeping their routes until the situation changes.
function fieldPlan(s,k,force,level){
 const home=hq(s,k),enemy=hq(s,1-k),team=army(s,k);
 const available=force.filter(u=>!u.pilot&&!u.task&&!u.humanOrder&&u!==s.controlled);
 if(!available.length||!s.major.length)return;
 const contacts=army(s,1-k).filter(v=>team.some(a=>dist(a,v)<Math.max(55,engagementRange(s,a))&&sight(s,a,v))||
  dist(home,v)<36&&sight(s,home,v));
 function post(u,p,guard=false){
  if(u.order?.objective===p&&u.order.holding===guard)return;
  const angle=2.4*u.id,r=guard?3.8:2.8;
  const leg=order(s,u,p.x+Math.cos(angle)*r,p.z+Math.sin(angle)*r);
  leg.objective=p;leg.holding=guard;
  if(guard)leg.mission='defend';
  else leg.capture=p
 }
 function assign(point,count,rank,action){
  const sorted=available.map(u=>({u,score:dist(u,point)+rank(u)})).sort((a,b)=>a.score-b.score);
  for(const {u} of sorted.slice(0,count)){
   available.splice(available.indexOf(u),1);action(u)
  }
 }
 const threats=contacts.filter(v=>dist(home,v)<42);
 if(threats.length){
  const armor=threats.some(v=>v.kind==='tank');
  assign(home,Math.max(3,threats.length+1),u=>armor&&['tank','rocket','hunter'].includes(u.kind)?-60:0,u=>{
   const target=threats.find(v=>armor&&antiTank(u)&&v.kind==='tank')||threats[0];
   if(dist(u,home)<28)post(u,home,true);
   else post(u,{x:target.x,z:target.z})
  })
 }
 // Keep the last defenders in place. Withdraw critically injured units only
 // when someone else can hold the line or the soldier is already near base.
 for(const u of [...available]){
  if(u.order?.mission!=='retreat'&&!(u.hp<u.max*.28&&
    (dist(u,home)<48||team.some(a=>a!==u&&a.hp>a.max*.55&&dist(a,u)<14))))continue;
  available.splice(available.indexOf(u),1);
  if(u.order?.mission==='retreat')continue;
  if(u.smoke<=0&&s.sides[k].smoke&&u.quiet<2)smoke(s,u,u.x,u.z);
  const leg=order(s,u,home.x,home.z+(k?10:-10),null,true);leg.mission='retreat'
 }
 if(!available.length)return;
 // Send one nearby scout to a local cache while the main groups advance.
 if(available.length>=8&&!s.major.some(p=>p.contested)){
  const cache=s.points.find(p=>p.aux&&(s.t<95||p.sector===k)&&p.owner!==k&&dist(home,p)<s.HQ&&
   available.some(u=>u.kind==='rifle'&&dist(u,p)<90));
  if(cache)assign(cache,1,u=>u.kind==='rifle'?0:100,u=>post(u,cache))
 }
 const zones=s.major.map(p=>{
  const hostile=contacts.filter(v=>dist(v,p)<36);
  const defending=p.owner===k;
  const support=team.filter(a=>dist(a,p)<35).length;
  const urgent=p.contested||defending&&hostile.length>0;
  return {p,defending,urgent,armor:hostile.some(a=>a.kind==='tank'),
   cost:(urgent?-80:defending?45:0)+hostile.length*9-support*5+
    Math.min(...available.map(a=>dist(a,p)-(a.order?.objective===p?25:0)))}
 }).sort((a,b)=>a.cost-b.cost);
 const lead=zones.filter(z=>z.defending&&!z.p.contested).length>=2;
 const role=z=>u=>(u.order?.objective===z.p?-30:0)+(z.armor&&['rocket','tank','hunter'].includes(u.kind)?-70:0);
 for(const z of zones.filter(z=>z.defending)){
  const n=z.urgent?3:lead?2:1;
  assign(z.p,Math.min(n,Math.max(0,available.length-(lead?0:2))),role(z),u=>post(u,z.p,true))
 }
 if(!available.length)return;
 // A supported assault can finish the battle. Never abandon a losing front
 // just because a timer expired.
 if(lead&&!zones.some(z=>z.urgent)&&s.t>[210,150,114][level]&&available.length>=3){
  for(const u of available)if(u.order?.target!==enemy)order(s,u,enemy.x,enemy.z,enemy);
  return
 }
 const goals=zones.filter(z=>z.urgent||!z.defending);
 if(!goals.length)goals.push(...zones);
 const split=available.length>=8&&goals.length>1;
 for(const z of goals.slice(0,split?2:1)){
  const count=split&&z===goals[0]?Math.min(available.length-4,Math.round(available.length*.56)):available.length;
  let line=0;
  assign(z.p,count,role(z),u=>{
   if(u.kind==='sniper'&&count>1){
    if(u.order?.screen!==z.p){
     const yaw=heading(z.p,home);
     const leg=order(s,u,z.p.x+Math.sin(yaw)*29,z.p.z-Math.cos(yaw)*29);
     leg.screen=z.p;leg.mission='defend'
    }
    return
   }
   post(u,z.p,z.defending);
   u.order.push=!z.defending&&(u.kind==='assault'||u.kind==='tank'||line++%2===0)
  })
 }
}
export function plan(s,k=1,force=army(s,k),level=s.level){
 if(s.ffa)return sixPlan(s,k,force,level);
 if(level>=0)return fieldPlan(s,k,force,level);
 let base=hq(s,k),other=hq(s,1-k),threat=army(s,1-k).filter(u=>dist(u,base)<34).sort((a,b)=>dist(a,base)-dist(b,base))[0];
 let allIn=s.t>(level===-2?520:390);
 let front=army(s,1-k);
 for(let i=0;i<force.length;i++){
  let u=force[i];
  if(threat&&(i<4||force.length<6)){if(u.order?.target!==threat)order(s,u,threat.x,threat.z,threat);continue}
  if(u.order&&dist(u,u.order)>6&&u.order.target?.hp!==0&&s.t<135)continue;
  if(allIn&&i%3!==2&&u.kind!=='assault'&&u.kind!=='sniper'){if(u.order?.target!==other)order(s,u,other.x,other.z,other);continue}
  let lane=u.x<-54?0:u.x>54?2:1;
  let p=s.major[lane];
  if(lane===1&&i>=5)p=s.major[i%3];
  let target=s.points.find(o=>o.aux&&o.z*(k?1:-1)<0&&o.owner!==k&&(o.x<0?0:2)===lane);
  if(s.large&&i%3===0){
   const cache=s.points.filter(o=>o.aux&&o.z*(k?1:-1)<0&&o.owner!==k&&dist(o,u)<115).sort((a,b)=>dist(a,u)-dist(b,u))[0];
   if(cache)p=cache
  }else if(!s.large&&target&&u.z*(k?1:-1)<-77&&i%3===0)p=target;
  if(p.owner===k&&!p.contested&&s.t>56){
   let alt=s.major.filter(a=>a.owner!==k||a.contested).sort((a,b)=>dist(a,u)-dist(b,u));
   if(alt.length&&i%3!==0)p=alt[0]
  }
  if(antiTank(u)){
   let armor=front.find(a=>a.kind==='tank'&&dist(a,u)<81);
   if(armor){order(s,u,armor.x,armor.z,armor);continue}
  }
  if(u.kind==='sniper'){
   const post={x:p.x+(k?-9:9),z:p.z+(k?-31:31)};
   if(dist(post,u)>6)order(s,u,post.x,post.z);
   continue
  }
  if(dist(p,u)>7.5)order(s,u,p.x+s.random()*8-4,p.z+s.random()*7-3)
 }
 if(ARTILLERY&&!reason(s,k,'barrage')){
  let goal=army(s,1-k).map(u=>({u,n:army(s,1-k).filter(o=>dist(o,u)<6).length})).sort((a,b)=>b.n-a.n)[0];
  if(goal&&goal.n>=3)artillery(s,k,goal.u.x,goal.u.z);else if(allIn)artillery(s,k,other.x,other.z)
 }
}
export function purchase(s,k=1,level=s.level,commander){
 const enlist=type=>train(s,k,type,commander);
 const rules=difficulty[level],count=kind=>bases(s,k,kind).length;
 const sites=[[13,-50],[-18,-51],[13,-60],[-14,-61],[-7,-39],[9,-39],[18,-42],[-19,-43],[0,-63],[3,-41],[-18,-60],[18,-60],[-19,-48]];
 function place(kind){
  if(s.ffa){
   for(const [r,x] of (kind==='bunker'?[[123,7],[123,-8]]:[]).concat([[144,15],[144,-15],[156,11],[156,-11],[131,17],[131,-17],[163,0]])){
    const p=spoke(k,r+s.radius-145,x);
    if(build(s,k,kind,p.x,p.z,commander))return true
   }
   return false
  }
  for(let [x,z] of (kind==='bunker'?sites.slice(4).concat(sites):sites))if(build(s,k,kind,x,(z-s.HQ+54)*(k?1:-1),commander))return true;
  return false
 }
 if(!count('barracks')&&place('barracks'))return;
 if(count('supply')<1&&place('supply'))return;
 if(level<0){
  let force=army(s,k),pending=bases(s,k).flatMap(b=>b.queue);
  if(s.tanks&&rules.armor&&!count('motor')&&place('motor'))return;
  if(force.length+pending.length>=rules.limit)return;
  if(s.tanks&&rules.armor&&![...force,...pending].some(a=>a.kind==='tank')&&enlist('tank'))return;
  let next=level===-1&&!force.some(a=>a.kind==='rocket')?'rocket':s.sides[k].trained%3===2?'assault':'rifle';
  enlist(next);return
 }
 let force=army(s,k);
 if(s.t>49&&!count('bunker')&&place('bunker'))return;
 if(count('supply')<2&&s.t>58&&place('supply'))return;
 // Rebuild a depleted infantry line before saving for the factory.
 if(s.tanks&&!count('motor')&&force.length>=6){
  if(place('motor')||reason(s,k,'motor'))return
 }
 if(s.t>73&&enlist('smoke'))return;
 if(ARTILLERY&&s.t>106&&enlist('research'))return;
 const enemyArmor=s.men.filter(o=>o.side!==k&&o.hp>0&&o.kind==='tank'&&(!s.ffa||dist(o,hq(s,k))<145)).length;
 if(enemyArmor>=2&&!count('cannon')&&!reason(s,k,'cannon')){
  const home=hq(s,k),front=heading(home,{x:0,z:0});
  for(const offset of [0,.78,-.78,1.45,-1.45]){
   const a=front+offset;
   if(build(s,k,'cannon',home.x+15*Math.sin(a),home.z-15*Math.cos(a),commander))return
  }
 }
 if(s.tanks&&force.some(a=>a.kind==='tank')&&enlist(enemyArmor>1?'ap':'skirts'))return;
 // Include units already paid for. Upgrades do not occupy a soldier slot.
 const reserved=force.concat(bases(s,k).flatMap(b=>b.queue.filter(q=>!spec[q.kind].tech).flatMap(q=>q.kind==='mg'?[q,{kind:'rifle'}]:[q])));
 if(reserved.length>=Math.min(s.limit,rules.limit))return;
 if(level>=1&&enemyArmor&&!reserved.some(u=>u.kind==='hunter')&&enlist('hunter'))return;
 const armor=reserved.filter(a=>a.kind==='tank').length;
 const canBuyArmor=s.tanks&&armor<rules.maxTanks&&count('motor');
 if(canBuyArmor&&enlist('tank'))return;
 if(canBuyArmor&&force.length>=6&&!armor)return;
 if(level>=1&&s.t>125&&!reserved.some(a=>a.kind==='plane')&&enlist('plane'))return;
 if(level>=1&&s.t>62&&reserved.length+2<=rules.limit&&!reserved.some(a=>a.kind==='mg')&&enlist('mg'))return;
 if(level>=1&&s.t>85&&!reserved.some(a=>a.kind==='sniper')&&enlist('sniper'))return;
 let choices=force.filter(u=>antiTank(u)).length<enemyArmor||s.random()<.31?['rocket','assault','rifle']:['assault','rifle','rocket'];
 if(!force.some(u=>antiTank(u)))choices.unshift('rocket');
 for(let kind of choices)if(enlist(kind))return
}
// Only uncontested victory sectors count. Points already lost stay lost.
export function majority(s){
 const counts=s.sides.map(()=>0);
 for(const p of s.major)if(!p.contested&&p.owner>=0&&!s.sides[p.owner].out)counts[p.owner]++;
 const side=counts.findIndex(n=>n>=2);
 return {side,rate:side<0?0:counts[side]===3?3:1}
}
export function victory(s,dt){
 if(s.over)return;
 const {side,rate}=majority(s);if(!rate)return;
 for(const [k,a] of s.sides.entries()){
  if(k===side||a.out)continue;
  a.tickets=Math.max(0,a.tickets-rate*dt);
  if(a.tickets>1e-7)continue;
  a.tickets=0;
  if(s.ffa)eliminate(s,k,true);
  else s.over={winner:side,why:'Opposing victory points depleted'}
 }
}
function economy(s,dt){
 for(let p of s.points){
  let k=-1,n=0;p.contested=false;
  for(const u of s.men)if(u.hp>0&&u.kind!=='hunter'&&u.kind!=='transport'&&u.kind!=='plane'&&(u.x-p.x)**2+(u.z-p.z)**2<CAP*CAP){
   if(k!==-1&&k!==u.side){p.contested=true;break}
   k=u.side;n++
  }
  if(!p.contested&&n){
   const step=dt*(.21+.047*Math.min(4,n-1));
   // A single army first erases the previous claimant's progress, then
   // builds its own. The two-team HUD uses signed capture progress.
   if(s.ffa){
    p.value=(p.claim===k?p.value:-p.value)+step;
    if(p.value>=0)p.claim=k;
    p.value=Math.min(1,Math.abs(p.value))
   }else p.value=clamp(p.value+(k?-1:1)*step,-1,1);
   if(p.owner!==-1&&p.owner!==k&&(s.ffa?p.claim===k:k?p.value<=0:p.value>=0)){
    const lost=p.owner;p.owner=-1;
    for(const [i] of s.sides.entries())if(!s.ffa||i===k||i===lost)message(s,i,p.name+' neutralized')
   }
   if(Math.abs(p.value)>=1&&p.owner!==k){
    p.owner=k;
    s.scores.capture(k,s.men.filter(u=>u.side===k&&u.hp>0&&u.kind!=='hunter'&&u.kind!=='transport'&&u.kind!=='plane'&&dist(u,p)<CAP));
    if(!k)s.captures++;
    if(s.teamCaptures)s.teamCaptures[k]++;
    let present=s.online?s.men.some(a=>a.side===k&&a.pilot&&a.hp>0&&dist(a,p)<CAP):!k&&s.controlled?.hp>0&&dist(s.controlled,p)<CAP;
    if(present)earn(s,p.aux?1:2,p.name+' captured',k);
    for(const [i] of s.sides.entries())if(!s.ffa||i===k||!p.aux)
     message(s,i,p.name+(i===k?' secured':s.ffa?' taken by '+posts[k]:' taken by enemy'))
   }
  }
 }
 for(const [k,side] of s.sides.entries()){
  if(side.out)continue;
  let rate=income(s,k);
  side.sup+=dt*rate.sup;side.fuel+=dt*rate.fuel;side.cool=Math.max(0,side.cool-dt);
 }
 victory(s,dt);
 for(let b of s.bases){
  if(b.hp<=0)continue;
  b.hit-=dt;
  if(b.progress<1){
   if(b.kind==='bunker'&&!hasBuilder(s,b.side,b))continue;
   const crew=fieldWork(b.kind)&&engineerNear(s,b.side,b);
   if(b.fieldWork&&!crew)continue;
   let q=Math.min(1-b.progress,dt*(crew?2:1)/spec[b.kind].time);b.progress+=q;b.hp=Math.min(b.max,b.hp+.78*q*b.max);
   if(b.progress>=1){refresh(s);s.scores.finish(b);message(s,b.side,spec[b.kind].name+' operational')}
   continue
  }
  if(b.kind==='hq'){
   b.repair=!s.major.some(p=>p.owner>=0&&p.owner!==b.side)&&b.hp<b.max;
   if(b.repair)b.hp=Math.min(b.max,b.hp+dt*16)
  }
  if(b.kind==='cannon')defendHQ(s,b,dt);
  if(b.kind==='bunker'){b.cd-=dt;if(b.cd<=0){let v=acquire(s,b);if(v)autoFire(s,b,v,dist(b,v));else b.cd=.27}}
  let q=b.queue[0];if(q){q.left-=dt;if(q.left<=0&&finish(s,b,q))b.queue.shift()}
 }
}
export function tick(s,dt,control){
 if(s.over)return;s.t+=dt;
 for(const pins of s.intel)for(let n=pins.length-1;n>=0;n--)if(pins[n].until<=s.t)pins.splice(n,1);
 if(s.rounds.length)flight(s,dt);
 leadershipTick(s,dt);economy(s,dt);
 for(let f of s.smokes)f.t-=dt;s.smokes=s.smokes.filter(f=>f.t>0);
 // The online room schedules only the commanders chosen in the lobby.
 if(!s.leads){
  s.aiOrders-=dt;s.aiBuy-=dt;
  if(s.aiOrders<=0){
   if(s.level<=1&&!s.advanceStarted){s.advanceStarted=true;message(s,0,'Enemy reserves are advancing')}
   for(let k=1;k<s.sides.length;k++)if(!s.sides[k].out)plan(s,k);
   s.aiOrders=s.rules.think
  }
  if(s.aiBuy<=0){
   for(let k=1;k<s.sides.length;k++)if(!s.sides[k].out)purchase(s,k);
   s.aiBuy=s.rules.buy
  }
 }
 if(!ARTILLERY)s.arty.length=0;
 for(let a of s.arty){a.left-=dt;if(a.left<=0)blast(s,a.x,a.z,a.side,154,6.4,null)}
 for(let g of s.shells){
  let flying=g.left>1.48-g.flight;g.left-=dt;
  if(flying&&g.left<=1.48-g.flight)s.events.push({type:'clink',x:g.x,z:g.z});
  if(g.left<=0)blast(s,g.x,g.z,g.u.side,g.kit==='fragKit'?182:165,g.kit==='fragKit'?7.3:g.kit==='atKit'?4.5:6,g.u,null,true,g)}
 s.shells=s.shells.filter(o=>o.left>0);s.arty=s.arty.filter(o=>o.left>0);
 for(let u of s.men){
  if(u.hp<=0)continue;
  if(u.vault>0)u.vault=Math.max(0,u.vault-dt);
  if(u.kind==='hunter')u.settle=Math.max(0,u.settle-dt);
  u.suppressed-=dt;u.smoke-=dt;u.cd-=dt;u.coax-=dt;u.hit=Math.max(0,u.hit-dt);u.grenade-=dt;u.quiet+=dt;u.moving=false;
  if(u.perch&&!u.pilot&&u!==s.controlled&&!dismount(s,u))continue;
  bodyTick(s,u,dt);
  if(u.reload>0&&!u.swing){
   let before=reloadPhase(u);
   u.reload=Math.max(0,u.reload-dt);if(!u.reload)u.ammo=spec[u.kind].clip;
   let next=!u.reload?1:reloadPhase(u);
   for(let stage of [.16,.56,.79])if(before<stage&&next>=stage)s.events.push({type:'reload',from:u,stage})
  }
  recover(s,u,dt);
  if(u.climb){climbStep(u,dt);continue}
  if(u.pilot||u===s.controlled){if(control)control(u,dt)}else updateBot(s,u,dt);
 }
 for(let i=0;i<s.men.length;i++)for(let j=i+1;j<s.men.length;j++){
  let a=s.men[i],b=s.men[j],r=a.r+b.r+.21;
  if(Math.abs(a.x-b.x)>=r||Math.abs(a.z-b.z)>=r)continue;
  let d=dist(a,b);
  if(d<r&&(!s.ridge&&!a.deck&&!b.deck||Math.abs(feet(s,a)-feet(s,b))<1.7)){
   let l=Math.min((r-d)*.5,dt*2.5),dx=d?(a.x-b.x)*l/d:l,dz=d?(a.z-b.z)*l/d:0;
   let ah=a.hull,bh=b.hull;
   if(!a.pilot&&a!==s.controlled)travel(s,a,dx,dz);
   if(!b.pilot&&b!==s.controlled)travel(s,b,-dx,-dz);
   a.hull=ah;b.hull=bh
  }
 }
 for(const u of s.men)if(u.perch&&u.hp>0)ride(s,u);
 for(const t of s.men)if(t.kind==='transport'&&t.hp<=0&&!s.sides[t.side].out)unload(s,t,true);
 s.men=s.men.filter(u=>u.hp>0&&!u.aboard);s.bases=s.bases.filter(b=>b.hp>0||!s.ffa&&b.kind==='hq')
}
