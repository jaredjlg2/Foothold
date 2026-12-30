import {spec,dist,MAX_STOPS} from './sim.js';
import {sendTeam,selectable} from './maporders.js';

export function middle(list){
 const sum=list.reduce((p,u)=>({x:p.x+u.x,z:p.z+u.z}),{x:0,z:0});
 return {x:sum.x/list.length,z:sum.z/list.length}
}

// Groups are local to the player, keyed by match IDs so snapshots can replace objects.
export class ControlGroups {
 slots=Array.from({length:9},()=>new Set());
 assign(i,items,add=false){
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
 return sites.filter(b=>b.kind===spec[kind].from&&b.progress>=1&&b.hp>0&&b.queue.length<4)
  .sort((a,b)=>a.queue.length-b.queue.length)[0]
}

function nearest(origin,list){
 return list.reduce((best,u)=>!best||dist(origin,u)<dist(origin,best)?u:best,null)
}
const armorHunter=u=>u.kind==='rocket'||u.kit==='atKit';
function canHit(u,t){
 if(t.kind==='tank')return armorHunter(u)||u.kind==='tank';
 return !t.building||u.kind!=='sniper'
}

// Use the same validated order path as right-click, including online and queued orders.
export function issueCommand(s,selected,action,append=false,focus=null){
 const troops=selectable(s).filter(u=>selected.includes(u));
 if(!troops.length)return {message:'Select unoccupied troops first'};
 if(action==='halt'){
  sendTeam(s,troops,null,{halt:true});
  return {message:'Halted · '+troops.length,marks:[]}
 }
 const origin=u=>append?(u.order?.next?.at(-1)||u.order||u):u;
 const groups=new Map();
 if(action==='capture'){
  // Shift+C chains distinct objectives from the end of the current route.
  // Snapshots omit capture references, so compare positions as well.
  const planned=append?troops.flatMap(u=>u.order?[u.order,...(u.order.next||[])]:[]):[];
  const open=s.points.filter(p=>p.owner!==0);
  const flag=nearest(middle(troops.map(origin)),open.filter(p=>!planned.some(o=>!o.move&&!o.target&&dist(o,p)<6)));
  if(!flag)return {message:open.length?'All remaining objectives queued':'All objectives secured'};
  groups.set(flag,troops)
 }else{
  const enemies=s.men.filter(u=>u.side!==0&&u.hp>0);
  for(const u of troops){
   const armor=action==='armor'||action==='hunt'&&armorHunter(u);
   const target=action==='focus'?focus:nearest(origin(u),enemies.filter(t=>(t.kind==='tank')===armor));
   if(!target||!target.side||target.hp<=0||!canHit(u,target))continue;
   if(!groups.has(target))groups.set(target,[]);
   groups.get(target).push(u)
  }
 }
 if(!groups.size)return {message:action==='armor'&&!troops.some(u=>canHit(u,{kind:'tank'}))?'Select tanks or anti-tank troops':action==='focus'?'Selection cannot engage this target':'No matching enemy · Orders unchanged'};
 const assigned=[...groups.values()].flat();
 if(append&&assigned.some(u=>u.order?.next?.length>=MAX_STOPS-1))return {message:'Route full · 12 orders'};
 const marks=[];
 for(const [target,team] of groups){
  sendTeam(s,team,target,{target:action==='capture'?null:target,append});
  marks.push({x:target.x,z:target.z,t:1.35,attack:true})
 }
 const first=groups.keys().next().value;
 const label=action==='capture'?'Capture '+first.name:groups.size>1?'Hunt · '+groups.size+' targets':'Engage '+spec[first.kind].name;
 const skipped=troops.length-assigned.length;
 return {marks,message:(append?'Queued · ':'')+label+' · '+assigned.length+' assigned'+(skipped?' · '+skipped+' unchanged':'')}
}
