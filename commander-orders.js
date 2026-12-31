import {defendRoom} from './interiors.js';
import {vehicle} from './transport.js';
import {QUEUE_LIMIT,produces,spec,dist,MAX_STOPS,hq,atBase} from './sim.js';
import {sendTeam,selectable} from './maporders.js';

export function middle(list){
 const sum=list.reduce((p,u)=>({x:p.x+u.x,z:p.z+u.z}),{x:0,z:0});
 return {x:sum.x/list.length,z:sum.z/list.length}
}

// Groups are local to the player, keyed by match IDs so snapshots can replace objects.
export class ControlGroups {
 slots=Array.from({length:9},()=>new Set());
 preferred=-1;
 squadIndex(unit){
  if(this.preferred>=0&&this.preferred<8&&this.slots[this.preferred].has(unit.id))return this.preferred;
  return this.slots.findIndex((slot,i)=>i<8&&slot.has(unit.id))
 }
 assign(i,items,add=false){
  this.preferred=i;
  const slot=this.slots[i];
  if(!add)slot.clear();
  for(const u of items)if(!u.side&&u.hp>0&&!u.pilot)slot.add(u.id)
 }
 resolve(s){
  const alive=new Map([...s.men,...s.bases].filter(u=>!u.side&&u.hp>0).map(u=>[u.id,u]));
  return this.slots.map(slot=>{
   const members=[];
   for(const id of slot){
    const u=alive.get(id);
    if(!u)slot.delete(id);
    else if(!u.pilot&&u!==s.controlled)members.push(u)
   }
   return members
  })
 }
}

export function producer(sites,kind){
 return sites.filter(b=>produces(b,kind)&&b.progress>=1&&b.hp>0&&b.queue.length<QUEUE_LIMIT)
  .sort((a,b)=>a.queue.length-b.queue.length)[0]
}

// An explicit choice stays pinned even while full or under construction.
export function trainingSite(sites,kind,rallied){
 if(!spec[kind].from)return;
 const selected=sites.filter(b=>produces(b,kind));
 return producer(selected,kind)||selected[0]||
  (!spec[kind].tech&&rallied?.rallyPoint&&rallied.hp>0&&produces(rallied,kind)?rallied:undefined)
}

function nearest(origin,list){
 return list.reduce((best,u)=>!best||dist(origin,u)<dist(origin,best)?u:best,null)
}
const armorHunter=u=>u.kind==='hunter'||u.kind==='rocket'||u.kit==='atKit';
export const roleOrders=[
 {id:'hunt',name:'By role',key:1,hint:'Anti-tank troops hunt armor. Other troops hunt infantry.'},
 {id:'armor',name:'Hunt tanks',key:2,hint:'Hunt the nearest tank. Infantry close to grenade range.'},
 {id:'infantry',name:'Infantry',key:3,hint:'Hunt the nearest enemy soldier.'},
 {id:'capture',name:'Capture',key:4,hint:'Take the nearest neutral or enemy objective.'},
 {id:'defend',name:'Defend',key:5,hint:'Move to the nearest sandbags, wall corner or building. Crouch and defend the position.'},
 {id:'escort',name:'Escort',key:6,hint:'Protect the friendly unit in your sights, or follow you.'},
 {id:'retreat',name:'Retreat',key:7,hint:'Return to headquarters and stay to heal.'},
 {id:'focus',name:'Focus fire',key:8,hint:'Concentrate fire on the enemy in your sights.'}
];
export function missionStatus(s,team){
 const counts=new Map();
 for(const u of team){
  let name=u.order?.mission;
  if(u.hp<u.max&&atBase(s,u))name='Healing at HQ';
  else if(name==='armor'||name==='infantry'){
   const prey=name==='armor'?'tank':'infantry';
   name=u.aim?.hp>0?'Engaging '+spec[u.aim.kind].name+' · Priority '+prey:'Seeking '+(prey==='tank'?'tanks':prey)
  }else name={retreat:'Returning to HQ',escort:'Escorting',defend:'Defending'}[name];
  if(name)counts.set(name,(counts.get(name)||0)+1)
 }
 return [...counts].map(([name,n])=>n+' '+name).join(' · ')
}
function canHit(u,t){
 return !t.building||u.kind!=='sniper'
}

// Use the same validated order path as right-click, including online and queued orders.
export function issueCommand(s,selected,action,append=false,focus=null){
 const group=selectable(s).filter(u=>selected.includes(u));
 const troops=['halt','retreat','escort'].includes(action)?group:group.filter(u=>u.kind!=='transport');
 if(group.length&&!troops.length)return {message:'Unload infantry to fight or capture'};
 if(!troops.length)return {message:'Select unoccupied troops first'};
 if(action==='halt'){
  sendTeam(s,troops,null,{halt:true});
  return {message:'Halted · '+troops.length,marks:[]}
 }
 if(action==='defend'&&!focus){
  const count=sendTeam(s,troops,null,{mission:'defend',append});
  if(count<1)return {message:count<0?'Route full · 12 orders':'No eligible troops'};
  const marks=troops.map(u=>{
   const p=append?(u.order?.next?.at(-1)||u.order||u):u;
   return {x:p.x,z:p.z,t:1.35,attack:false}
  });
  return {marks,message:(append?'Defend queued':'Defending here')+' · '+count+' assigned'}
 }
 if(['defend','retreat','escort'].includes(action)){
  const p=action==='retreat'?hq(s,0):focus;
  if(!p)return {message:'No destination available'};
  const count=sendTeam(s,troops,p,{mission:action,escort:action==='escort'?p:null,append});
  if(count<1)return {message:count<0?'Route full · 12 orders':'No eligible troops'};
  const defend=action==='defend'&&defendRoom(s,p,0)&&troops.some(u=>!vehicle(u))?'Infantry will enter and cover the windows':troops.every(u=>u.kind==='tank')?'Defend the position from cover':
   'Move to the nearest sandbags, wall corner or building. Crouch and defend.';
  const label=action==='defend'?(append?'Queued · ':'')+'Move and defend · '+defend:action==='retreat'?'Retreating to HQ to heal':
   p===s.controlled?'Escorting you':'Escorting '+spec[p.kind].name;
  return {marks:[{x:p.x,z:p.z,t:1.35,attack:false}],message:label+' · '+count+' assigned'}
 }
 if(action==='focus'&&!focus)return {message:'Aim at a visible enemy for focus fire'};
 const origin=u=>append?(u.order?.next?.at(-1)||u.order||u):u;
 const groups=new Map(),hunts=new Set();
 function add(unit,target,mission){
  // Waiting hunters of the same class share a single network command.
  const key=target||mission;
  if(!groups.has(key))groups.set(key,{target,mission,team:[]});
  groups.get(key).team.push(unit)
 }
 if(action==='capture'){
  // Shift+C chains distinct objectives from the end of the current route.
  // Snapshots omit capture references, so compare positions as well.
  const planned=append?troops.flatMap(u=>u.order?[u.order,...(u.order.next||[])]:[]):[];
  const open=s.points.filter(p=>p.owner!==0);
  const flag=nearest(middle(troops.map(origin)),open.filter(p=>!planned.some(o=>!o.move&&!o.target&&dist(o,p)<6)));
  if(!flag)return {message:open.length?'All remaining objectives queued':'All objectives secured'};
  groups.set(flag,{target:flag,team:troops})
 }else{
  const enemies=s.men.filter(u=>u.side!==0&&u.hp>0);
  for(const u of troops){
   const armor=action==='armor'||action==='hunt'&&armorHunter(u);
   if(action==='focus'){
    if(focus.side&&focus.hp>0&&canHit(u,focus))add(u,focus,null);
    continue
   }
   const mission=armor?'armor':'infantry';
   hunts.add(mission);
   add(u,nearest(origin(u),enemies.filter(t=>(t.kind==='tank')===armor)),mission)
  }
 }
 if(!groups.size)return {message:action==='focus'?'Selection cannot engage this target':'No matching enemy · Orders unchanged'};
 const assigned=[...groups.values()].flatMap(g=>g.team);
 if(append&&assigned.some(u=>u.order?.next?.length>=MAX_STOPS-1))return {message:'Route full · 12 orders'};
 const marks=[];
 for(const {target,team,mission} of groups.values()){
  sendTeam(s,team,target||middle(team),{target:action==='capture'?null:target,append,mission});
  if(target)marks.push({x:target.x,z:target.z,t:1.35,attack:true})
 }
 const first=groups.values().next().value.target;
 const label=action==='capture'?'Capture '+first.name:hunts.size?'Looking for nearest '+(hunts.size===2?'tank and infantry':hunts.has('armor')?'tank':'infantry'):'Engage '+spec[first.kind].name;
 const skipped=troops.length-assigned.length;
 return {marks,message:(append?'Queued · ':'')+label+' · '+assigned.length+' assigned'+(skipped?' · '+skipped+' unchanged':'')}
}
