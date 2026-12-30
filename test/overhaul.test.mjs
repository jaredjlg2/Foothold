import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,spawn,refresh,tick,trace,order,ground,grenade,shoot,reload} from '../sim.js';
import {readyHands,drive,fire,interruptReload} from '../combat.js';
import {NetMotion} from '../netmotion.js';
import {react,shelter,maneuver,incoming} from '../fieldcraft.js';
import {flyby} from '../sound.js';
import {snapshot} from '../netstate.js';
import {Coop} from '../coop.js';

function range(level=1){
 const s=create(level,5);s.props=[];s.men=[];s.aiBuy=s.aiOrders=Infinity;refresh(s);
 const player=s.controlled=spawn(s,0,'rifle',0,16),bot=spawn(s,1,'rifle',0,0);
 player.cd=bot.cd=0;s.random=()=>.5;
 function advance(n){for(let i=0;i<n;i++)tick(s,1/60)}
 return {s,player,bot,advance}
}
test('acquiring a target takes time and a wall blocks the scheduled shot',()=>{
 const {s,player,bot,advance}=range();
 advance(4);assert.equal(bot.aim,player);assert.equal(bot.ammo,8);
 bot.scan=1;
 s.props.push({x:0,z:7,w:5,d:1,h:3,kind:'wall'});refresh(s);
 advance(29);assert.equal(player.hp,100);assert.equal(bot.ammo,8);
 s.props=[];refresh(s);advance(40);assert.equal(bot.ammo,7)
});
test('difficulty affects reaction and turning around adds time',()=>{
 const delay=(level,angle)=>{const {s,bot,player}=range(level);bot.aim=player;bot.angle=angle;react(s,bot,null);return bot.readyAt};
 assert.ok(delay(-2,Math.PI)>delay(0,Math.PI));assert.ok(delay(1,0)>delay(1,Math.PI))
});
test('cover is on the protected side, reachable, and superseded by a direct order',()=>{
 const {s,bot,player}=range();
 s.props=[{x:1,z:4,w:6,d:.75,h:1,kind:'bags'}];refresh(s);
 let p=shelter(s,bot,player);assert.ok(p&&p.z>0&&p.z<3.6);
 bot.quiet=.1;maneuver(s,bot,player,.02);assert.ok(bot.shelter);
 order(s,bot,9,0,null,true);assert.ok(!bot.shelter);
 assert.equal(maneuver(s,bot,player,.02),false);
 assert.equal(bot.order.x,9)
});
test('an infantryman can dodge a visible grenade, then resume his order',()=>{
 const {s,player,bot,advance}=range();
 bot.cd=9;bot.order={x:0,z:15,target:null,move:false};
 assert.ok(grenade(s,player,0,-2/28));advance(74);
 assert.ok(Math.abs(bot.z)>2.4);assert.equal(bot.order.z,15);
 advance(17);assert.ok(bot.hp>0);assert.equal(bot.escape,null)
});
test('only higher difficulty AI throws at a suitable group, and the warning belongs to the defending side',()=>{
 for(let level of [-2,-1,0,1,2]){
  let {s,bot,player}=range(level);s.t=15;s.random=()=>.1;
  spawn(s,0,'assault',2,16);
  maneuver(s,bot,player,.015);assert.equal(s.shells.length,0);
  s.t=60;bot.nextTactic=0;
  maneuver(s,bot,player,.015);assert.equal(s.shells.length,+(level>=1));
  if(level>=1){
   assert.equal(snapshot(s,[],0,[]).shells[0].side,1);assert.equal(snapshot(s,[],1,[]).shells[0].side,0);
   bot.nextTactic=bot.grenade=0;maneuver(s,bot,player,.015);
   assert.equal(s.shells.length,1)
  }
 }
});
test('sustained Thompson fire uses bursts with audible gaps at range',()=>{
 const {s,player,bot,advance}=range(-2);
 bot.kind='assault';bot.ammo=30;player.hp=player.max=4000;
 const times=[];
 for(let i=0;i<145;i++){advance(1);if(s.events.some(e=>e.type==='shot'))times.push(s.t);s.events=[]}
 assert.ok(times.length>=6);
 assert.ok(times[1]-times[0]<.15);assert.ok(times[4]-times[3]>.4)
});
test('near misses measure height and direction, and pressure never steers the player',()=>{
 const {s,player,bot}=range();let to={x:1,y:1.5,z:19};
 let pass=flyby(player,bot,to);assert.equal(pass.side,1);assert.ok(pass.distance<1.5);
 assert.ok(flyby(player,bot,{...to,y:7}).distance>3);
 incoming(s,bot,to);assert.equal(player.pressure,undefined);
 incoming(s,player,{x:.5,y:1.4,z:-2});assert.ok(bot.pressure>0)
});
test('a prone target has a low torso behind its head and shots can pass above it',()=>{
 const {s,player,bot}=range();
 bot.angle=Math.PI/2;bot.posture='prone';bot.height=.49;
 player.x=-1.06;
 const pitch=h=>Math.atan2(ground(player.x,bot.z)+h-ground(player.x,player.z)-1.61,16);
 let hit=trace(s,player,0,pitch(.16));
 assert.equal(hit.target,bot);assert.equal(hit.head,false);
 assert.notEqual(trace(s,player,0,pitch(.86)).target,bot)
});
test('early tactical reload can be interrupted, late and empty reloads cannot',()=>{
 const {s,player}=range(),f={};readyHands(f);player.ammo=5;reload(player);f.trigger=.17;
 assert.ok(fire(s,f,player));assert.equal(player.ammo,4);
 reload(player);player.reload*=.5;assert.equal(interruptReload(player),false);
 player.ammo=0;player.reload=player.reloadTime;assert.equal(interruptReload(player),false)
});
test('movement and automatic fire keep a consistent cadence across frame rates',()=>{
 const shots=[];
 for(let hz of [45,60,120,144]){
  const {s,player}=range(),f={};readyHands(f);player.kind='assault';player.ammo=30;f.held=true;
  const keys=new Set(['KeyW']);s.men=[player];
  for(let j=0;j<hz;j++)tick(s,1/hz,(u,dt)=>drive(s,f,u,keys,dt));
  shots.push(30-player.ammo);
  assert.ok(player.z<12);assert.ok(Math.abs(f.sideStep)<.04)
 }
 assert.ok(Math.max(...shots)-Math.min(...shots)<=1);assert.ok(Math.min(...shots)>=10)
});
test('multiplayer press kicks and plays a single report without awarding a hit, changing ammo or spending twice',()=>{
 const {s,player}=range(),f={};readyHands(f);
 let reports=0,sent=0;
 const net=Object.assign(Object.create(Coop.prototype),{s,motion:new NetMotion(),hooks:{f,blocked:()=>false,report:()=>reports++},input:()=>sent++});
 net.press();assert.ok(f.kick>0);assert.equal(reports,1);assert.equal(player.ammo,8);assert.equal(s.events.length,0);
 net.press();assert.equal(reports,1);assert.equal(sent,2);
 const server=range(),p=server.player;
 p.pilot=1;net.id=1;net.rev=0;f.screen='battle';
 const oldDoc=globalThis.document,kick=f.kick;
 try{
  globalThis.document={getElementById:()=>({})};
  const events=[];
  net.hooks.events=()=>events.push(...s.events.splice(0));
  assert.ok(shoot(server.s,p,p.angle,0,true));
  const data=snapshot(server.s,[{id:1,side:0,rev:0,unit:p}]);
  net.apply(JSON.parse(JSON.stringify(data)));
  assert.equal(player.ammo,7);
  assert.equal(events.filter(e=>e.type==='shot'&&e.presented).length,1);
  assert.equal(f.kick,kick);assert.equal(net.pendingShot,null)
 }finally{
  if(oldDoc)globalThis.document=oldDoc;else delete globalThis.document
 }
});

test('local return fire needs visible teammates and respects orders, smoke and difficulty',()=>{
 for(const level of [-2,-1,0,1,2]){
  const {s,player,bot}=range(level);
  const shot=()=>incoming(s,player,{x:0,y:1.5,z:0});
  shot();assert.equal(bot.contactId,undefined);
  const mate=spawn(s,1,'rifle',3,0);
  const far=spawn(s,1,'rifle',16,0);
  s.smokes.push({x:0,z:8,r:5,t:10});
  shot();assert.equal(mate.contactId,undefined);s.smokes=[];
  s.props=[{x:1.5,z:8,w:1,d:1,h:3,kind:'wall'}];refresh(s);
  shot();assert.equal(mate.contactId,undefined);s.props=[];refresh(s);
  order(s,mate,8,0,null,true);
  shot();assert.equal(mate.contactId,undefined);
  mate.order=null;s.controlled=null;player.pilot=3;shot();
  assert.equal(mate.contactId,level>=1?player.id:undefined);
  assert.equal(far.contactId,undefined);
  if(level>=1){
   assert.equal(bot.anchor,true);assert.equal(mate.anchor,false);
   mate.fireAge=.04;maneuver(s,mate,player,.05);assert.ok(mate.moving);
   order(s,mate,8,0,null,true);assert.equal(mate.shelter,null)
  }
 }
})

test('An isolated rifleman aims and steps between shots at every standard commander level',()=>{
 for(const level of [0,1,2]){
  const {s,player,bot,advance}=range(level);
  if(level===2){s.controlled=null;player.pilot=8}
  advance(25);
  assert.ok(bot.duel&&Math.abs(bot.x)>.25);
  assert.equal(bot.ammo,7);
  assert.ok(player.hp<100);
  advance(16);
  assert.equal(bot.ammo,6);
  s.smokes.push({x:0,z:8,r:6,t:5});
  advance(45);
  assert.equal(bot.ammo,6);assert.equal(bot.sideStep,null)
 }
});
test('Visible covering troops prevent solo fire bonuses and suppression stops footwork',()=>{
 const {s,bot,advance}=range();
 const ally=spawn(s,1,'assault',3,0);
 advance(2);assert.equal(bot.duel,false);
 ally.hp=0;bot.suppressed=2;
 advance(24);assert.equal(bot.duel,true);assert.equal(bot.x,0);
 assert.ok(bot.cd>.45)
});

test('A squad under fire spreads apart while returning aimed shots',()=>{
 const {s,bot,player,advance}=range();
 const left=spawn(s,1,'rifle',-3,0),right=spawn(s,1,'rifle',3,0);
 player.hp=player.max=2000;
 incoming(s,player,{x:0,y:1.4,z:0});advance(33);
 assert.ok(left.x<-4&&right.x>4);
 for(const u of [bot,left,right])assert.ok(u.ammo<8);
 assert.ok(player.hp<player.max)
});
