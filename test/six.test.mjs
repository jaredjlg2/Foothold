import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../match.js';
import {Teams} from '../teams.js';
import * as M from '../sim.js';
import {starts,spoke,relativeSide,sixRadius} from '../six.js';
import {scoreMarkup} from '../scoreboard.js';
import {receive} from '../netstate.js';
import {route} from '../navigation.js';

const roster=Array.from({length:6},(_,side)=>({side,id:1+side,name:'Commander '+side}));
function free(){return new Match(1,false,roster,[],'six')}
function advance(m,t){
 for(let i=0;i<Math.ceil(t*32)&&!m.s.over;i++){m.step(1/32);m.s.events.length=0}
}
test('Six Roads has six independent posts, replaceable fill-ins and no seventh seat',()=>{
 const t=new Teams();t.join({id:1});assert.ok(t.freeForAll(true));
 assert.equal(t.open,5);assert.equal(t.ready,false);assert.ok(t.edit(1,1,{op:'fill'}));
 assert.equal(t.ready,true);assert.equal(t.open,5);
 for(let id=2;id<=6;id++)assert.ok(t.join({id}));
 assert.ok(!t.join({id:7}));assert.equal(t.open,0);
 assert.equal(t.bots.length,0);assert.equal(new Set(t.humans.map(p=>p.side)).size,6);
 for(const op of ['team','split','coop','trios'])assert.ok(!t.edit(1,1,{op,side:1,enabled:true}));
 assert.ok(t.freeForAll(false));assert.equal(t.count(0),3);assert.equal(t.count(1),3);
 assert.ok(t.join({id:7}));assert.equal(t.freeForAll(true),false);assert.equal(t.ffa,false)
});
test('All six starting forces have clear spawns, a route to their depot and identical resources',()=>{
 const {s}=free();
 assert.equal(s.map,'six');assert.equal(s.men.length,36);assert.equal(s.bases.length,6);
 for(const {side:k} of roster){
  assert.equal(s.sides[k].sup,290);assert.equal(s.sides[k].fuel,52);
  assert.equal(M.dist(starts[k],M.hq(s,k)),0);
  const units=M.army(s,k);
  for(const u of units){
   assert.ok(!s.blocks.some(o=>M.inside(u.x,u.z,o,u.r)));
   assert.ok(!s.men.some(v=>v!==u&&M.dist(u,v)<u.r+v.r))
  }
  const tank={...units.at(-1),kind:'tank',r:M.spec.tank.r},p=s.points[k+3];
  assert.ok(M.dist(route(s,tank,p).at(-1),p)<3);
  for(const flag of s.major)assert.ok(M.dist(route(s,tank,flag).at(-1),flag)<5)
 }
});
test('Each player can take only their own units. Commands, budgets and intel stay private',()=>{
 const m=free(),s=m.s;
 for(const {side:k,id} of roster){
  const [own,runner]=M.army(s,k),other=M.army(s,(k+1)%6)[0];
  m.action(id,{op:'take',unit:other.id,rev:1});assert.equal(m.players.get(id).unit,null);
  m.action(id,{op:'take',unit:own.id,rev:2});assert.equal(m.players.get(id).unit,own);
  m.action(id,{op:'order',ids:[runner.id,other.id],x:2,z:3,target:other.id});
  assert.equal(runner.order.target,other);assert.equal(other.order,null);
  s.intel[k].push({id:k,until:8});
  const goal=spoke(k,sixRadius-1,15);
  assert.match(m.action(id,{op:'build',kind:'bunker',...goal,facing:k%4}),/soldier/);
  assert.equal(s.sides[k].sup,290);
  Object.assign(runner,spoke(k,sixRadius-7,15));
  assert.match(m.action(id,{op:'build',kind:'bunker',...goal,facing:k%4}),/construction/);
  assert.equal(s.sides[k].sup,210)
 }
 const frames=m.frames();
 for(const {id,side:k} of roster){
  const f=frames[k],c=M.create(1,79,0,false,'six');
  const self=receive(c,JSON.parse(JSON.stringify(f)),id).unit;
  assert.equal(self.side,0);assert.equal(c.sides[0].sup,210);
  assert.ok(c.sides.slice(1).every(a=>a.sup==null));
  assert.equal(f.intel.length,1);assert.equal(f.intel[0].id,k);
  assert.equal(c.men.filter(u=>u.order).length,1);assert.ok(c.men.find(u=>u.order).order.target.side>0);
  for(const {side:j} of roster){
   const seat=relativeSide(j,k,6);
   assert.equal(M.dist(M.hq(c,seat),starts[j]),0);
   const nest=M.bases(c,seat,'bunker')[0];assert.equal(nest.facing,j%4);
   assert.equal(nest.w,j%2?4:4.8)
  }
 }
});
test('Three armies contest without pooling capture strength. Recapture must neutralize first',()=>{
 const m=free(),s=m.s,p=s.major[0];s.men=[];
 const spawn=k=>M.spawn(s,k,'rifle',p.x,p.z);let u=spawn(5);
 advance(m,5);assert.equal(p.owner,5);assert.equal(s.teamCaptures[5],1);
 const a=spawn(2),b=spawn(4);
 for(const v of s.men){v.cd=100;v.meleeWait=100}
 advance(m,1);assert.equal(p.contested,true);assert.equal(p.owner,5);
 s.men=[a];advance(m,5);assert.equal(p.owner,-1);assert.equal(p.claim,2);
 advance(m,5);assert.equal(p.owner,2);assert.equal(s.scores.report(s).teams[2].caps,1);
 assert.equal(m.frame(2).points[0][0],0);assert.equal(m.frame(5).points[0][1],-1)
});
test('HQ destruction eliminates one commander. Spectators cannot build, win or control survivors',()=>{
 const m=free(),s=m.s;
 s.men=[];s.props=[];s.ground=()=>0;M.refresh(s);
 const h=M.hq(s,4),shooter=M.spawn(s,2,'tank',h.x,h.z+16);
 const last=M.spawn(s,4,'rifle',h.x+10,h.z);
 m.action(5,{op:'take',unit:last.id,rev:1});
 h.hp=1;shooter.cd=0;
 assert.ok(M.shoot(s,shooter,0,-.03,true));advance(m,.05);
 assert.equal(s.sides[4].out,true);assert.equal(s.over,null);assert.equal(m.players.get(5).unit,null);
 assert.equal(M.army(s,4).length,0);assert.equal(M.bases(s,4).length,0);
 const before=s.sides[4].sup;
 m.action(5,{op:'build',kind:'bunker',x:h.x+11,z:h.z,facing:0});
 assert.equal(s.sides[4].sup,before);
 for(const k of [0,1,3,5])M.eliminate(s,k);
 assert.equal(s.over.winner,2);
 const frames=m.frames();
 for(const {side:k} of roster)assert.equal(frames[k].over.winner,relativeSide(2,k,6));
 const html=scoreMarkup(s.scores.report(s),3,2,true);
 assert.equal((html.match(/data-stat="troops"/g)||[]).length,7);
 assert.match(html,/1 HQ/);assert.match(html,/OUT/)
});
test('Controlling all sectors in a six-way match drains all five opponents at triple speed',()=>{
 const m=free(),s=m.s;s.men=[];
 for(const p of s.major)M.spawn(s,3,'rifle',p.x,p.z);
 advance(m,244);assert.equal(s.over,null);assert.ok(s.sides[5].tickets<3);advance(m,2);assert.equal(s.over.winner,3);assert.equal(s.sides[3].tickets,720)
});
test('Five AI build independently, give orders and take their local depots',()=>{
 const m=new Match(0,true,[roster[0]],roster.slice(1).map(p=>({...p,id:p.id+7})),'six');
 assert.ok(!m.front);advance(m,24);
 for(let k=1;k<6;k++){
  assert.ok(m.s.sides[k].built>=1);assert.ok(M.army(m.s,k).some(u=>u.bot));
  assert.equal(m.s.points[k+3].owner,k)
 }
 assert.ok(M.army(m.s,0).every(u=>!u.bot&&!u.order))
});
for(let count=2;count<=6;count++)test(count+' human commanders can launch Six Roads without fillers',()=>{
 const t=new Teams();t.join({id:1});t.freeForAll(true);assert.equal(t.ready,false);
 for(let id=2;id<=count;id++)assert.ok(t.join({id}));
 assert.equal(t.bots.length,0);assert.equal(t.ready,true);assert.equal(t.open,6-count);
 const occupied=new Set(t.humans.map(p=>p.side));assert.equal(occupied.size,count);
 if(count===2)assert.ok(occupied.has(3));
 if(count===4)for(const k of occupied)assert.ok(occupied.has((k+3)%6));
 const m=new Match(1,false,t.humans,t.bots,'six'),s=m.s;
 assert.equal(s.X,480);assert.equal(s.Z,560);assert.equal(s.bases.length,count);
 assert.equal(s.men.length,count*6);assert.equal(m.bots.length,0);
 const frames=m.frames();
 for(let k=0;k<6;k++){
  const hq=M.hq(s,k);assert.equal(!!hq,occupied.has(k));
  if(!hq){assert.ok(s.sides[k].empty&&s.sides[k].out);assert.equal(frames[k],null);continue}
  assert.ok(Math.abs(Math.hypot(hq.x,hq.z)-435)<.01);
  const f=frames[k];assert.equal(f.sides.filter(a=>!a.empty).length,count);
  assert.equal(f.men.filter(a=>!a[2]).length,6);
  assert.equal(f.bases.filter(a=>!a.side).length,1);
  assert.equal(s.scores.report(s).players.length,count)
 }
 for(const p of s.major)p.owner=0;
 M.victory(s,239);assert.equal(s.over,null);M.victory(s,1);assert.equal(s.over.winner,0)
});
test('Optional AI can fill a ready room, or leave unused posts vacant. Last HQ wins.',()=>{
 const t=new Teams();t.join({id:1});t.freeForAll(true);t.join({id:2});
 assert.ok(t.edit(1,1,{op:'addAI',side:5}));assert.ok(t.ready);
 const m=new Match(1,false,t.humans,t.bots,'six');
 assert.equal(m.s.bases.length,3);assert.equal(m.bots.length,1);
 m.remove(1);assert.equal(m.s.over,null);
 M.eliminate(m.s,5);assert.equal(m.s.over.winner,3);
 assert.ok(t.edit(1,1,{op:'fill'}));assert.equal(t.bots.length,4)
});

for(const map of ['fort','delta','crown','estuary']){
 const ffa=map==='crown'||map==='estuary';
 test(map+' has dry starts, reachable resources and comparable opening routes',()=>{
  const s=M.create(1,79,0,true,map);
  assert.equal(s.map,map);assert.equal(s.ffa,ffa);
  assert.equal(s.major.length,3);assert.equal(s.sides.length,ffa?6:2);
  assert.ok(s.biome.rivers.length>=2);
  assert.deepEqual(new Set([...s.biome.fields.values()].map(f=>f.type)),new Set(['plain','reeds','grass']));
  for(const u of s.men){
   assert.ok(!s.blocks.some(b=>M.inside(u.x,u.z,b,u.r)),u.id+' blocked');
   assert.ok(!s.biome.water(u.x,u.z)?.depth)
  }
  for(const kind of ['rifle','tank']){
   const open=s.sides.map((side,k)=>{
    const troops=M.army(s,k);
    assert.ok(!troops.some(a=>a.kind==='tank'));
    const u=kind==='tank'?{...troops[ffa?5:4],kind,r:M.spec.tank.r}:troops[0];
    assert.deepEqual([side.sup,side.fuel,side.tickets],[290,52,720]);
    const lengths=s.points.map(p=>{
     let len=0,last=u;
     for(const q of route(s,u,p)){len+=M.dist(last,q);last=q}
     assert.ok(M.dist(last,p)<5,map+' '+kind+' cannot reach '+p.name);
     return len
    });
    if(ffa){
     assert.ok(Math.abs(M.dist(M.hq(s,k),s.points[3+k])-48)<.01);
     assert.ok(Math.abs(M.dist(M.hq(s,k),s.points[9+k])-M.dist(M.hq(s,0),s.points[9]))<.01)
    }
    return Math.min(...lengths.slice(0,3))
   });
   assert.ok(Math.max(...open)/Math.min(...open)<1.05,kind+' route lengths '+open)
  }
 });
 test(map+' starts in the selected mode and preserves the map through multiplayer snapshots',()=>{
  const players=ffa?[roster[0],roster[3]]:roster.slice(0,2);
  const m=new Match(1,true,players,[],map),s=m.s;
  assert.equal(m.front,!ffa);assert.equal(s.map,map);
  assert.equal(s.sides.filter(a=>!a.out).length,2);
  for(const u of s.men)assert.ok(!s.blocks.some(b=>M.inside(u.x,u.z,b,u.r)));
  if(!ffa)assert.ok(!M.sight(s,M.army(s,0)[0],M.army(s,1)[0]));
  const p=players[1],client=M.create(1,79,0,false,map);
  receive(client,m.frame(p.side),p.id);
  assert.equal(client.map,map);assert.equal(client.men.length,s.men.length);
  assert.equal(M.hq(client,0).x,M.hq(s,p.side).x)
 })
}
test('solo free-for-all gives every rival its own economy, command and score',()=>{
 const s=M.create(1,79,0,false,'crown');
 for(let j=0;j<13*32;j++)M.tick(s,1/32);
 for(let k=1;k<6;k++){
  assert.ok(s.sides[k].built>0);
  assert.ok(M.army(s,k).some(a=>a.order));
  assert.equal(s.scores.owner(M.army(s,k)[0]).side,k)
 }
 assert.equal(s.scores.report(s).players.length,6);
 assert.ok(M.army(s,0).every(a=>!a.order))
});
