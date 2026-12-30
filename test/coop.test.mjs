import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../match.js';
import {create,army,hq,dist,canPlace} from '../sim.js';
import {selectable} from '../maporders.js';
import {squad} from '../squad.js';
import {receive} from '../netstate.js';
const match=(front=true,n=2)=>new Match(-2,front,Array.from({length:n},(_,i)=>({id:i+1})));
const step=(m,t)=>{for(let i=0;i<Math.round(t*30);i++)m.step(1/30)};
const wire=m=>JSON.parse(JSON.stringify(m.frame()));
test('Four independent players have exclusive control. The command roster omits all four.',()=>{
 const m=match(true,4),s=m.s,units=[...m.players.values()].map(p=>p.unit);
 assert.equal(new Set(units).size,4);
 assert.equal(selectable(s).length,7);
 let [a,b]=units,previous=b.order;
 m.action(1,{op:'take',unit:b.id,rev:1});assert.equal(m.players.get(1).unit,a);
 m.action(1,{op:'order',ids:[a.id,b.id],x:0,z:0});
 assert.equal(a.order,null);assert.equal(b.order,previous);
 s.controlled=a;assert.ok(squad(s).every(u=>!u.pilot));s.controlled=null;
 m.remove(2);assert.ok(!b.pilot);m.action(1,{op:'take',unit:b.id,rev:2});assert.equal(b.pilot,1);
 assert.ok(!a.pilot);m.add(2);assert.equal(a.pilot,2)
});
test('Simultaneous selections resolve once and commands cannot seize an enemy',()=>{
 const m=match(false),a=army(m.s,0)[0],enemy=army(m.s,1)[0];
 for(let id of [1,2])m.action(id,{op:'take',unit:a.id,rev:1});
 assert.equal(m.players.get(2).unit,null);
 m.action(2,{op:'take',unit:enemy.id,rev:2});assert.equal(m.players.get(2).unit,null);
 m.action(1,{op:'take',unit:0,rev:2});assert.equal(a.pilot,0)
});
test('A live shot consumes one round, awards only the shooter a hit marker and never damages a teammate',()=>{
 const m=match(),u=m.players.get(1).unit;
 step(m,.2);
 m.action(1,{op:'input',unit:u.id,angle:u.angle,pitch:u.pitch,trigger:true,held:true});
 step(m,.16);
 assert.equal(u.ammo,7);
 let data=wire(m);
 assert.ok(data.events.some(e=>e.type==='shot'&&e.from.id===u.id));
 assert.ok(data.events.some(e=>e.type==='hit'&&e.audience===1));
 for(let id of [1,2]){
  let s=create(-2),a=receive(s,structuredClone(data),id);
  assert.equal(a.unit.pilot,id);
  assert.equal(s.events.some(e=>e.type==='hit'),id===1);
  assert.equal(s.men.find(a=>a.id===u.id).ammo,7)
 }
});
test('Stale input expires. A lost soldier releases control and returns to command.',()=>{
 const m=match(false),a=army(m.s,0)[0];
 m.action(1,{op:'take',unit:a.id,rev:1});
 m.action(1,{op:'input',unit:a.id,keys:1,angle:0,pitch:0});
 const start=a.z;step(m,1);let z=a.z;assert.ok(z<start-1);
 step(m,.5);assert.ok(Math.abs(a.z-z)<.05);
 a.hp=0;step(m,.04);assert.equal(m.players.get(1).unit,null);assert.equal(a.pilot,0)
});
test('Map orders, construction, production and resource deductions reach both clients',()=>{
 const m=match(false),s=m.s,a=army(s,0)[1],b=army(s,0)[2],pos=s.major[0];
 m.action(1,{op:'order',ids:[a.id,b.id],x:pos.x,z:pos.z});
 assert.ok(dist(a.order,pos)<4&&dist(b.order,pos)<4);
 const stock=s.sides[0].sup;let built=false;
 for(let x=-24;x<=24&&!built;x++)if(!canPlace(s,0,'barracks',x,157)){
  m.action(2,{op:'build',kind:'barracks',x,z:157});built=true
 }
 assert.ok(built);m.action(1,{op:'train',kind:'rifle'});assert.equal(s.sides[0].sup,stock-156);
 for(let i=1;i<=2;i++){
  let client=create(-2),unit=client.men[1];
  receive(client,wire(m),i);
  assert.equal(client.men[1],unit);assert.ok(unit.order.byMap);
  assert.equal(client.sides[0].sup,stock-156);assert.equal(hq(client,0).queue[0].kind,'rifle');
  assert.ok(client.blocks.some(o=>o.kind==='barracks'))
 }
});
test('Malformed locations, impossible purchases and disabled artillery are ignored',()=>{
 let m=match(),s=m.s,sup=s.sides[0].sup,u=m.players.get(1).unit;
 for(let op of ['train','build','order','frag','squad','input','take'])for(let kind of ['__proto__','barrage','radio','research','hq']){
  m.action(1,{op,kind,ids:[2],unit:u.id,x:Infinity,z:123,angle:NaN,pitch:0})
 }
 assert.ok(Number.isFinite(u.angle));assert.equal(s.sides[0].sup,sup);assert.equal(s.arty.length+s.shells.length,0)
});
test('A full co-op match can be serialized and reaches the same victory screen on both clients',()=>{
 let m=match(),clients=[create(-2),create(-2)];
 let cols=[[-168,-53],[-53,53],[53,168]];
 for(let [i,p] of m.s.major.entries())m.action(1,{op:'order',ids:selectable(m.s).filter(a=>a.x>=cols[i][0]&&a.x<cols[i][1]).map(a=>a.id),x:p.x,z:p.z});
 for(let i=0;i<330&&!m.s.over;i++){
  step(m,1);let frame=wire(m);
  clients.forEach((s,j)=>s.controlled=receive(s,structuredClone(frame),j+1).unit)
 }
 assert.equal(clients[0].over?.winner,0);assert.deepEqual(clients[1].over,clients[0].over)
})

test('remote troops require a return to command before taking control',()=>{
 const m=match(),p=m.players.get(1),a=p.unit,b=army(m.s,0).find(u=>!u.pilot);
 b.x=a.x;b.z=a.z-46;
 m.action(1,{op:'take',unit:b.id,rev:1});assert.equal(p.unit,a);
 m.action(1,{op:'take',unit:0,rev:2});assert.equal(p.unit,null);
 m.action(1,{op:'take',unit:b.id,rev:3});assert.equal(p.unit,b)
});
