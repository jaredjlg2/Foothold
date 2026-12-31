import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,spawn,army,order,shoot,trace,travel,grenadePath,cover,vault,inside,sight,dist,tick,canPlace,eye} from '../sim.js';
import {DECK,DEPTH,bay,emplaced,ridgeGround,houses} from '../ridge.js';
import {feet} from '../ridge-physics.js';
import {forwardStart,drive,readyHands} from '../combat.js';
import {Match} from '../match.js';
import {receive} from '../netstate.js';
import {route} from '../navigation.js';

const fresh=()=>create(1,79,0,true,'ridge');
const seats=[{id:1,name:'Fox',side:0},{id:2,name:'Baker',side:1}];
function move(s,u,dx,dz){
 const n=Math.ceil(Math.hypot(dx,dz)*12);
 for(let j=0;j<n;j++)travel(s,u,dx/n,dz/n)
}
test('maps coexist, use independent geometry and fall back to Val de Saire',()=>{
 const a=create(),b=fresh();
 assert.equal(a.map,'saire');assert.equal(create(1,79,0,true,'unknown').map,'saire');
 assert.equal(a.major[1].name,'Freight yard');
 assert.deepEqual(b.major.map(p=>p.name),['Bellcourt village','Hill 317','Cider orchard']);
 assert.equal(b.ground(0,0),12-DEPTH);assert.notEqual(a.ground(0,0),b.ground(0,0));
 assert.equal(b.props.some(o=>o.kind==='river'),false);
 assert.deepEqual(b.fragile.map(o=>[o.kind,o.breakId]),fresh().fragile.map(o=>[o.kind,o.breakId]));
 assert.match(canPlace(b,0,'bunker',0,0),/trenches/)
});
test('both forward insertions are clear of solid walls and fair to each team',()=>{
 for(const town of [false,true]){
  const s=fresh();forwardStart(s,town);
  for(const a of s.men)assert.equal(s.blocks.some(o=>inside(a.x,a.z,o,a.r)),false,a.id+' inside scenery');
  const left=army(s,0),right=army(s,1);
  for(let i=0;i<4;i++){
   assert.equal(dist(left[i],s.major[town?0:1]),dist(right[i],s.major[town?0:1]));
   assert.equal(feet(s,left[i]),feet(s,right[i]))
  }
 }
});
test('a trench stops bullets across the lip but the step and ramps let infantry fight out',()=>{
 const s=fresh(),u=forwardStart(s);
 assert.equal(cover(s,u),true);
 assert.equal(trace(s,u,0,0).target.kind,'revet');
 move(s,u,0,-10);assert.ok(u.z>10);
 assert.ok(vault(s,u));assert.equal(bay(u.x,u.z),undefined);
 assert.equal(u.jump.y,12-DEPTH);assert.equal(feet(s,u),12);
 Object.assign(u,{x:12,z:28,vault:0});
 assert.ok(feet(s,u)+eye(u)>12.22);
 assert.notEqual(trace(s,u,Math.PI,0,4).target?.kind,'revet');
 Object.assign(u,{x:0,z:41});move(s,u,0,7);assert.ok(u.z>47.99);
 assert.ok(ridgeGround(0,43)<ridgeGround(0,45));
 const tank=spawn(s,0,'tank',0,49);move(s,tank,0,-14);
 assert.ok(tank.z>=46);order(s,tank,0,0);assert.equal(bay(tank.order.x,tank.order.z),undefined)
});
test('all eight houses can be entered and climbed in both directions',()=>{
 const s=fresh(),u=s.men[0];
 for(let {x,z,sign:k} of houses){
  Object.assign(u,{x,z:z+9*k,deck:0});
  move(s,u,0,-4.5*k);move(s,u,4.4*k,0);move(s,u,0,-4.5*k);
  assert.ok(Math.abs(u.deck-DECK/2)<.001);
  move(s,u,0,-4.5*k);assert.equal(u.deck,DECK);assert.equal(feet(s,u),3.6);
  move(s,u,-4.4*k,0);move(s,u,0,-2*k);
  assert.ok(Math.abs(u.z-z)<5.5);assert.equal(u.deck,DECK);
  move(s,u,0,k);move(s,u,4.4*k,0);move(s,u,0,9*k);assert.equal(u.deck,0);
  move(s,u,-4.4*k,0);move(s,u,0,5*k);assert.ok(Math.abs(u.z-z)>8)
 }
});
test('upper window shots clear a sill, prone shots and shots through the floor are blocked',()=>{
 const s=fresh(),a=s.men[0],b=army(s,1)[0];
 Object.assign(a,{x:-118,z:7,deck:DECK});
 Object.assign(b,{x:-118,z:-7,deck:DECK});s.men=[a,b];
 assert.ok(sight(s,a,b));assert.equal(trace(s,a,0,0).target,b);
 a.height=.49;assert.equal(trace(s,a,0,0).target?.kind,'facade');
 a.height=1.61;b.deck=0;b.z=9;
 assert.equal(sight(s,a,b),false);assert.equal(trace(s,a,Math.PI,-1.08).target?.kind,'ceiling');
 const g=grenadePath(s,a,0,-.35);assert.ok(g.z<5&&g.z>-6);assert.ok(g.y<.5);
 Object.assign(a,{x:-118,z:16,deck:0});assert.equal(trace(s,a,0,0).target.kind,'partition')
});
test('ground orders bring upstairs soldiers back down on either side',()=>{
 for(let k of [-1,1]){
  const s=fresh(),u=s.men[0];s.men=[u];s.aiOrders=s.aiBuy=999;
  Object.assign(u,{x:-118,z:k*7,deck:DECK});
  order(s,u,-118,k*22,null,true);
  for(let i=0;i<600&&u.order;i++)tick(s,1/40);
  assert.equal(u.deck,0);assert.ok(Math.abs(u.z-k*22)<.65)
 }
});
test('infantry can route to all three sectors from both approaches, armor can reach the two side flags',()=>{
 const s=fresh(),tank=spawn(s,0,'tank',0,131);
 for(const k of [-1,1])for(const f of s.major)for(const who of [s.men[0],tank]){
  if(f.code==='B'&&who.kind==='tank')continue;
  const u={...who,z:k*131},path=route(s,u,f);assert.ok(dist(path.at(-1),f)<1)
 }
});
test('a casemate mount fires automatically through the slit and releases on ducking',()=>{
 const s=fresh(),u=s.controlled=s.men[0],f={};readyHands(f);
 Object.assign(u,{x:16,z:37,angle:Math.PI,cd:0});assert.equal(emplaced(s,u),true);
 assert.ok(trace(s,u,Math.PI,0,7).d>=7);
 const ammo=u.ammo;f.held=true;
 for(let i=0;i<21;i++)tick(s,1/45,(u,dt)=>drive(s,f,u,new Set(),dt));
 assert.ok(s.events.filter(e=>e.coax&&e.from===u).length>=4);assert.equal(u.ammo,ammo);
 u.crouch=true;assert.equal(emplaced(s,u),false);u.crouch=false;u.angle=0;assert.equal(emplaced(s,u),false)
});
test('a tank opens a walkable breach on both clients while preserving the upper wall',()=>{
 const m=new Match(1,true,seats,[],'ridge',true),s=m.s,tank=spawn(s,0,'tank',0,49);
 const lower=s.props.find(o=>o.kind==='facade'&&o.x===-122&&o.z===18);
 Object.assign(tank,{x:-122,z:22,cd:0});
 assert.equal(trace(s,tank,0,-.4).target,lower);
 assert.ok(shoot(s,tank,0,-.4,true));assert.ok(s.breaches.includes(lower.breakId));
 const frames=m.frames();
 for(let i=0;i<2;i++){
  const client=fresh(),data=JSON.parse(JSON.stringify(frames[i]));
  assert.equal(data.map,'ridge');receive(client,data,i+1);receive(client,data,i+1);
  assert.deepEqual(client.breaches,s.breaches);
  assert.equal(client.men.filter(u=>u.deck===DECK).length,2);
  const u=client.men[0];Object.assign(u,{x:-122,z:20,deck:0});
  move(client,u,0,-4);assert.ok(u.z<17);
  assert.ok(client.solids.some(o=>o.upper&&o.x===-122&&o.z===18))
 }
 assert.ok(fresh().blocks.some(o=>o.breakId===lower.breakId))
});
test('Training leaves a guard behind cover without exposing the player on spawn',()=>{
 for(const town of [false,true])for(const side of [0,1]){
  const s=create(-2,79,side,false,'ridge');
  const player=s.controlled=forwardStart(s,town),guard=army(s,1-side)[0];
  assert.equal(sight(s,guard,player),false);
  for(let i=0;i<135;i++)tick(s,1/30);
  assert.equal(player.hp,player.max);assert.ok(guard.hp>0)
 }
});
test('three players per team receive distinct units in both Iron Ridge starts',()=>{
 const players=Array.from({length:6},(_,i)=>({id:i+1,side:i%2,name:'Pilot '+i}));
 for(const village of [true,false]){
  const m=new Match(0,true,players,[],'ridge',village);
  const soldiers=[...m.players.values()].map(p=>p.unit);
  assert.equal(new Set(soldiers.map(u=>u.id)).size,6);
  assert.ok(soldiers.every(u=>Math.abs(u.z)<26));
  assert.equal(m.s.versus,true)
 }
});
