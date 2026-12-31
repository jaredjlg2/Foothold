import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reason,build,train,create,army,tick,dist,spec,order,hq,bases,purchase,plan} from '../sim.js';
import {forwardStart} from '../combat.js';
import {issue} from '../squad.js';
import {selectable,sendTeam,mergeSelection,boardScale,worldPoint,groupAt,mapSymbols,laneOf} from '../maporders.js';
import {planningSpeed} from '../difficulty.js';

const project=a=>({x:a.x*boardScale,y:a.z*boardScale});
function run(s,sec){
 for(let i=0;i<Math.round(sec*20)&&!s.over;i++){tick(s,.05);s.events.length=0}
}
test('Map coordinates round trip through every sector and clamp clicks on the border',()=>{
 let s=create();
 for(let p of [...s.points,...s.bases])assert.ok(dist(p,worldPoint(project(p)))<1e-6);
 assert.deepEqual(worldPoint({x:-150,y:175}),{x:-168,z:196})
});
test('Every clustered friendly can be picked individually or by box, never the controlled unit',()=>{
 let s=create();s.controlled=forwardStart(s);
 for(let a of selectable(s)){a.x=0;a.z=25}
 let list=mapSymbols(selectable(s),s.controlled,project);
 assert.equal(list.length,10);
 for(let a of list)assert.deepEqual(groupAt(list,a.p,a.p),[a.a]);
 let box=groupAt(list,{x:-100,y:-100},{x:100,y:100});
 assert.equal(box.length,10);assert.ok(!box.includes(s.controlled))
});
test('Shift toggles one icon or adds the box as a set',()=>{
 let a={},b={};
 assert.deepEqual(mergeSelection([a],[b],true,true),[a,b]);
 assert.deepEqual(mergeSelection([a,b],[a],true,true),[b]);
 assert.deepEqual(mergeSelection([a],[a,b],true,false),[a,b]);
 assert.deepEqual(mergeSelection([a],[b],false,true),[b])
});
test('Map selections leave the player, enemies and unselected troops alone',()=>{
 let s=create(-2);s.controlled=forwardStart(s);let u=s.controlled;
 let [a,b]=selectable(s),v=army(s,1)[0],saved=v.order;
 issue(s,'follow');
 let target=s.major[0];
 assert.equal(sendTeam(s,[a,u,v],target,{fast:true}),1);
 assert.ok(a.order.move&&a.order.byMap);assert.equal(a.task,null);assert.equal(u.order,null);
 assert.equal(v.order,saved);assert.equal(b.task.id,'follow');
 assert.equal(sendTeam(s,[a],null,{halt:true}),1);assert.equal(a.order,null);
 a.hp=0;assert.equal(sendTeam(s,[a],target),0)
});
test('Orders track a building, while contact orders preserve the last observed position',()=>{
 let s=create(),u=s.controlled=army(s,0)[0],a=selectable(s)[1];let v=army(s,1)[0];
 let report={x:v.x,z:v.z,id:v.id};
 sendTeam(s,[a],report,{contact:report});v.z-=12;
 assert.equal(a.order.z,report.z);assert.equal(a.order.target,null);assert.equal(a.order.focusId,v.id);
 sendTeam(s,[a],hq(s,1),{target:hq(s,1)});assert.equal(a.order.target,hq(s,1));
 assert.equal(u.order,null)
});
test('Only Training and Easy give a resource head start and each difficulty has a distinct advance time',()=>{
 for(let [level,sup,fuel,count,delay] of [[-2,510,100,6,90],[-1,390,75,7,50],[0,290,52,11,24],[1,290,52,11,10],[2,290,52,11,4]]){
  let s=create(level);
  assert.equal(s.sides[0].sup,sup);assert.equal(s.sides[0].fuel,fuel);assert.equal(army(s,0).length,11);
  assert.equal(army(s,1).length,count);assert.equal(s.aiOrders,delay);
  assert.equal(planningSpeed(level),level<0?0:.2)
 }
});
test('Armor depends on resources and construction alone in solo and versus',()=>{
 for(const versus of [true,false]){
  const s=create(0,79,0,versus);s.aiBuy=s.aiOrders=Infinity;
  for(const k of [0,1]){
   const side=s.sides[k];
   assert.ok(army(s,k).filter(a=>a.kind==='rifle').length>=3);
   assert.ok(!army(s,k).some(a=>a.kind==='tank'));
   assert.ok(train(s,k,'rifle'));
   assert.match(reason(s,k,'motor'),/supplies/);
   side.sup=spec.motor.price;side.fuel=spec.motor.fuel-1;
   assert.equal(reason(s,k,'motor'),'Need 1 fuel');
   side.fuel++;
   assert.ok(build(s,k,'motor',15,k?-154:154));
   assert.equal(side.sup+side.fuel,0);
   side.sup=side.fuel=5000;
   assert.ok(!train(s,k,'tank'))
  }
  run(s,spec.motor.time+.1);
  for(const k of [0,1]){
   const side=s.sides[k];
   side.sup=spec.tank.price;side.fuel=spec.tank.fuel-1;
   assert.ok(!train(s,k,'tank'));
   side.fuel++;assert.ok(train(s,k,'tank'));
   assert.equal(side.sup+side.fuel,0)
  }
  run(s,spec.tank.time+.1);
  for(const k of [0,1])assert.ok(army(s,k).some(a=>a.kind==='tank'))
 }
});
test('Rich opponents cannot exceed the force and armor limits by queuing purchases',()=>{
 for(let [level,limit,tanks] of [[0,12,1],[1,14,2],[2,16,3]]){
  let s=create(level);s.aiOrders=s.aiBuy=Infinity;
  let peak=0;
  for(let i=0;i<100;i++){
   s.sides[1].sup=s.sides[1].fuel=5000;
   for(let j=0;j<5;j++)purchase(s);
   let reserved=army(s,1).concat(bases(s,1).flatMap(b=>b.queue.filter(q=>!spec[q.kind].tech)));
   peak=Math.max(peak,reserved.length);
   assert.ok(reserved.length<=limit);
   assert.ok(reserved.filter(u=>u.kind==='tank').length<=tanks);
   run(s,2)
  }
  assert.equal(peak,limit)
 }
});
test('Incoming damage changes for friendly units on the two new levels only',()=>{
 let damage=[];
 for(let k of [-2,-1,0,1,2]){
  let s=create(k),a=s.men[0];s.shells.push({x:a.x,z:a.z,u:army(s,1)[0],left:0});
  a.hp=a.max=400;run(s,.05);damage.push(Math.round((400-a.hp)*100)/100)
 }
 assert.deepEqual(damage,[74.25,99,165,165,165])
});
test('Both assisted Frontline starts deploy a smaller patrol, leaving the two wings available for map orders',()=>{
 for(let level of [-2,-1]){
  let s=create(level);s.controlled=forwardStart(s);
  assert.equal(army(s,1).filter(a=>a.order).length,s.rules.center);
  for(let k of [0,1])assert.ok(army(s,k).filter(a=>laneOf(a)!==1).every(a=>!a.order));
  assert.equal(selectable(s).filter(a=>laneOf(a)===1).length,4)
 }
});
test('Enemy builds during the grace period, deploys on time, and respects its production limits',()=>{
 for(let k of [-2,-1]){
  let s=create(k),delay=s.aiOrders;
  run(s,delay-.2);
  assert.ok(army(s,1).every(a=>!a.order));assert.ok(s.sides[1].built>0);
  run(s,.45);assert.ok(s.advanceStarted);assert.ok(army(s,1).some(a=>a.order));
  for(let i=0;i<400&&!s.over;i++){
   run(s,.5);
   let units=army(s,1);assert.ok(units.length<=s.rules.limit);
   assert.ok(units.filter(a=>a.kind==='tank').length<=(k===-1?1:0));
   assert.equal(s.sides[1].radio,false);
   assert.ok(s.sides[1].sup>=0&&s.sides[1].fuel>=0)
  }
 }
});
test('A beginner can win Training using only three orders from first person',()=>{
 let s=create(-2);s.controlled=forwardStart(s);run(s,20);
 for(let [j,p] of s.major.entries())sendTeam(s,selectable(s).filter(a=>laneOf(a)===j),p);
 run(s,305);
 assert.equal(s.over?.winner,0);assert.ok(s.controlled.hp>0)
});

test('Standard commanders concentrate attacks, protect a lead, and react to contested sectors',()=>{
 const s=create(1),team=army(s,1);s.t=320;
 plan(s);
 const counts=s.major.map(p=>team.filter(a=>a.order?.objective===p).length);
 assert.equal(counts.filter(n=>n>=4).length,2);
 assert.ok(team.every(a=>a.order?.target!==hq(s,0)));
 s.major[0].owner=s.major[1].owner=1;
 plan(s);
 for(const p of s.major.slice(0,2))assert.ok(team.filter(a=>a.order?.objective===p&&a.order.mission==='defend').length>=2);
 assert.ok(team.some(a=>a.order?.target===hq(s,0)));
 s.major[1].contested=true;plan(s);
 assert.ok(team.every(a=>a.order?.target!==hq(s,0)));
 assert.ok(team.filter(a=>a.order?.objective===s.major[1]).length>=3)
});
test('Commander respects manual orders and sends covered casualties home to recover',()=>{
 const s=create(),[a,b,c]=army(s,1);s.t=100;
 a.hp=15;b.humanOrder=true;c.pilot=7;
 plan(s);
 assert.equal(a.order.mission,'retreat');assert.equal(b.order,null);assert.equal(c.order,null);
 const retreat=a.order;plan(s);assert.equal(a.order,retreat)
});
test('Regular Frontline does not leave successive enemy infantry unable to shoot for several seconds',()=>{
 for(const map of ['saire','ridge','pass','canal']){
  const s=create(1,79,0,false,map);forwardStart(s);
  assert.ok(army(s,1).slice(0,4).every(a=>a.cd>.4&&a.cd<1))
 }
});
