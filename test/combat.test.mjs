import test from 'node:test';
import assert from 'node:assert/strict';
import {recordHit,drawHits} from '../damage-hud.js';
import * as m from '../sim.js';
import {readyHands,aimAngles,forwardStart,fire,drive} from '../combat.js';
import {useBlood} from '../engine.js';
import {route} from '../navigation.js';
import {ruinWalls} from '../ruins.js';

test('ruins have open centers on every battlefield',()=>{
 for(const map of ['saire','pass','canal','ridge','six']){
  const s=m.create(1,79,0,false,map);
  assert.ok(s.ruins.length>0);
  assert.ok(!s.blocks.some(o=>o.kind==='debris'));
  for(const lot of s.ruins)for(const wall of ruinWalls(lot)){
   assert.ok(wall.w>0&&wall.d>0&&wall.h>0);
   assert.ok(!m.inside(lot.x,lot.z,wall,.5));
   assert.ok(s.blocks.some(o=>o.ruin&&o.x===wall.x&&o.z===wall.z))
  }
 }
});
for(const accelerated of [false,true])test('ruin gaps, high walls and firing cover, Blood='+accelerated,t=>{
 t.after(()=>useBlood(false));useBlood(accelerated);
 const s=m.create();s.men=[];s.ground=()=>0;
 s.props=ruinWalls({kind:'debris',x:0,z:0,w:12,d:10,h:3.6});m.refresh(s);
 const u=m.spawn(s,0,'rifle',0,8),v=m.spawn(s,1,'rifle',0,-8);
 const dest={x:0,z:-7};
 assert.deepEqual(route(s,u,dest),[dest]);
 assert.ok(m.sight(s,u,v));
 assert.equal(m.trace(s,u,0,0).target?.id,v.id);
 for(let i=0;i<150;i++)m.travel(s,u,0,-.1);
 assert.ok(Math.abs(u.z+7)<.001);
 for(const wall of [s.props[1],s.props[4]]){
  u.x=v.x=wall.x;u.z=0;
  assert.equal(!!m.sight(s,u,v),wall.h<1.61);
  assert.ok(m.trace(s,u,0,0).target===(wall.h<1.61?v:wall));
  for(let i=0;i<60;i++)m.travel(s,u,0,-.1);
  assert.ok(u.z>wall.z+wall.d/2&&u.z<wall.z+1)
 }
});

function range(type='rifle'){
 const s=m.create();s.aiBuy=s.aiOrders=Infinity;s.men=[];s.props=[];m.refresh(s);
 const u=m.spawn(s,0,type,0,12),f={};s.controlled=u;u.cd=0;readyHands(f);
 function advance(t,...keys){
  let input=new Set(keys);
  for(let n=Math.round(t*120);n>0;n--)m.tick(s,1/120,(u,h)=>drive(s,f,u,input,h))
 }
 return {s,u,f,advance}
}
test('Opening has clear staging positions, armed opponents and a clear first shot',()=>{
 let s=m.create(),u=forwardStart(s);
 for(let o of s.men)assert.ok(!s.blocks.some(q=>m.inside(o.x,o.z,q,o.r)));
 assert.equal(m.trace(s,u,u.angle,u.pitch).target.side,1)
});
test('Crawl, kneel, run change sight height, speed and dispersion',()=>{
 const speeds=[],heights=[],disp=[];
 for(const pose of ['prone','kneel','stand','sprint']){
  let {u,advance}=range();if(pose!=='sprint')m.posture(u,pose);
  advance(1,'KeyW',pose==='sprint'?'ShiftLeft':'');
  speeds.push(12-u.z);heights.push(m.eye(u));disp.push(m.spreadFor(u,true))
 }
 assert.deepEqual(heights,[.49,1.06,1.61,1.61]);
 assert.ok(speeds[0]>1&&speeds[1]>speeds[0]&&speeds[2]>speeds[1]&&speeds[3]>speeds[2]);
 assert.ok(disp[0]<disp[1]&&disp[1]<disp[2])
});
test('Ballistic jump lands, cannot double jump and destabilizes a shot',()=>{
 let {s,u,advance}=range();let spread=m.spreadFor(u,true);
 assert.ok(m.jump(s,u));assert.ok(!m.jump(s,u));advance(.3,'KeyW');
 assert.ok(m.eye(u)>2.2&&m.spreadFor(u,true)>spread*2);assert.ok(!m.jump(s,u));
 advance(.4);assert.equal(m.eye(u),1.61);assert.ok(u.landing>0);advance(.3);assert.ok(m.jump(s,u))
});
test('Direct knife is faster than the automatic butt strike, interrupts reload and credits a kill',()=>{
 for(let type of ['rifle','assault','rocket']){
  let {s,u,f,advance}=range(type),enemy=m.spawn(s,1,'assault',0,10.8);
  u.ammo=0;m.reload(u);
  assert.ok(m.melee(s,u));assert.ok(!m.melee(s,u));assert.ok(!fire(s,f,u));advance(.1);
  assert.ok(enemy.hp>0);assert.equal(u.reload,u.reloadTime);
  advance(.09);assert.equal(enemy.hp,0);assert.equal(u.hp,u.max);assert.equal(u.kills,1);assert.ok(!m.melee(s,u));
  advance(4.1);assert.equal(u.ammo,m.spec[type].clip)
 }
});
test('No melee through cover, behind the player, outside reach or versus armor',()=>{
 let {s,u,advance}=range();let v=m.spawn(s,1,'rifle',0,10.3);v.cd=10;
 s.props.push({kind:'wall',x:0,z:11.2,w:3,d:.38,h:1.14});m.refresh(s);m.melee(s,u);advance(.7);assert.equal(v.hp,v.max);
 s.props=[];m.refresh(s);v.z=13.8;assert.equal(m.closeTarget(s,u),null);v.z=9;assert.equal(m.closeTarget(s,u),null);
 v.kind='tank';v.z=10.5;assert.equal(m.closeTarget(s,u),null);assert.ok(!m.melee(s,v))
});
test('Moving out of range before contact dodges a committed swing',()=>{
 let {s,u,advance}=range(),v=m.spawn(s,1,'assault',0,10.5);m.melee(s,u);v.z=8;advance(.3);assert.equal(v.hp,v.max)
});
test('ADS and recoil use a shared shot axis, settling after a short pause',()=>{
 let {u,s,f,advance}=range();f.aim=true;advance(.29);assert.ok(f.ads>.98);
 assert.ok(fire(s,f,u));advance(.05);let peak=aimAngles(f,u)[1];assert.ok(peak>.012);
 advance(.5);assert.ok(aimAngles(f,u)[1]<peak*.52);assert.equal(u.ammo,7)
});
test('A held trigger fires the Garand once and the Thompson continuously',()=>{
 for(let type of ['rifle','assault']){
  let {u,f,advance}=range(type);f.trigger=.17;f.held=true;advance(.7);
  assert.ok(type==='rifle'?u.ammo===7:u.ammo<=24)
 }
});
test('A tank can drive and reverse but cannot jump, kneel or knife',()=>{
 let {u,s,advance}=range('tank');assert.ok(!m.jump(s,u));assert.ok(!m.posture(u,'kneel'));assert.ok(!m.melee(s,u));
 advance(1,'KeyS');assert.ok(u.z>15&&Math.cos(u.hull)>.99)
})
test('Frontline opens with infantry in throwing range and no scripted bombardment',()=>{
 for(let k of [-2,-1,0,1,2]){
  let s=m.create(k),u=forwardStart(s),v=m.trace(s,u,u.angle,u.pitch).target;
  assert.equal(s.arty.length,0);assert.equal(v.side,1);assert.ok(m.dist(u,v)<20);
  assert.ok(m.dist(v,m.grenadePath(s,u,u.angle,u.pitch))<3)
 }
});
test('Aimed grenades have a consistent preview, short toss, fuse and cooldown',()=>{
 let {s,u,advance}=range(),g=m.grenadePath(s,u,0,-.4);
 assert.ok(m.dist(g,u)<8);assert.ok(m.grenade(s,u,0,-.4));assert.deepEqual(s.shells[0],g);
 assert.ok(m.grenadePoint(g,.5).y>g.sy);assert.equal(m.grenadePoint(g,1).z,g.z);
 assert.ok(!m.grenade(s,u,0,0));let v=m.spawn(s,1,'rifle',g.x,g.z);v.cd=20;
 // Keep the blast fixture stationary. Evasion is covered by the fieldcraft tests.
 v.pilot=1;
 advance(1.2);assert.equal(v.hp,v.max);advance(.32);assert.equal(v.hp,0);
 assert.equal(s.shells.length,0);assert.ok(u.grenade>10);assert.equal(u.hp,u.max)
});
test('Grenades clear low cover but cannot fly or damage infantry through buildings',()=>{
 let {s,u,advance}=range();s.props=[{kind:'bags',x:0,z:10,w:7,h:1.1,d:1}];m.refresh(s);
 assert.equal(m.grenadePath(s,u,0,-.33).blocked,undefined);
 s.props.push({kind:'home',x:0,z:5,w:8,h:9,d:1.5});m.refresh(s);
 assert.ok(m.grenade(s,u,0,0));assert.ok(s.shells[0].blocked);
 assert.ok(s.shells[0].z>5.75);
 let enemy=m.spawn(s,1,'rifle',0,3.9);enemy.cd=30;advance(1.6);
 assert.equal(enemy.hp,enemy.max)
});

test('incoming shots record the bearing at impact, including due north',()=>{
 for(const [x,z,angle] of [[0,-6,0],[6,0,Math.PI/2],[0,6,Math.PI],[-6,0,-Math.PI/2]]){
  const {s,u}=range();
  const enemy=m.spawn(s,1,'rifle',u.x+x,u.z+z);enemy.cd=0;s.ground=()=>0;
  assert.ok(m.shoot(s,enemy,angle+Math.PI,-.06,true));
  enemy.x+=12;
  const hit=s.events.find(e=>e.type==='hurt');
  assert.equal(hit?.victim,u.id);assert.equal(hit.bearing,angle)
 }
});
test('damage indicators turn with the camera, merge bursts, fade and clear on transfer',()=>{
 const f={clock:0};readyHands(f);
 const rotations=[],c=new Proxy({rotate:a=>rotations.push(a)},{get:(o,k)=>o[k]||(()=>{})});
 recordHit(f,0);recordHit(f,null);recordHit(f,Math.PI);recordHit(f,-Math.PI+.01);
 drawHits(c,f,Math.PI/2,640,360);
 assert.equal(rotations.length,2);assert.equal(rotations[0],-Math.PI/2);
 f.clock=1.4;drawHits(c,f,0,640,360);assert.ok(c.globalAlpha>0&&c.globalAlpha<1);
 f.clock=1.7;drawHits(c,f,0,640,360);assert.equal(f.incomingHits.length,0);
 recordHit(f,1);readyHands(f);assert.equal(f.incomingHits.length,0)
});
