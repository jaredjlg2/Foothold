import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Teams} from '../teams.js';
import {army,create,hq,trace} from '../sim.js';
import {inAura} from '../squad.js';
import {Match} from '../match.js';
import {receive} from '../netstate.js';
const duel=(n=1,front=true,bots=[],level=-2)=>new Match(level,front,Array.from({length:n*2},(_,i)=>({side:i%2,id:i+1})),bots);
const run=(m,t)=>{for(let i=0;i<Math.ceil(t*30);i++)m.step(1/30)};
const client=(f,id)=>{let s=create(f.level);s.client=s.online=true;s.controlled=receive(s,JSON.parse(JSON.stringify(f)),id).unit;return s};
test('Guests pick their own team, only the host can move others, add AI or change presets',()=>{
 let t=new Teams();for(let id of [1,2,3,4])assert.ok(t.join({id}));
 assert.deepEqual([t.count(0),t.count(1)],[4,1]);
 assert.equal(t.edit(2,1,{op:'team',side:1,id:3}),false);
 assert.ok(t.edit(2,1,{op:'team',side:1}));assert.equal(t.bots.length,0);
 for(let op of ['split','coop','addAI','swap'])assert.equal(t.edit(2,1,{op,side:0}),false);
 assert.ok(t.edit(1,1,{op:'split'}));assert.deepEqual([t.count(0),t.count(1)],[2,2]);
 for(let side of [0,1,0,1])assert.ok(t.edit(1,1,{op:'addAI',side}));
 assert.equal(t.all.length,8);assert.ok(!t.edit(1,1,{op:'addAI',side:0}));
 assert.ok(!t.edit(1,1,{op:'team',side:1}));assert.ok(t.edit(1,1,{op:'swap',a:1,b:2}));
 assert.equal(t.people.get(1).side,1);assert.equal(t.people.get(2).side,0);
 assert.ok(t.edit(1,1,{op:'removeAI',id:t.bots[0].id}));assert.equal(t.bots.length,3);
 assert.ok(t.edit(1,1,{op:'coop'}));assert.equal(t.count(0),4);assert.equal(t.count(1),1);
 assert.ok(t.edit(1,1,{op:'removeAI',id:t.bots[0].id}));assert.equal(t.ready,false)
});
test('1v1, 2v2, 3v3 and 4v4 use even forces and reserve unique soldiers on both teams',()=>{
 for(let n=1;n<=4;n++){
  let m=duel(n),s=m.s;
  assert.equal(m.players.size,2*n);assert.equal(new Set([...m.players.values()].map(p=>p.unit)).size,2*n);
  for(let k of [0,1]){
   assert.equal(army(s,k).length,11);assert.equal(s.sides[k].sup,290);assert.equal(s.sides[k].fuel,52);
   let u=army(s,k)[n-1],hit=trace(s,u,u.angle,u.pitch);
   assert.equal(hit.target,army(s,1-k)[n-1]);assert.equal(hit.head,false)
  }
  assert.equal(s.level,1);assert.equal(m.bots.length,0)
 }
});
test('No strategic AI or spending on a human-only team. North gets its own HQ and order roster.',()=>{
 let m=duel(1,false);run(m,24);
 assert.equal(m.s.bases.length,2);assert.ok(m.s.men.every(a=>!a.order&&!a.bot));
 let blue=army(m.s,0)[0],red=army(m.s,1)[0];
 m.action(2,{op:'take',unit:blue.id,rev:1});assert.equal(m.players.get(2).unit,null);
 m.action(2,{op:'order',ids:[blue.id,red.id],x:0,z:0});
 assert.equal(blue.order,null);assert.equal(red.order.z,0);
 m.action(2,{op:'train',kind:'rifle'});m.action(2,{op:'build',kind:'supply',x:17,z:-157});
 let [south,north]=m.frames();
 assert.ok(north.bases.some(b=>b.side===0&&b.kind==='supply'&&b.z<0));
 assert.equal(hq(m.s,1).queue.length,1);assert.equal(hq(m.s,0).queue.length,0);
 assert.ok(!south.bases.find(b=>b.z<0&&b.kind==='hq').queue.length);
 assert.equal(client(south,1).men.find(a=>a.id===red.id).order,null);
 assert.ok(client(north,2).men.find(a=>a.id===red.id).order);
 assert.equal(hq(client(north,2),0).z,-161);assert.equal(hq(client(south,1),0).z,161)
});
test('North infantry orders and suppression affect only the appropriate team',()=>{
 let m=duel(),s=m.s,u=m.players.get(2).unit;
 let res=m.action(2,{op:'squad',unit:u.id,order:'focus',angle:u.angle,pitch:u.pitch});
 assert.match(res,/Focus fire/);
 assert.equal(m.players.get(2).last.mark.target.side,0);
 assert.ok(m.players.get(2).last.team.every(a=>a.side===1&&!a.pilot));
 assert.ok(army(s,0).every(a=>!a.task));
 let ally=army(s,1)[2],enemy=army(s,0)[2];m.players.get(1).unit.z=100;
 assert.ok(inAura(s,ally));assert.equal(inAura(s,enemy),false);
 m.action(2,{op:'squad',unit:u.id,order:'suppress',angle:u.angle,pitch:u.pitch});
 run(m,.5);assert.ok(army(s,1).every(a=>a.suppressed<=0));
 assert.ok(army(s,0).some(a=>a.suppressed>0))
});
test('An opposing player kill produces team-specific XP, shock, private feedback and return to command',()=>{
 for(let k of [0,1]){
  let m=duel(),s=m.s,v=m.players.get(2-k).unit,by=m.players.get(k+1).unit;
  v.hp=1;s.shells.push({x:v.x,z:v.z,left:0,u:by});
  run(m,.04);assert.equal(s.leads[k].xp,1);assert.equal(s.leads[k].shock,0);
  assert.ok(s.leads[1-k].shock>0);assert.equal(m.players.get(2-k).unit,null);
  assert.notEqual(m.players.get(2-k).unit,v);
  let f=m.frames();
  assert.ok(f[k].events.some(e=>e.type==='hit'&&e.kill));assert.ok(!f[1-k].events.some(e=>e.type==='hit'));
  const hurt=f[1-k].events.find(e=>e.type==='hurt');
  assert.equal(hurt.victim,v.id);assert.equal(hurt.audience,2-k);
  assert.ok(Number.isFinite(hurt.bearing));
  assert.ok(f[1-k].events.some(e=>e.type==='down'&&e.audience===2-k&&e.direct));
  assert.ok(!f[k].events.some(e=>e.type==='down'));
  assert.ok(!f[k].events.some(e=>e.type==='hurt'))
 }
});
test('Bot commanders act on either side and leave human orders and occupied soldiers alone',()=>{
 let bots=[{id:9,side:0},{id:10,side:0},{id:11,side:1}],m=duel(1,false,bots),s=m.s;
 let a=army(s,0).find(a=>a.bot),b=army(s,1).find(a=>a.bot);
 m.action(1,{op:'order',ids:[a.id],x:31,z:100});
 m.action(2,{op:'take',unit:b.id,rev:1});
 run(m,9);
 assert.equal(a.bot,0);assert.equal(b.bot,0);assert.equal(a.order.x,31);assert.equal(b.pilot,2);
 assert.ok(!b.order);
 for(let bot of bots)assert.ok(army(s,bot.side).some(a=>a.bot===bot.id&&a.order));
 for(let side of s.sides){assert.ok(side.built>0);assert.ok(side.sup>=65)}
 let northOnly=duel(1,false,[{id:10,side:1}]);run(northOnly,10);
 assert.equal(northOnly.s.sides[0].built,0);assert.ok(army(northOnly.s,0).every(a=>!a.order));
 assert.ok(northOnly.s.sides[1].built>0)
});
test('Recruit grace period follows the human team in co-op and stays out of versus',()=>{
 for(let side of [0,1]){
  const m=new Match(0,false,[{id:1,side},{id:2,side}],[{id:9,side:1-side}]);
  const enemy=()=>army(m.s,1-side);
  run(m,23);assert.ok(enemy().every(u=>!u.order));assert.ok(!m.s.advanceStarted);
  run(m,2);assert.ok(m.s.advanceStarted);assert.ok(enemy().some(u=>u.order));
  assert.ok(!enemy().find(u=>u.kind==='tank').order);
 }
 const match=duel(1,false,[{id:9,side:0},{id:10,side:1}],0);
 assert.ok(match.s.versus);
 assert.deepEqual(match.bots.map(bot=>bot.orders),[4,4]);
 run(match,5);assert.ok(!match.s.advanceStarted)
});
test('North can play assisted co-op against South without giving the AI the human bonus',()=>{
 let m=new Match(-2,false,[{id:1,side:1}],[{id:9,side:0}]),s=m.s;
 assert.equal(army(s,1).length,11);assert.equal(army(s,0).length,6);
 assert.equal(s.sides[1].sup,510);assert.equal(s.sides[0].sup,290);
 run(m,4);assert.ok(s.sides[0].built);assert.ok(army(s,0).every(a=>!a.order));
 run(m,87);assert.ok(army(s,0).some(a=>a.order))
});
test('Both sides agree on a North victory, including ownership, victory points and capture progress',()=>{
 let m=duel(1,false),s=m.s;
 s.major.forEach((p,i)=>{let a=army(s,1)[i];a.x=p.x;a.z=p.z});
 run(m,246);let frames=m.frames();
 for(let k of [0,1]){
  let view=client(frames[k],k+1);assert.equal(view.over.winner,1-k);
  assert.ok(view.major.every(p=>p.owner===1-k&&p.value===(k?1:-1)));
  assert.equal(view.captures,k?3:0);assert.equal(view.sides[1-k].tickets,720);assert.equal(view.sides[k].tickets,0)
 }
})
