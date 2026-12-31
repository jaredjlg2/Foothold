// Compact wire format. Object references are always local to a simulation or renderer.
import {relativeSide} from './six.js';
import {breach} from './ridge-physics.js';
import {refresh} from './sim.js';
const fields='id kind side x z hp max r angle pitch hull height lift landing vault jump walk moving posture crouch swing swingTime knife meleeWait ammo reload reloadTime emptyReload grenade smoke suppressed fireAge heat hit kills led inspired pinnedBy pilot cd bot'.split(' ');
const fixed=x=>typeof x==='number'?Math.round(x*1000)/1000:x;
const point=p=>p&&({x:fixed(p.x),z:fixed(p.z),target:p.target?{kind:p.target.kind,x:fixed(p.target.x),z:fixed(p.target.z)}:null});
const encodeLeg=o=>[fixed(o.x),fixed(o.z),o.target?.id||0,o.move,o.byMap,o.focusId,o.next?.map(encodeLeg),o.mission,o.escort?.id];
const decodeLeg=(o,byId)=>({x:o[0],z:o[1],target:byId.get(o[2]),move:o[3],byMap:o[4],focusId:o[5],mission:o[7],escort:byId.get(o[8])});
const agent=a=>a&&({id:a.id,x:a.x,z:a.z,kind:a.kind,angle:a.angle,pitch:a.kind==='cannon'?a.pitch:undefined,height:a.height,lift:a.lift,deck:a.deck,side:a.side,building:a.building,w:a.w,d:a.d});
function effect(e,side,relative){
 let {from,u,to,...data}=e;
 if(from)data.from=agent(from);
 if(u)data.u=agent(u);
 if(to)data.to=e.type==='strike'?agent(to):{x:to.x,y:to.y,z:to.z,target:to.target?{side:to.target.side,kind:to.target.kind}:null};
 if(side){
  for(let a of [data,data.from,data.u,data.to,data.to?.target])if(a?.side!=null)a.side=relative(a.side)
 }
 return data
}
// Keep world coordinates fixed. The HUD always sees its own army as side 0.
// A spent cooldown and a finished bolt animation have no further visual
// changes. Stop generating delta updates for these idle timers.
const cooldowns=['grenade','smoke','suppressed','cd'].map(k=>fields.indexOf(k));
const age=fields.indexOf('fireAge');
function publicRow(a){
 const row=fields.map(key=>fixed(a[key]));
 for(const i of cooldowns)if(row[i]<0)row[i]=0;
 row[age]=Math.min(2,row[age]);return row
}
export const publicRows=s=>s.men.map(publicRow);
export function snapshot(s,players,side=0,events=s.events.splice(0),shared=null){
 let {last,...lead}=s.leads?.[side]||s.lead;
 const relative=k=>relativeSide(k,side,s.sides.length);
 const sides=s.sides.map((_,i)=>{
  if(!i)return s.sides[side];
  const enemy=s.sides[(side+i)%s.sides.length];
  return {tickets:Math.ceil(enemy.tickets),skirts:enemy.skirts,out:enemy.out,empty:enemy.empty}
 });
 const radios=s.men.filter(a=>a.side===side&&a.radioAt>s.t).map(a=>[a.id,fixed(a.radioAt)]);
 let over=s.over&&{...s.over,winner:relative(s.over.winner)};
 return {
  type:'frame',map:s.map,intel:s.intel[side].length?s.intel[side]:undefined,radios:radios.length?radios:undefined,breaches:s.ridge?s.breaches:undefined,
  loads:s.men.filter(a=>a.kind==='transport'&&a.side===side).map(a=>[a.id,a.cargo?.length||0]),
  levels:s.men.filter(a=>a.deck>0||a.climb).map(a=>[a.id,fixed(a.deck||0),+!!a.climb,a.perch?.o.kind==='tree'?2:+!!a.perch]),countdown:Math.ceil(s.countdown||0),t:fixed(s.t),level:s.level,side,over,lead,captures:s.teamCaptures?.[side]??s.captures,aiOrders:s.aiOrders,advanceStarted:!!s.advanceStarted,
  players:[...players].map(p=>{
   let l=side===p.side?p.last:null;
   return {id:p.id,side:p.side,unit:p.unit?.id||0,rev:p.rev,ack:side===p.side?p.ack||0:0,order:l&&l.leader===p.unit?{id:l.id,at:l.at,serial:l.serial,mark:point(l.mark)}:null}
  }),
  men:s.men.map((a,i)=>{
   let row=shared?shared[i].slice():publicRow(a);
   row[2]=relative(a.side);
   let ally=a.side===side,o=ally&&a.order,b=ally&&a.task;
   row.push(ally&&a.aim?.id||0,o?encodeLeg(o):null,
    b?[b.id,b.role,b.serial,b.leader.id,point(b.mark)]:null,a.kit||null,a.disabledUntil>s.t?fixed(a.disabledUntil):0);
   return row
  }),
  bases:s.bases.map(({aim,cd,rallyPoint,...b})=>({...b,rallyPoint:b.side===side?rallyPoint??null:undefined,hit:fixed(Math.max(0,b.hit)),side:relative(b.side),queue:b.side===side?b.queue:[],hp:fixed(b.hp),progress:fixed(b.progress)})),
  sides,points:s.points.map(p=>s.ffa?[relative(p.owner),fixed(p.claim===side?p.value:-p.value),!!p.contested,relative(p.claim??-1)]:[relative(p.owner),fixed(side?-p.value:p.value),!!p.contested]),
  shells:s.shells.map(({u,...rest})=>({...rest,side:relative(u.side)})),smokes:s.smokes,events:events.filter(e=>e.team==null||e.team===side).map(e=>effect(e,side,relative))
 }
}
// Retain object identity for Three.js models, map selections, weapons and orders.
export function receive(s,data,id){
 let old=new Map([...s.men,...s.bases].map(u=>[u.id,u])),byId=new Map();
 let me=data.players.find(p=>p.id===id);
 if(!me)throw Error('Missing player record');
 let buildingsChanged=s.bases.length!==data.bases.length;
 s.bases=data.bases.map(b=>{
  if(!old.has(b.id)||b.progress===1&&old.get(b.id).progress<1)buildingsChanged=true;
  let a=Object.assign(old.get(b.id)||{},b);byId.set(a.id,a);return a
 });
 s.men=data.men.map(row=>{
  let u=old.get(row[0])||{path:[]},x=u.x,z=u.z,angle=u.angle,pitch=u.pitch,lift=u.lift;
  fields.forEach((key,i)=>u[key]=row[i]);
  // Estimate visual jump speed without changing the versioned unit row.
  u.vy=u.lift>0&&lift!=null&&data.t>s.t?(u.lift-lift)/(data.t-s.t):0;
  let self=u.id===me.unit&&u===s.controlled;
  if(self){u.angle=angle;u.pitch=pitch}
  u.goalX=u.x;u.goalZ=u.z;
  u.netSnap=!(Math.hypot(x-u.x,z-u.z)<(self?3:5))||!!u.vault;
  if(!u.netSnap){u.x=x;u.z=z}
  byId.set(u.id,u);return u
 });
 for(let o of old.values())if(!byId.has(o.id))o.hp=0;
 s.men.forEach((u,i)=>{
  const [target,o,b,kit,disabled]=data.men[i].slice(fields.length);
  u.kit=kit;u.disabledUntil=disabled||0;
  u.aim=byId.get(target);
  u.order=o&&decodeLeg(o,byId);
  if(o?.[6])u.order.next=o[6].map(q=>decodeLeg(q,byId));
  u.task=b&&{id:b[0],role:b[1],serial:b[2],leader:byId.get(b[3]),mark:b[4]}
 });
 s.points.forEach((p,i)=>{[p.owner,p.value,p.contested,p.claim]=data.points[i]});
 for(let k of ['t','over','lead','captures','aiOrders','advanceStarted','sides','shells','smokes'])s[k]=data[k];
 for(const a of s.men){a.deck=0;a.onRoof=false;if(a.climb)a.netSnap=true;a.climb=false}
 for(const [id,n] of data.loads||[]){const truck=byId.get(id);if(truck)truck.passengers=n}
 for(const [id,h,climbing,roof] of data.levels||[]){
  const a=byId.get(id);if(a){a.deck=h;a.onRoof=roof;a.climb=!!climbing;if(climbing)a.netSnap=true}
 }
 if(s.ridge){
  if(breach(s,data.breaches?.slice(s.breaches.length)))buildingsChanged=true
 }
 if(buildingsChanged)refresh(s);
 s.intel=[data.intel||[],[]];
 for(const [uid,at] of data.radios||[]){const scout=byId.get(uid);if(scout)scout.radioAt=at}
 s.post=data.side;s.homeSign=data.side?-1:1;s.countdown=data.countdown;
 const unit=byId.get(me.unit)||null;
 if(unit&&me.order)s.lead.last={...me.order,leader:unit,team:s.men.filter(a=>a.task?.serial===me.order.serial)};
 for(let e of data.events){
  if(e.audience&&e.audience!==id)continue;
  for(let k of ['from','u','to'])if(e[k]?.id)e[k]=byId.get(e[k].id)||old.get(e[k].id)||e[k];
  if(e.from)e.own=e.from===unit;
  s.events.push(e)
 }
 return {unit,rev:me.rev,ack:me.ack}
}
