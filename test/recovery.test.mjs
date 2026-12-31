import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Coop} from '../coop.js';
import {Match} from '../match.js';
import {saveMatch,restoreMatch,GRACE,SAVE_KEY} from '../recovery.js';
import {NetMotion} from '../netmotion.js';
import {UnitStream} from '../stream.js';
import {breach} from '../ridge-physics.js';

const hooks=registerHooks({
 resolve(spec,context,next){
  if(spec==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx){this.ctx=ctx}}'};
  return next(spec,context)
 }
});
const {Fireteam}=await import('../worker.js');
hooks.deregister();
class Socket extends EventTarget{
 readyState=1;messages=[];
 send(raw){this.messages.push(JSON.parse(raw))}
 close(){this.readyState=3;this.dispatchEvent(new Event('close'))}
}
const roster=[{id:1,side:0,name:'Red'},{id:2,side:2,name:'Green'},{id:3,side:4,name:'Blue'}];
function room(t){
 const rows=new Map();
 const ctx={storage:{
  async put(k,v){rows.set(k,structuredClone(v))},
  async get(k){return structuredClone(rows.get(k))},
  async delete(k){rows.delete(k)},async setAlarm(){}
 }};
 const fresh=()=>{
  const r=new Fireteam(ctx,{});
  t.after(()=>{clearInterval(r.timer);clearInterval(r.monitor)});
  return r
 };
 const r=fresh();
 Object.assign(r,{level:1,map:'estuary',host:1,front:false,tanks:true,town:false,opened:Date.now(),activity:Date.now()});
 r.teams.freeForAll(true);
 for(const human of roster){
  const p={...human,secret:crypto.randomUUID(),compact:true};
  r.seats.set(p.id,p);r.bind(p,new Socket())
 }
 r.message(r.seats.get(1),JSON.stringify({op:'start'}));
 clearInterval(r.timer);r.game.s.countdown=0;
 return {r,rows,fresh}
}

test('crash recovery preserves shared references, unit ownership, research, random sequence and credits',()=>{
 for(const map of ['estuary','ridge','pass']){
  const team=map==='estuary'?roster:roster.slice(0,2).map((p,i)=>({...p,side:i}));
  const m=new Match(1,false,team,[],map),s=m.s;
  if(s.ridge)breach(s,[s.fragile[0].breakId]);
  const u=s.men[0];
  m.action(1,{op:'take',unit:u.id,rev:1});
  m.action(1,{op:'equip',kind:'medic'});
  m.action(1,{op:'input',keys:1,held:true,angle:0,pitch:0,unit:u.id,seq:1});
  const row=s.scores.active.get(1);row.direct=3;
  const save=saveMatch(m);row.direct=0;
  const g=restoreMatch(save),p=g.players.get(1);
  assert.equal(p.unit,g.s.men[0]);assert.equal(p.rev,1);
  assert.equal(g.s.scores.owners.get(p.unit),g.s.scores.active.get(1));
  assert.equal(g.s.scores.active.get(1).direct,3);
  assert.ok(!p.keys.size&&!p.hands.held);
  assert.equal(p.unit.kit,'medic');assert.equal(g.s.random(),s.random());
  assert.deepEqual(g.s.breaches,s.breaches);
  assert.equal(g.s.major[0],g.s.points[0]);g.step(.025);JSON.stringify(g.frames())
 }
});
test('disconnect reserves an FFA army, authenticated reconnect gets a full frame, stale closes cannot remove it',async t=>{
 const {r}=room(t),p=r.seats.get(2),old=p.ws;
 const token=JSON.stringify({resume:p.secret});
 assert.ok(!JSON.stringify(r.seats.get(1).ws.messages).includes(p.secret));
 old.close();assert.ok(p.away);assert.ok(!r.game.s.sides[2].out);
 assert.equal(await r.resume(new Socket(),'room',JSON.stringify({resume:crypto.randomUUID()})),undefined);
 const next=new Socket();assert.equal(await r.resume(next,'room',token),true);
 assert.ok(!p.away);assert.equal(p.ws,next);
 assert.ok(new UnitStream().decode(next.messages.find(x=>x.type==='frame')).men);
 old.close();assert.equal(p.ws,next);
 next.close();p.away-=GRACE+10;r.check();
 assert.ok(!r.seats.has(2));assert.ok(r.game.s.sides[2].out);
 assert.ok(!await r.resume(new Socket(),'room',token))
});
test('restart restores three disconnected players into the same saved game with their original teams',async t=>{
 const {r,rows,fresh}=room(t);
 r.game.action(3,{op:'equip',kind:'fragKit'});r.game.step(.025);r.checkpoint(true);
 assert.ok(rows.has(SAVE_KEY));
 const cold=fresh();
 await Promise.all([...r.seats.values()].map(async p=>{
  assert.ok(await cold.resume(new Socket(),'room',JSON.stringify({resume:p.secret})))
 }));
 assert.equal(cold.game.s.t,.025);assert.equal(cold.host,1);
 assert.deepEqual(cold.game.s.sides[4].kits,['fragKit']);
 assert.deepEqual(cold.teams.humans.map(p=>p.side),[0,2,4]);
 assert.equal(cold.teams.humans.filter(p=>p.ws).length,3);
 cold.message(cold.seats.get(1),JSON.stringify({op:'regroup',epoch:cold.epoch,end:true}));
 assert.equal(rows.has(SAVE_KEY),false)
});
test('a thrown simulation tick rolls back without closing any socket, diagnostics exclude room secrets',t=>{
 const {r}=room(t),logs=[];t.mock.method(console,'error',entry=>logs.push(entry));
 r.checkpoint(true);r.game.s.t=12;r.last=Date.now()-66;
 const p=r.seats.get(1);
 r.game.step=()=>{throw Error('sensitive '+p.secret)};
 r.guard('advance',()=>r.advance());
 assert.equal(r.game.s.t,0);assert.ok(r.teams.humans.every(p=>p.ws.readyState===1));
 assert.equal(logs.length,1);assert.equal(logs[0].phase,'advance');assert.ok(logs[0].frames.length);
 assert.ok(!JSON.stringify(logs).includes(p.secret));
 r.last=Date.now()-66;r.advance();assert.ok(r.game.s.t>0)
});
test('browser retries silently, authenticates without URL secrets and forgets stale inputs and deltas',t=>{
 const originals=Object.fromEntries(['WebSocket','history','document'].map(k=>[k,globalThis[k]]));
 t.after(()=>Object.assign(globalThis,originals));
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 globalThis.history={replaceState(){}};
 globalThis.document={getElementById(){return {}}};
 globalThis.WebSocket=class extends Socket{constructor(url){super();this.url=url}};
 const hooks={f:{held:true},toast(){},map:()=>'saire',exit(){}};
 const c=Object.assign(Object.create(Coop.prototype),{running:true,secret:crypto.randomUUID(),
  s:{over:null},hooks,rev:9,pendingShot:{},lastInput:{},resumeURL:'wss://example.invalid/room/a?resume=1'});
 const old=new Socket();c.listen(old);
 old.onclose({code:1006});assert.equal(c.attempt,1);
 t.mock.timers.tick(500);
 const fresh=c.socket;assert.notEqual(fresh,old);assert.ok(!fresh.url.includes(c.secret));
 fresh.onopen();assert.deepEqual(fresh.messages,[{resume:c.secret}]);
 fresh.onmessage({data:JSON.stringify({type:'hello',id:2,secret:c.secret,resumed:true,rev:6})});
 assert.equal(c.rev,6);assert.equal(c.retrySince,null);
 assert.equal(c.pendingShot,null);assert.equal(c.lastInput,null);
 assert.equal(hooks.f.held,false);assert.ok(c.stream instanceof UnitStream);
 old.onclose({code:1006});assert.equal(c.socket,fresh);
 c.quit(false);t.mock.timers.tick(5000);assert.equal(c.socket,null);
 assert.equal(fresh.messages.at(-1).op,'leave')
});
test('a short burst of 165ms packet gaps adds remote buffering without rewinding or delaying local controls',()=>{
 const net=new NetMotion(),other={x:0,z:0,walk:0},local={x:1,z:0,goalX:1,goalZ:0};
 const s={t:1,men:[local,other],controlled:local};
 for(let n=0;n<36;n++){
  const arrival=n*.066+(n===5||n===21?.099:n===6||n===22?.045:0);
  s.t=1+n*.066;other.goalX=n*.066;other.goalZ=0;
  net.frame(s,local,0,arrival);
  const x=other.x;
  net.draw(s,.016,arrival);assert.ok(other.x>=x);assert.equal(local.x,1)
 }
 assert.ok(net.delay>.065&&net.delay<=.11)
});
