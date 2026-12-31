import {boardTeam,unload,embark,canEmbark} from './transport.js';
import {isFFA} from './frontiers.js';
import {inRange} from './transfer.js';
import {Scorebook} from './score.js';
import {difficulty} from './difficulty.js';
import {takeControl,equip,eliminate,spot,create,plan,purchase,message,tick,army,dist,clamp,heading,ground,eye,spec,units,support,garrison,setRallyPoint,buildings,build,canPlace,train,smoke,posture,melee,jump,reload,grenade,reason} from './sim.js';
import {interruptReload,drive,readyHands,forwardStart,releaseUnit} from './combat.js';
import {newLeader,handoff,issue,orders,rally,markAt} from './squad.js';
import {sendTeam} from './maporders.js';
import {publicRows,snapshot} from './netstate.js';

const validPoint=(s,m)=>Number.isFinite(m.x)&&Number.isFinite(m.z)&&Math.abs(m.x)<=s.X&&Math.abs(m.z)<=s.Z;
const controls=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyG'];
const validLook=m=>Number.isFinite(m.angle)&&Math.abs(m.angle)<100000&&Number.isFinite(m.pitch)&&Math.abs(m.pitch)<2;
const available=(s,side)=>army(s,side).filter(a=>!a.pilot);

export class Match{
 constructor(level,front,players,bots,map='saire',town=false,tanks=true){
  const roster=[...players];
  this.humanTeams=[...new Set(roster.map(p=>p.side??0))];
  this.versus=isFFA(map)||this.humanTeams.length===2;
  if(isFFA(map))front=false;
  if(this.versus&&level<0)level=1;
  let ally=this.humanTeams[0]??0;
  const occupied=isFFA(map)?new Set([...this.humanTeams,...(bots??[]).map(b=>b.side)]):null;
  const s=this.s=create(level,79,ally,this.versus,map,occupied,tanks);
  s.scores=new Scorebook();
  s.online=true;s.leads=s.sides.map((_,i)=>i?newLeader():s.lead);s.teamCaptures=s.sides.map(()=>0);this.front=front;
  this.players=new Map();
  // Without strategic commanders, idle units only defend themselves.
  this.bots=(bots??(this.versus?[]:[{id:9,side:1-ally}])).map(({id,side,name},i)=>{
   s.scores.join(id,side,name,true);
   let skill=side===ally&&level<0?0:level;
   return {id,side,skill,orders:s.ffa?4+i*.37:this.versus?4:difficulty[skill].advance,buy:2.5+i*.25}
  });
  if(front&&(s.ridge||s.large))forwardStart(s,town);
  else if(front&&this.versus){
   // Equal distances from B, with both squads facing the opposing line.
   for(let k of [0,1]){
    let team=army(s,k);
    [[-4,10.5],[-.3,11.5],[-8.5,10.5],[4,10.5],[3,76]].forEach(([x,d],i)=>{
     team[i].x=x;team[i].z=5+(k?-d:d);team[i].cd=1.4;
     if(i<4){
      const y=ground(x,team[i].z)+eye(team[i]);
      team[i].pitch=Math.atan2(ground(x,5+(k?d:-d))+1.18-y,2*d)
     }
    })
   }
  }else if(front){
   if(!ally)forwardStart(s);
   else{
    // North can also play the human side of an assisted skirmish.
    for(let k of [0,1]){
     let slots=k?[[-4,-14],[-5.6,-10],[.1,-11],[-9.4,-11],[5,-76]]:[[-4,4],[5,12],[.5,15],[-8,14],[3,86]];
     army(s,k).slice(0,!k&&level<=0?(s.rules.center??4):5).forEach((u,i)=>{
      [u.x,u.z]=slots[i];u.cd=k?.12:(level<0?3.4:1.18)+i*.48
     })
    }
   }
   let team=army(s,ally),foe=army(s,1-ally)[0];
   if(!ally){team[1].x=-5.6;team[3].z=20.8}
   for(let a of team.slice(0,4)){
    a.angle=heading(a,foe);
    a.pitch=Math.atan2(ground(foe.x,foe.z)+1.27-ground(a.x,a.z)-eye(a),dist(a,foe))
   }
  }
  for(let p of roster)this.add(p.id,p.side,p.name);
  this.assign()
 }
 add(id,side=0,name){
  this.s.scores.join(id,side,name);
  let p={id,side,rev:0,hands:{},keys:new Set(),unit:null,last:null};
  this.players.set(id,p);
  if(this.front)this.claim(p,available(this.s,side)[0]||null);
  return p
 }
 remove(id){
  let p=this.players.get(id);
  if(p)this.claim(p,null);
  if(p&&this.s.ffa){
   eliminate(this.s,p.side);
   this.humanTeams=this.humanTeams.filter(k=>k!==p.side)
  }
  this.s.scores.leave(id);this.players.delete(id)
 }
 claim(p,u){
  if(p.unit){
   handoff(this.s,p.unit,u);releaseUnit(p.unit);p.unit.pilot=0
  }
  p.last=null;p.ack=0;p.unit=u;p.keys.clear();p.hands={};readyHands(p.hands);
  if(u){
   // Skip the initial AI deployment delay, never a firearm cooldown.
   if(u.fireAge>=this.s.t+.9&&u.ammo===spec[u.kind].clip)u.cd=Math.min(u.cd,.1);
   this.s.scores.assign(u,p.id,p.side);
   takeControl(u);u.bot=0;u.humanOrder=true;u.pilot=p.id;u.pitch=clamp(u.pitch,-.18,.18)}
 }
 action(id,m){
  const s=this.s,p=this.players.get(id);
  if(!p||s.over||!m||s.sides[p.side].out)return;
  let u=p.unit,h=p.hands,k=p.side;
  if(m.op==='take'&&Number.isSafeInteger(m.rev)&&m.rev===p.rev+1){
   p.rev=m.rev;
   if(m.unit===0){this.claim(p,null);return}
   let next=available(s,k).find(a=>a.id===m.unit);
   if(!next)return 'Unit already occupied or lost';
   if(u&&!inRange(u,next))return 'Unit out of switching range';
   if(m.board===true){
    if(!u||!canEmbark(s,u,next))return 'Move closer to an available truck';
    this.claim(p,next);embark(s,u,next);s.men=s.men.filter(a=>a!==u);return
   }
   this.claim(p,next);return
  }
  if(m.op==='board'||m.op==='unload'){
   const truck=s.men.find(a=>a.id===m.truck&&a.kind==='transport'&&a.hp>0&&a.side===k);
   if(!truck)return 'Choose a friendly truck';
   if(m.op==='unload'){
    if(truck.pilot&&truck!==u)return 'Driver controls unloading';
    return unload(s,truck)
   }
   if(Array.isArray(m.ids)&&m.ids.length<=s.limit)return boardTeam(s,k,truck,available(s,k).filter(a=>m.ids.includes(a.id)),p.id);
   return
  }
  if(m.op==='garrison'&&Array.isArray(m.ids)&&m.ids.length<=s.limit&&validPoint(s,m)){
   return garrison(s,k,available(s,k).filter(a=>m.ids.includes(a.id)),m,p.id)
  }
  const here=m.mission==='defend'&&m.here===true;
  if(m.op==='order'&&Array.isArray(m.ids)&&m.ids.length<=s.limit&&(validPoint(s,m)||m.halt===true||here)){
   const selected=available(s,k).filter(a=>m.ids.includes(a.id));
   const target=[...s.men,...s.bases].find(a=>a.id===m.target&&a.side!==k&&a.hp>0);
   const mission=['armor','infantry','retreat','escort','defend'].includes(m.mission)?m.mission:null;
   const escort=mission==='escort'?s.men.find(a=>a.side===k&&a.id===m.escort):null;
   const count=sendTeam(s,selected,here?null:m,{side:k,target,mission,escort,fast:m.fast===true,append:m.append===true,halt:m.halt===true,contact:Number.isInteger(m.contact)?{id:m.contact}:null});
   if(count<0)return 'Route full · 12 orders';
   if(!count)return 'Select unoccupied troops first';
   for(const soldier of selected)s.scores.assign(soldier,p.id,k);
   return
  }
  if(m.op==='equip'&&Array.isArray(m.ids)&&m.ids.length<=s.limit&&typeof m.kind==='string'){
   return equip(s,k,available(s,k).filter(a=>m.ids.includes(a.id)),m.kind)
  }
  if(m.op==='setRallyPoint'&&validPoint(s,m)&&Array.isArray(m.ids)&&m.ids.length<=s.bases.length){
   return setRallyPoint(s,k,m.ids,m.x,m.z)
  }
  if(m.op==='train'&&[...units,...support].includes(m.kind)){
   return train(s,k,m.kind,p.id,m.site)?spec[m.kind].name+' queued':reason(s,k,m.kind,m.site)||'Cannot queue that unit'
  }
  if(m.op==='build'&&buildings.includes(m.kind)&&validPoint(s,m)){
   return build(s,k,m.kind,m.x,m.z,p.id,m.facing)?spec[m.kind].name+' under construction':canPlace(s,k,m.kind,m.x,m.z,m.facing)
  }
  if(m.op==='smoke'&&validPoint(s,m)){
   let a=army(s,k).find(a=>a.id===m.soldier&&(!a.pilot||a===u));
   if(a&&smoke(s,a,m.x,m.z)){if(a===u)h.throwTime=.48;return 'Smoke screen deployed'}
   return 'Smoke unavailable'
  }
  if(!u||m.unit!==u.id||u.hp<=0)return;
  if(m.op==='input'&&validLook(m)){
   if(u.kind==='tank'){h.tankYaw=m.angle;h.tankPitch=clamp(m.pitch,-.36,.47)}
   else{u.angle=m.angle;u.pitch=clamp(m.pitch,-1.32,1.33)}
   if(u.kind==='plane')u.pitch=clamp(u.pitch,-.96,.24);
   p.keys=new Set(controls.filter((k,i)=>(m.keys&1<<i)!==0));
   p.lastInput=s.t;
   // Echo a sequence number only. Client coordinates and clocks are never used.
   if(Number.isSafeInteger(m.seq)&&m.seq>0)p.ack=m.seq;
   h.aim=!!m.aim;h.held=!!m.held;h.frag=!!m.frag;
   if(m.trigger===true){interruptReload(u);h.trigger=.17;h.run=false}
   if(m.clear===true)h.trigger=0;
   return
  }
  if(m.op==='spot'&&validLook(m))return spot(s,u,m.angle,m.pitch,h.ads>.9&&h.aim);
  if(m.op==='pose'&&posture(u,m.pose))s.events.push({type:'gear',from:u});
  if(m.op==='knife'&&h.throwTime<=.1&&melee(s,u)){h.frag=h.run=h.held=false;h.trigger=0}
  if(m.op==='jump'&&h.throwTime<=.1)jump(s,u);
  if(m.op==='reload'&&h.throwTime<=.1)reload(u);
  if(m.op==='frag'&&validLook(m)){
   h.frag=false;
   if(grenade(s,u,m.angle,m.pitch)){h.throwTime=.5;s.events.push({type:'gear',from:u})}
  }
  if(m.op==='rally'||m.op==='squad'&&orders.some(a=>a.id===m.order)&&validLook(m)){
   s.controlled=u;s.leads[k].last=p.last;
   try{
    if(m.op==='rally')return rally(s);
    const ids=Array.isArray(m.ids)&&m.ids.length<=s.limit?new Set(m.ids):undefined;
    let response=issue(s,m.order,markAt(s,m.angle,m.pitch),ids);
    if(response.ok){
     p.last=response.cmd;
     for(let a of response.cmd.team){a.bot=0;s.scores.assign(a,p.id,k)}
    }
    return response.text
   }finally{s.controlled=null;s.leads[k].last=null}
  }
 }
 // Give each AI its own detachment. Explicit map and squad orders take priority.
 assign(){
  const s=this.s;
  for(let k of s.sides.keys()){
   let bots=this.bots.filter(b=>b.side===k);if(!bots.length)continue;
   let people=[...this.players.values()].filter(p=>p.side===k).length;
   let free=available(s,k).filter(a=>!a.task&&!a.humanOrder);
   let quota=Math.min(free.length,Math.round(army(s,k).length*bots.length/(people+bots.length)));
   let pool=free.filter(a=>!a.bot).sort((a,b)=>Math.abs(b.x)-Math.abs(a.x)||a.id-b.id);
   let owned=free.filter(a=>a.bot);
   for(let a of owned.slice(quota))a.bot=0;
   for(let i=owned.length;i<quota&&pool.length;i++){
    let b=bots.reduce((a,b)=>free.filter(u=>u.bot===b.id).length<free.filter(u=>u.bot===a.id).length?b:a);
    pool.shift().bot=b.id
   }
  }
 }
 direct(dt){
  const s=this.s;
  if(!s.versus&&s.level<=1&&!s.advanceStarted){
   s.aiOrders-=dt;
   if(s.aiOrders<=0){s.advanceStarted=true;message(s,s.assistSide,'Enemy reserves are advancing')}
  }
  for(let bot of this.bots){
   let {side:k,skill}=bot,rules=difficulty[skill];
   if(s.sides[k].out)continue;
   bot.buy-=dt;bot.orders-=dt;
   if(bot.orders<=0){
    this.assign();
    let troops=available(s,k).filter(a=>a.bot===bot.id&&!a.task&&!a.humanOrder);
    plan(s,k,troops,skill);bot.orders=rules.think
   }
   if(bot.buy<=0){
    // Keep the last 65 supplies available to human teammates.
    const shared=this.humanTeams.includes(k),side=s.sides[k];
    let reserve=shared?Math.min(65,side.sup):0;
    side.sup-=reserve;
    try{purchase(s,k,skill,bot.id)}finally{side.sup+=reserve}
    bot.buy=rules.buy*this.bots.filter(b=>b.side===k).length
   }
  }
 }
 step(dt){
  const s=this.s;
  if(s.over)return;
  this.direct(dt);
  tick(s,dt,(u,d)=>{
   let p=this.players.get(u.pilot),f=p.hands;
   // A stale connection cannot keep shooting or walking.
   if(s.t-p.lastInput>.45){p.keys.clear();f.aim=f.frag=f.held=false;f.trigger=0}
   drive(s,f,u,p.keys,d)
  });
  for(const p of this.players.values())if(p.unit&&p.unit.hp<=0)this.claim(p,null)
 }
 frame(side=0,events){return snapshot(this.s,this.players.values(),side,events)}
 frames(){
  const events=this.s.events.splice(0);
  const shared=this.humanTeams.length>1?publicRows(this.s):null;
  return this.s.sides.map((_,k)=>this.humanTeams.includes(k)?snapshot(this.s,this.players.values(),k,events,shared):null)
 }
}
