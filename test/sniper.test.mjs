import {contacts} from '../fieldmap.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {useBlood} from '../engine.js';
import * as sim from '../sim.js';
import {scopeFov,changeZoom,look,readyHands,drive,fire,aimAngles,forwardStart} from '../combat.js';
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
 const {s,v,u,advance}=lane('rifle',sim.REACH+5);s.Z=420;u.x=v.x=20;u.ammo=1;
 sim.shoot(s,u,0,0,true);assert.equal(u.ammo,0);advance(120);
 assert.equal(s.rounds.length,0);assert.equal(v.hp,100);assert.ok(!sim.shoot(s,u,0,0,true));
 advance(105);assert.equal(u.ammo,5)
});

test('4x, 8x and 12x magnify the image and scale input without boosting accuracy',()=>{
 const {u,f}=lane();f.ads=1;
 const spread=sim.spreadFor(u,true);
 for(const power of [4,8,12]){
  assert.equal(f.zoom,power);
  const mag=Math.tan(37*Math.PI/180)/Math.tan(scopeFov(f.zoom)*Math.PI/360);
  assert.ok(Math.abs(mag-power)<.001);
  u.angle=0;look(f,u,100,0);assert.ok(Math.abs(u.angle*power-.149248)<.00001);
  assert.equal(sim.spreadFor(u,true),spread);changeZoom(f,1)
 }
 assert.equal(f.zoom,12);changeZoom(f,-1);assert.equal(f.zoom,8);
 readyHands(f);assert.equal(f.zoom,4);assert.equal(changeZoom(f,-1),false)
});
for(const blood of [false,true])test('300 m shots require lead and drop compensation, with reduced damage and counter-spotting · Blood='+blood,t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 for(const mode of ['body','head','move','wall']){
  const {s,u,v,advance}=lane('rifle',300);
  s.Z=420;u.x=v.x=20;v.kind='sniper';v.scan=99;
  assert.equal(sim.spot(s,u,0,0,true),'');
  const drop=4.905*(300-sim.ZERO)/sim.VELOCITY**2;
  assert.ok(sim.shoot(s,u,0,mode==='head'?Math.atan(drop):0,true));
  assert.ok(s.intel[1].some(p=>p.shot));
  advance(20);assert.equal(v.hp,100);
  if(mode==='move')v.x+=2;
  if(mode==='wall'){s.props=[{kind:'wall',x:20,z:-200,w:6,d:.8,h:3}];sim.refresh(s)}
  advance(10);
  if(mode==='head')assert.equal(v.hp,0);
  else if(mode==='body')assert.ok(v.hp>40&&v.hp<50);
  else assert.equal(v.hp,100)
 }
});

test('AI snipers engage at 155 m on regular difficulty and 110 m in training',()=>{
 for(const [level,d,expected] of [[1,155,true],[1,156,false],[-2,111,false],[-1,110,true]]){
  const {s,u,v,advance}=lane('rifle',d);
  s.level=level;s.controlled=v;advance(2);
  assert.equal(u.aim===v,expected)
 }
});

test('snipers fire before rifles can return fire on a clear 140 m lane',()=>{
 const {s,u,v,advance}=lane('rifle',140);
 s.controlled=null;v.cd=0;advance(150);
 assert.ok(u.ammo<sim.spec.sniper.clip);
 assert.equal(v.ammo,sim.spec.rifle.clip);
 assert.equal(u.hp,u.max)
});
test('sniper contacts extend to scope reach only in the sight picture',()=>{
 const {s,u,v}=lane('rifle',140),known=new Map();
 u.x=v.x=30;u.z=160; // Keep both headquarters out of the sight line.
 const sees=(d,scoped,yaw=0)=>{
  known.clear();v.z=u.z-d;contacts(s,u,known,yaw,.12,scoped);
  return known.has(v.id)
 };
 assert.ok(sees(140,false));
 assert.ok(!sees(200,false));
 assert.ok(sees(320,true));
 assert.ok(!sees(321,true));
 assert.ok(!sees(200,true,Math.PI))
});
