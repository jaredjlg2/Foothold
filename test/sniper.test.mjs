import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../sim.js';
import {readyHands,drive,fire,aimAngles,forwardStart} from '../combat.js';
import {Match} from '../match.js';
import {receive} from '../netstate.js';

function lane(kind='rifle',range=75){
 const s=sim.create(1,314);s.aiBuy=s.aiOrders=Infinity;s.ground=()=>0;s.props=[];s.men=[];sim.refresh(s);
 const u=sim.spawn(s,0,'sniper',0,60),v=sim.spawn(s,1,kind,0,60-range);
 u.cd=0;v.cd=100;s.controlled=u;
 const f={};readyHands(f);
 const advance=(n,keys=[])=>{
  const k=new Set(keys);
  for(let j=0;j<n;j++)sim.tick(s,1/60,(a,dt)=>{if(u===a)drive(s,f,u,k,dt)})
 };
 const body=Math.atan2(1.1-1.61,range);
 return {s,u,v,f,advance,body}
}
test('each player army starts with a sniper and the cap counts queued units',()=>{
 for(const map of ['saire','ridge']){
  const s=sim.create(1,39,0,true,map);
  for(let side of [0,1]){
   assert.equal(sim.army(s,side).filter(a=>a.kind==='sniper').length,1);
   assert.equal(sim.army(s,side).length,11);
   assert.match(sim.reason(s,side,'sniper'),/Barracks/);
   s.bases.push({...sim.hq(s,side),kind:'barracks',queue:[]});
   assert.ok(sim.train(s,side,'sniper'));
   assert.match(sim.reason(s,side,'sniper'),/Two snipers/);
   assert.equal(sim.train(s,side,'sniper'),false)
  }
 }
 for(const level of [-2,-1,0])assert.ok(!sim.army(sim.create(level),1).some(u=>u.kind==='sniper'))
});
test('both Iron Ridge deployments give each sniper a clear field of view',()=>{
 for(const town of [false,true])for(const side of [0,1]){
  const s=sim.create(1,79,side,true,'ridge');forwardStart(s,town);
  const u=sim.army(s,side).find(a=>a.kind==='sniper');
  assert.ok(sim.trace(s,u,u.angle,u.pitch).d>40);
  assert.ok(!u.order);
 }
});
test('at 75 m a full-health rifleman needs three M1 head hits or eight torso hits',()=>{
 for(const head of [true,false]){
  const {s,u,v,body}=lane();u.kind='rifle';u.ammo=8;
  assert.ok(sim.shoot(s,u,0,head?0:body,true));
  assert.equal(Math.ceil(v.max/(v.max-v.hp)),head?3:8);
  assert.equal(u.cd,.23)
 }
});
test('a zeroed round takes time to reach a target and a clean headshot gets direct credit',()=>{
 const {s,u,v,advance}=lane();
 assert.equal(sim.spot(s,u,0,0,true),'');
 assert.ok(sim.shoot(s,u,0,0,true));
 assert.equal(u.ammo,4);assert.equal(v.hp,100);
 advance(5);assert.equal(v.hp,100);advance(3);
 assert.equal(v.hp,0);assert.equal(s.rounds.length,0);
 assert.equal(s.intel[0].length,0);assert.ok(u.radioAt>s.t);
 assert.equal(s.scores.rows[0].direct,1);
 assert.ok(s.events.some(e=>e.type==='hit'&&e.head&&e.range===75&&e.kill));
 assert.equal(s.intel[1].length,1);assert.ok(s.intel[1][0].shot);
 advance(180);assert.equal(s.intel[1].length,0)
});
test('two torso hits, enforced bolt delay and no automatic fire from a held trigger',()=>{
 const {s,u,v,f,advance,body}=lane();
 f.aim=true;advance(33);u.pitch=body;
 assert.ok(fire(s,f,u));f.held=true;advance(10);
 assert.equal(v.hp,18);assert.equal(fire(s,f,u),false);
 advance(100);assert.equal(u.ammo,4);assert.equal(fire(s,f,u),true);advance(10);assert.equal(v.hp,0)
});
test('lead matters, with no retroactive hits, and hard cover stops a bullet mid-flight',()=>{
 for(const wall of [false,true]){
  const {s,u,v,advance,body}=lane();
  sim.shoot(s,u,0,body,true);advance(2);
  if(wall){s.props=[{x:0,z:5,w:8,d:.3,h:2.6,kind:'wall'}];sim.refresh(s)}
  else v.x=1.15;
  advance(14);assert.equal(v.hp,100);
  if(wall)assert.equal(s.events.find(e=>e.type==='impact').to.target.kind,'wall')
 }
});
test('the sniper has no damage against tanks or HQs',()=>{
 const {s,u,v,advance}=lane('tank');
 sim.shoot(s,u,0,0,true);advance(15);assert.equal(v.hp,v.max);
 const base=sim.hq(s,1);base.x=0;base.z=-34;v.x=10;sim.refresh(s);
 u.cd=0;sim.shoot(s,u,0,0,true);advance(15);assert.equal(base.hp,base.max);
 assert.equal(s.scores.rows[0].damage,0)
});
test('standing sway settles with Shift, expires and recovers without bypassing movement spread',()=>{
 const {s,u,v,f,advance}=lane();v.x=20;f.aim=true;advance(50);
 const still=sim.spreadFor(u,true);
 assert.ok(f.ads>.9&&Math.hypot(f.breath,f.breathYaw)>.0006);
 advance(24,['ShiftLeft']);assert.ok(f.steady&&f.focus>.95);
 const a=aimAngles(f,u);assert.ok(Math.hypot(a[0],a[1])<.0003);
 advance(201,['ShiftLeft']);assert.ok(!f.steady&&u.recover>2);
 advance(195);assert.ok(!u.recover&&u.air>.6);
 advance(10,['KeyD','ShiftLeft']);assert.ok(!f.steady&&sim.spreadFor(u,true)>10*still);
 assert.ok(sim.spreadFor(u,false)>sim.spreadFor(u,true)*3)
});
test('spotting needs a clear scoped ray, stays at the old position and expires',()=>{
 const {s,v,u,advance}=lane();
 assert.match(sim.spot(s,u,0,0,false),/scope/);
 s.smokes.push({x:0,z:16,r:7,t:7});assert.match(sim.spot(s,u,0,0,true),/visible/);
 s.smokes.length=0;assert.equal(sim.spot(s,u,0,0,true),'');
 assert.match(sim.spot(s,u,0,0,true),/Radio/);
 v.x=15;advance(210);
 assert.equal(s.intel[0][0].x,0);assert.equal(s.intel[1].length,0);
 advance(212);assert.equal(s.intel[0].length,0)
});
test('North recon is sent to North only, including a teammate and never the enemy',()=>{
 const m=new Match(1,false,[{id:1,side:0},{id:2,side:1},{id:3,side:1}],[]);
 const s=m.s;const u=s.men.find(a=>a.kind==='sniper'&&a.side===1),v=s.men[0];
 s.ground=()=>0;s.props=[];sim.refresh(s);s.men=[u,v];u.x=v.x=0;u.z=0;v.z=67;v.cd=10;
 m.action(2,{op:'take',unit:u.id,rev:1});
 const radio={op:'spot',angle:Math.PI,pitch:0,unit:u.id};
 assert.match(m.action(2,radio),/scope/);
 m.action(2,{...radio,op:'input',aim:true});
 for(let j=0;j<12;j++)m.step(1/30);
 assert.equal(m.action(2,radio),'');
 const [south,north]=m.frames();
 assert.equal(south.intel,undefined);assert.ok(!south.events.some(e=>e.type==='msg'&&e.text.includes('Spotted')));
 for(const who of [2,3]){
  const copy=sim.create();receive(copy,structuredClone(north),who);
  assert.equal(copy.intel[0][0].z,67);assert.ok(copy.men.find(a=>a.id===u.id).radioAt>copy.t)
 }
});
test('out-of-range rounds expire, and a spent magazine has to reload',()=>{
 const {s,v,u,advance}=lane('rifle',164);u.ammo=1;
 sim.shoot(s,u,0,0,true);assert.equal(u.ammo,0);advance(120);
 assert.equal(s.rounds.length,0);assert.equal(v.hp,100);assert.ok(!sim.shoot(s,u,0,0,true));
 advance(105);assert.equal(u.ammo,5)
});
