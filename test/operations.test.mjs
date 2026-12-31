import {layout,roomAt} from '../interiors.js';
import {look,drive,readyHands} from '../combat.js';
import {boardTeam,loadCount,unload} from '../transport.js';
import {useBlood} from '../engine.js';
import {terrainAt,paceAt,concealment,hiddenByGrass} from '../biomes.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../sim.js';
import {route,refresh} from '../navigation.js';
import {fieldScale,worldPoint,sendTeam} from '../maporders.js';
import {issueCommand,trainingSite} from '../commander-orders.js';
import {Match} from '../match.js';
import {receive} from '../netstate.js';

const duel=()=>new Match(1,false,[{id:1,side:0},{id:2,side:1}],[],'pass');
function quiet(){
 const s=M.create();s.men=[];s.props=[];s.ground=()=>0;s.aiBuy=s.aiOrders=Infinity;refresh(s);return s
}
function advance(s,seconds){for(let i=0;i<seconds*32;i++)M.tick(s,1/32)}
test('Only uncontested majorities drain points. Swings never restore points',()=>{
 const s=M.create(1,79,0,true,'canal');
 const points=()=>s.sides.map(a=>a.tickets);
 for(const p of s.points)p.owner=0;
 s.major[2].owner=1;
 M.victory(s,33);assert.deepEqual(points(),[720,687]);
 s.major[1].contested=true;M.victory(s,77);assert.deepEqual(points(),[720,687]);
 s.major[1].contested=false;s.major[1].owner=1;
 M.victory(s,6);assert.deepEqual(points(),[714,687]);
 s.major[0].owner=1;M.victory(s,237);assert.deepEqual(points(),[3,687]);assert.equal(s.over,null);
 M.victory(s,1);assert.deepEqual(points(),[0,687]);assert.equal(s.over.winner,1)
});
test('Allow tanks applies to all armies and production on every map',()=>{
for(const map of ['saire','ridge','canal','pass','six']){
 for(const tanks of [true,false]){
 const m=new Match(1,true,[{id:1,side:0},{id:2,side:1}],[],map,false,tanks);
 const s=m.s;
 assert.equal(s.men.filter(u=>u.kind==='tank').length,0);
 if(!tanks){
 for(const k of ['tank','ap','skirts','motor'])assert.equal(M.reason(s,0,k),'Tanks disabled');
 s.t=200;s.sides[1].sup=s.sides[1].fuel=5000;
 for(let j=0;j<13;j++)M.purchase(s,1,2);
 assert.ok(!s.bases.some(b=>b.kind==='motor'||b.queue.some(a=>a.kind==='tank')));
 assert.ok(s.bases.some(b=>b.side===1&&b.queue.length));
 }
 m.step(1/32);m.frames()
 }
 }
});
test('A Six Roads majority drains all five rivals, eliminates only those out of points',()=>{
 const s=M.create(1,79,0,true,'six');
 s.major[0].owner=s.major[2].owner=3;s.sides[4].tickets=1;
 M.victory(s,1);assert.equal(s.over,null);assert.ok(s.sides[4].out);
 assert.deepEqual(s.sides.map(a=>a.tickets),[719,719,719,720,0,719]);
 s.major[1].owner=3;M.victory(s,240);assert.equal(s.over.winner,3)
});
for(const map of ['pass','canal','six'])test(map+' has clear starts, reachable sectors and correctly scaled map orders',()=>{
 const s=M.create(1,79,0,true,map);
 assert.ok(s.X>=240&&s.Z>=280);assert.equal(s.points.length,map==='six'?27:17);
 const scale=fieldScale(s);
 assert.ok(M.dist(worldPoint({x:s.X*scale,y:-s.Z*scale},s),{x:s.X,z:-s.Z})<1e-6);
 const armor=s.sides.map((_,k)=>({...M.army(s,k)[s.ffa?5:4],kind:'tank',r:M.spec.tank.r}));
 for(const u of [...s.men,...armor]){
  assert.ok(!s.blocks.some(o=>M.inside(u.x,u.z,o,u.r)));
  if(u.kind==='tank'||u.kind==='sniper')for(const p of s.points)
   assert.ok(M.dist(route(s,u,p).at(-1),p)<5,map+' '+u.side+' '+u.kind+' '+p.name);
 }
});
test('Move passes an enemy without shooting, attack-move stops to fight at the next leg',()=>{
 const s=quiet(),u=M.spawn(s,0,'rifle',0,20),v=M.spawn(s,1,'rifle',7,15);
 v.cd=v.meleeWait=100;
 sendTeam(s,[u],{x:0,z:0},{fast:true,target:v});
 sendTeam(s,[u],{x:0,z:-20},{append:true});
 assert.equal(u.order.target,null);
 advance(s,3);assert.ok(u.z<15&&u.order.move);assert.equal(u.ammo,M.spec.rifle.clip);
 advance(s,5);assert.ok(!u.order.move&&u.z>-2);assert.ok(u.ammo<M.spec.rifle.clip)
});
test('Multiplayer accepts orders outside the original map, limits the queue, hides enemy paths and clears on halt',()=>{
 const m=duel(),u=m.s.men[0];
 const put=i=>m.action(1,{op:'order',ids:[u.id],x:180+i,z:205,fast:i%2===0,append:true});
 for(let i=0;i<12;i++)assert.equal(put(i),undefined);
 assert.match(put(12),/full/);
 for(let side=0;side<=1;side++){
  const c=M.create(1,79,0,true,'pass');receive(c,m.frame(side),side+1);
  const a=c.men.find(a=>a.id===u.id);
  if(side){assert.ok(!a.order);continue}
  assert.equal(a.order.next.length,11);assert.ok(a.order.move&&!a.order.next[0].move);
  assert.equal(a.order.next.at(-1).x,191)
 }
 m.action(1,{op:'order',ids:[u.id],halt:true});assert.equal(u.order,null)
});
test('One team purchase covers every eligible soldier, including occupied units and future spawns',()=>{
 const m=new Match(1,false,[{id:1,side:0},{id:2,side:1},{id:3,side:1}],[],'pass');
 const s=m.s,a=s.sides[1],team=M.army(s,1),enemy=M.army(s,0)[0];
 const u=team[0],other=team[1];
 m.action(3,{op:'take',unit:u.id,rev:1});assert.equal(u.pilot,3);
 // Older clients may send a selection. It cannot restrict or redirect the purchase.
 m.action(2,{op:'equip',kind:'atKit',ids:[other.id,enemy.id,other.id]});
 for(const soldier of team)assert.equal(soldier.kit,['rifle','assault'].includes(soldier.kind)?'atKit':undefined);
 assert.ok(!enemy.kit);assert.equal(s.sides[0].sup,290);
 assert.match(m.action(3,{op:'equip',kind:'atKit'}),/already active/i);
 assert.match(m.action(2,{op:'equip',kind:'fragKit'}),/already chosen/i);
 assert.equal(a.sup,235);assert.equal(a.fuel,43);
 assert.equal(M.spawn(s,1,'assault',0,120).kit,'atKit');
 assert.ok(!M.spawn(s,1,'tank',0,125).kit);
 m.action(3,{op:'equip',kind:'medic'});
 assert.equal(u.kit,'atKit');assert.ok(M.hasDressings(s,u));
 const c=M.create(1,79,0,true,'pass'),{unit}=receive(c,JSON.parse(JSON.stringify(m.frame(1))),3);
 assert.ok(M.kitOffer(c,0,'atKit').active&&M.kitOffer(c,0,'medic').active);
 assert.equal(unit.id,u.id);assert.equal(unit.kit,'atKit');assert.ok(M.hasDressings(c,unit));
 assert.equal(m.frame(0).sides[1].kits,undefined);
 assert.equal(a.sup,203);assert.equal(a.fuel,43)
});
test('Kits persist through losses, truck rides and recruitment, regardless of purchase order',()=>{
 const s=quiet(),a=s.sides[0],truck=M.spawn(s,0,'transport',0,20);
 const rider=M.spawn(s,0,'rifle',0,22);
 boardTeam(s,0,truck,[rider]);advance(s,.2);assert.equal(loadCount(truck),1);
 const {sup,fuel}=a;
 M.equip(s,0,'medic');M.equip(s,0,'fragKit');M.equip(s,0,'piercer');
 unload(s,truck);assert.equal(rider.kit,'fragKit');assert.ok(M.hasDressings(s,rider));
 assert.ok(!truck.kit&&!M.hasDressings(s,truck));
 assert.equal(a.sup,sup-32-40-52);assert.equal(a.fuel,fuel-4-12);
 s.men=[];
 const bazooka=M.spawn(s,0,'rocket',0,15);bazooka.hp=40;
 assert.equal(bazooka.kit,'piercer');advance(s,5);assert.equal(bazooka.hp,48);
 for(const kind of ['mg','engineer','sniper'])assert.equal(M.spawn(s,0,kind,30,30).kit,'medic');
 assert.ok(M.train(s,0,'rifle'));advance(s,6);
 const recruit=M.army(s,0).find(u=>u.kind==='rifle');
 assert.equal(recruit.kit,'fragKit');assert.ok(M.hasDressings(s,recruit))
});
test('Invalid, unaffordable and disabled kits never charge or unlock',()=>{
 const m=duel(),s=m.s,a=s.sides[0],buy=kind=>m.action(1,{op:'equip',kind});
 a.sup=31;a.fuel=0;
 assert.match(buy('medic'),/supplies/);assert.equal(a.sup,31);
 a.sup=100;assert.match(buy('fragKit'),/fuel/);
 a.fuel=30;s.tanks=false;
 for(const kind of ['atKit','piercer'])assert.equal(buy(kind),'Tanks disabled');
 for(const kind of ['toString','__proto__','unknown'])assert.equal(buy(kind),'Unavailable');
 assert.deepEqual(a.kits,[]);assert.equal(a.sup,100);assert.equal(a.fuel,30);
 assert.ok(s.men.every(u=>!u.kit))
});
test('Anti-tank grenade damages armor and slows the tank for four seconds',()=>{
 const s=quiet(),u=M.spawn(s,0,'rifle',0,18),v=M.spawn(s,1,'tank',0,0);
 v.cd=v.coax=999;M.equip(s,0,'atKit');s.controlled=u;
 assert.ok(M.grenade(s,u,0,0));assert.equal(u.grenade,16);
 advance(s,1.55);assert.ok(v.hp<v.max-160);assert.ok(v.disabledUntil-s.t>3.85);
 advance(s,4);assert.ok(v.disabledUntil<s.t)
});
test('Grenadiers throw autonomously, HEAT improves armor damage and dressings accelerate recovery',()=>{
 const s=quiet(),u=M.spawn(s,0,'assault',0,18),v=M.spawn(s,1,'rifle',0,0);
 v.cd=100;M.equip(s,0,'fragKit');advance(s,1);assert.ok(u.grenade>6&&u.grenade<=8);
 assert.equal(s.shells[0]?.kit,'fragKit');
 const r=M.spawn(s,0,'rocket',15,20),t=M.spawn(s,1,'tank',15,5);
 const base=M.armorMultiplier(s,t,r);M.equip(s,0,'piercer');
 assert.ok(Math.abs(M.armorMultiplier(s,t,r)/base-1.25)<1e-6);
 const c=quiet(),med=M.spawn(c,0,'sniper',0,15);med.hp=40;
 M.equip(c,0,'medic');advance(c,5);assert.equal(med.hp,48)
});
test('A tank can queue supply captures without leaving before a flag flips',()=>{
 const s=quiet(),tank=M.spawn(s,0,'tank',0,22);
 const [a,b]=s.points.filter(p=>p.aux);Object.assign(a,{x:0,z:0});Object.assign(b,{x:22,z:0});
 s.points=[a,b];s.major=[];
 sendTeam(s,[tank],a);sendTeam(s,[tank],b,{append:true});
 advance(s,6);assert.equal(a.owner,-1);assert.ok(M.dist(tank,a)<3);
 advance(s,13);assert.equal(a.owner,0);assert.equal(b.owner,0);assert.ok(M.dist(tank,b)<1)
});

test('only armed units can hunt stationary armor',()=>{
 for(const kind of M.units){
  const s=quiet(),u=M.spawn(s,0,kind,0,22),v=M.spawn(s,1,'tank',0,0);
  v.cd=v.coax=999;v.hull=0;
  issueCommand(s,[u],'armor');
  advance(s,6);
  if(kind==='transport'){assert.ok(!u.order);assert.equal(v.hp,v.max);continue}
  if(kind==='plane'){
   assert.ok(u.deck>=14&&v.hp>0&&v.hp<v.max&&u.ammo<M.spec.plane.clip);
   advance(s,90);assert.equal(v.hp,0);continue
  }
  if(kind==='hunter')assert.ok(u.z>20&&v.hp<v.max);
  if(!['rocket','tank','hunter'].includes(kind)){
   assert.ok(u.z>12&&u.z<=14,kind+' stops at grenade range '+u.z);
   assert.ok(v.hp>v.max/2&&v.hp<v.max,kind+' damages without one-shotting');
   assert.equal(u.ammo,M.spec[kind].clip)
  }
  advance(s,34);assert.equal(v.hp,0,kind)
 }
});
test('standard grenades reward close rear hits, AT kits beat frontal armor',()=>{
 function hit(hull,d,kit){
  const s=quiet(),u=M.spawn(s,0,'rifle',0,d),v=M.spawn(s,1,'tank',0,0);
  u.kit=kit;v.hull=hull;v.cd=v.coax=999;s.controlled=u;
  assert.ok(M.grenade(s,u,0,(d-18)/(d<18?28:19)));
  u.z=-10;advance(s,1.6);return v.max-v.hp
 }
 const front=hit(Math.PI,12),rear=hit(0,12);
 assert.equal(Math.ceil(490/front),5);assert.equal(Math.ceil(490/rear),3);
 assert.ok(hit(0,25)<front);
 assert.ok(hit(Math.PI,20,'atKit')>rear)
});
test('infantry stagger throws at the same tank',()=>{
 const s=quiet(),v=M.spawn(s,1,'tank',0,0);v.cd=v.coax=999;
 for(const kind of ['rifle','assault','sniper'])M.spawn(s,0,kind,0,11);
 advance(s,1.35);assert.equal(s.shells.length,1)
});

test('doorways allow infantry, firing windows shield crouching troops and walls stop rounds',()=>{
 const s=quiet(),lot=M.create().props.find(o=>o.kind==='home');
 s.props=[lot];s.ground=()=>lot.room.base;refresh(s);
 const {x,z,d}=lot,u=M.spawn(s,0,'rifle',x,z+d/2+1);
 for(let i=0;i<20;i++)M.travel(s,u,0,-.1);
 assert.ok(M.inside(u.x,u.z,lot));
 const win=lot.room.windows.find(a=>a.sill&&!a.side&&a.k===1&&!a.y);
 u.x=x+win.center;
 const enemy=M.spawn(s,1,'rifle',u.x,z+d/2+4);
 assert.equal(M.trace(s,u,Math.PI,0).target,enemy);
 assert.ok(M.sight(s,u,enemy));
 u.height=1.06;
 assert.equal(M.trace(s,u,Math.PI,0).target.kind,'panel');
 assert.ok(!M.sight(s,u,enemy));
 for(let i=0;i<20;i++)M.travel(s,u,0,.1);
 assert.ok(M.inside(u.x,u.z,lot));
 const tank=M.spawn(s,0,'tank',x,z+d/2+3);
 for(let i=0;i<40;i++)M.travel(s,tank,0,-.1);
 assert.ok(!M.inside(tank.x,tank.z,lot))
});
test('ladder travel locks firing on every map, returns to ground and syncs online',()=>{
 for(const map of ['saire','ridge','six','pass','canal']){
  const s=M.create(1,79,0,false,map),r=s.rooms.find(r=>r.ladder&&!r.tower);
  for(const lot of s.rooms.filter(a=>a.ladder)){
   const {x,z}=lot.ladder;
   assert.ok(!s.blocks.some(p=>M.inside(x,z,p,.42)),map+' blocked ladder '+x+', '+z)
  }
  s.men=[];s.aiBuy=s.aiOrders=Infinity;
  const u=s.controlled=M.spawn(s,0,'rifle',r.ladder.x,r.ladder.z);
  assert.ok(M.jump(s,u));advance(s,.5);
  assert.ok(u.deck>0&&u.deck<r.top);
  assert.equal(M.shoot(s,u,0,0),false);
  assert.equal(M.travel(s,u,0,1),0);
  advance(s,1);assert.equal(u.deck,r.top);
  assert.ok(M.jump(s,u));advance(s,1.5);assert.equal(u.deck,0)
 }
 const m=duel(),u=m.s.men[0],c=M.create(1,79,0,true,'pass');
 u.deck=3.2;receive(c,m.frame(0),1);assert.equal(c.men[0].deck,3.2);
 u.deck=0;receive(c,m.frame(0),1);assert.equal(c.men[0].deck,0)
});
test('completed MG nests have a rear entrance and a protected firing slit in each orientation',()=>{
 for(let facing=0;facing<4;facing++){
  const s=quiet(),a=M.mgAngle(facing),dx=Math.sin(a),dz=-Math.cos(a);
  const b={...M.siteSpec('bunker',facing),kind:'bunker',x:0,z:0,progress:1,facing,side:0};
  s.bases.push(b);refresh(s);
  const u=M.spawn(s,0,'rifle',-dx*3,-dz*3);
  for(let i=0;i<30;i++)M.travel(s,u,.1*dx,.1*dz);
  assert.ok(M.dist(u,b)<.1);
  assert.ok(M.trace(s,u,a,0,6).d>5);
  u.height=1.06;assert.equal(M.trace(s,u,a,0,6).target,b)
 }
});

test('all fronts have traversable plains, concealment, river fords and impassable lake centres',()=>{
 for(const map of ['saire','pass','canal','ridge','six']){
  const s=M.create(1,79,0,false,map),b=s.biome;
  const fields=[...b.fields.values()];
  const field=type=>fields.find(p=>p.type===type&&terrainAt(s,p)===type);
  assert.ok(field('grass')&&field('reeds')&&field('plain'),map);
  assert.ok(paceAt(s,field('plain'))>1);
  for(const r of b.rivers){
   assert.equal(terrainAt(s,r),'lake');
   assert.ok(s.blocks.some(o=>o.kind==='lake'&&M.inside(r.x,r.z,o)));
   const t=r.r+3,p=r.point(t,r.bend(t));
   assert.equal(terrainAt(s,p),'ford');
   assert.ok(paceAt(s,p)<paceAt(s,{...p,kind:'tank'}));
   assert.ok(paceAt(s,{...p,kind:'tank'})<1);
   assert.ok(s.ground(p.x,p.z)<r.level(t));
   assert.ok(!s.blocks.some(o=>o.kind==='lake'&&M.inside(p.x,p.z,o)))
  }
  for(const p of [...s.points,...s.bases,...s.men])assert.ok(!b.water(p.x,p.z),map+' flooded spawn or objective')
 }
});
test('grass hides quiet infantry at distance, never stops fire and gives no bonus to tanks',()=>{
 const s=M.create(),p=[...s.biome.fields.values()].find(o=>o.type==='grass');
 const u={...p,kind:'rifle',fireAge:3,posture:'prone',crouch:true},observer={kind:'rifle'};
 assert.ok(hiddenByGrass(s,observer,u,20));
 assert.ok(!hiddenByGrass(s,observer,u,8));
 assert.ok(!hiddenByGrass(s,{kind:'sniper'},u,20));
 assert.ok(!hiddenByGrass(s,observer,{...u,moving:true},20));
 assert.equal(concealment(s,{...u,kind:'tank'}),0);
 assert.equal(concealment(s,{...u,fireAge:0}),0);
 assert.equal(concealment(s,{...u,deck:3.2}),0);
 s.props=[];s.men=[];s.bases=[];s.ground=()=>0;refresh(s);
 const a=M.spawn(s,0,'rifle',p.x,p.z+30),v=M.spawn(s,1,'rifle',p.x,p.z);
 Object.assign(v,{fireAge:4,crouch:true,height:1.06,posture:'kneel'});
 assert.ok(!M.sight(s,a,v));
 assert.equal(M.trace(s,a,0,Math.atan2(1.06-1.61,30)).target,v);
 v.fireAge=0;assert.ok(M.sight(s,a,v))
});

function watchtower(){
 const s=quiet();
 assert.ok(M.build(s,0,'tower',15,155));
 assert.ok(!s.rooms.some(r=>r.tower));
 advance(s,10);
 const r=s.rooms.find(r=>r.tower);
 assert.ok(r?.ladder);
 return {s,r}
}
test('Tower slots include both teams and soldiers climbing in either direction',()=>{
 const {s,r}=watchtower();
 const atLadder=(side,kind='rifle')=>M.spawn(s,side,kind,r.ladder.x,r.ladder.z);
 const a=atLadder(0),b=atLadder(0),c=atLadder(1),d=atLadder(0);
 assert.equal(M.jump(s,atLadder(0,'tank')),false);
 for(const u of [a,b,c])assert.ok(M.jump(s,u));
 assert.equal(M.jump(s,d),false);
 c.side=0; // Isolate descent from melee at the hatch.
 advance(s,2.1);
 assert.equal(a.deck,r.top);
 Object.assign(d,{x:r.ladder.x,z:r.ladder.z});
 assert.ok(M.jump(s,a));
 assert.equal(M.jump(s,d),false);
 c.hp=0;
 assert.ok(M.jump(s,d));
 r.owner.hp=0;refresh(s);
 assert.ok([a,b,d].every(u=>!u.deck&&!u.climb))
});
test('Commander sends only three infantry up a watchtower and can order them down',()=>{
 const {s,r}=watchtower();
 const team=[-2,-1,0,1,2].map(i=>M.spawn(s,0,i===0?'tank':'rifle',r.x+i*1.5,r.z+7));
 assert.match(M.garrison(s,0,team,r),/Sent 3/);
 assert.match(M.garrison(s,0,team,r),/reserved/);
 advance(s,12);
 const up=team.filter(u=>u.deck===r.top);
 assert.equal(up.length,3);
 assert.ok(up.every(u=>M.dist(u,r.ladder)>2));
 assert.ok(!team[2].deck);
 for(const u of up)M.order(s,u,r.x,r.z+11,null,true);
 advance(s,10);
 assert.ok(up.every(u=>!u.deck&&!u.climb))
});

test('Server filters garrison orders by ownership and replicates tower occupants',()=>{
 const m=duel(),s=m.s;
 s.props=[];s.men=[];s.ground=()=>0;refresh(s);
 const h=M.hq(s,0),x=h.x+15,z=h.z;
 assert.match(m.action(1,{op:'build',kind:'tower',x,z}),/construction/);
 advance(s,10);
 const r=s.rooms.find(r=>r.owner?.kind==='tower');
 const team=[0,0,0,0,1].map(side=>M.spawn(s,side,'rifle',r.ladder.x,r.ladder.z));
 const cmd={op:'garrison',x,z,ids:team.map(a=>a.id)};
 assert.match(m.action(2,cmd),/friendly/);
 assert.match(m.action(1,cmd),/Sent 3/);
 assert.ok(!team.at(-1).order);
 advance(s,.1);
 const c=M.create(1,79,0,true,'pass');receive(c,m.frame(0),1);
 assert.ok(c.rooms.some(r=>r.owner?.kind==='tower'&&r.ladder));
 assert.equal(c.men.filter(a=>a.climb).length,3)
});

test('AI screens itself with smoke under distant fire after losing its target',()=>{
 const s=quiet();
 const u=M.spawn(s,1,'rifle',0,40);
 s.sides[1].smoke=true;
 Object.assign(u,{lastShotFrom:{x:0,z:86,height:1.61},contactUntil:2,breakAt:0,suppressed:1});
 M.tick(s,1/32);
 assert.equal(s.smokes.length,1);
 assert.equal(u.suppressed,0);
 assert.ok(u.smoke>0);
 advance(s,3);
 assert.equal(s.smokes.length,1)
});

test('New troops use their own building’s latest rally point at completion',()=>{
 const s=quiet(),hq=M.hq(s,0);
 s.sides[0].sup=s.sides[0].fuel=2000;
 assert.ok(M.build(s,0,'barracks',-17,157));
 assert.ok(M.build(s,0,'motor',18,157));
 advance(s,25);
 const sites=s.bases.filter(b=>b.side===0&&M.canRally(b));
 assert.equal(sites.length,3);
 for(const b of sites){
  const kind={hq:'rifle',barracks:'assault',motor:'tank'}[b.kind];
  assert.ok(M.train(s,0,kind,undefined,b.id));
  M.setRallyPoint(s,0,[b.id],b.x,115)
 }
 M.setRallyPoint(s,0,[hq.id],0,130);
 advance(s,5.1);
 const rifle=s.men.find(u=>u.kind==='rifle');
 assert.equal(rifle.order.z,130);
 M.setRallyPoint(s,0,[hq.id],hq.x,hq.z);
 assert.equal(rifle.order.z,130);
 assert.ok(M.train(s,0,'rifle'));
 advance(s,17);
 assert.ok(M.dist(rifle,{x:0,z:130})<3);
 assert.ok(!s.men.find(u=>u.kind==='rifle'&&u!==rifle).order);
 for(const u of s.men.filter(u=>u.kind!=='rifle')){
  const dest={x:u.kind==='tank'?18:-17,z:115};
  assert.ok(M.dist(u.order||u,dest)<3)
 }
});
test('Online rally points are team-only, validated, and clear on clients',()=>{
 const m=duel(),s=m.s,a=M.hq(s,0),b=M.hq(s,1),c=M.create(1,79,0,true,'pass');
 const cmd={op:'setRallyPoint',ids:[a.id,b.id],x:12,z:13};
 m.action(1,{...cmd,x:Infinity});assert.ok(!a.rallyPoint);
 m.action(1,cmd);assert.ok(!b.rallyPoint);
 receive(c,m.frame(0),1);
 assert.deepEqual(M.hq(c,0).rallyPoint,{x:12,z:13});
 assert.ok(!m.frame(1).bases.find(o=>o.id===a.id).rallyPoint);
 m.action(1,{...cmd,x:a.x,z:a.z});
 receive(c,m.frame(0),1);assert.ok(!M.hq(c,0).rallyPoint)
});

for(const blood of [false,true])test('Rally routes clear a packed base in both directions · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 const s=quiet();
 s.sides[0].sup=s.sides[0].fuel=20000;
 for(const [kind,x,z] of [['barracks',-13,156],['motor',14,155],['supply',0,148],['supply',-13,145]]){
  assert.ok(M.build(s,0,kind,x,z))
 }
 advance(s,20);
 for(const b of M.bases(s,0).filter(M.canRally)){
  const kind={hq:'rifle',barracks:'assault',motor:'tank'}[b.kind];
  for(const x of [-28,-13,0,14,29])for(const z of [122,179]){
   s.men=[];
   M.setRallyPoint(s,0,[b.id],x,z);
   assert.ok(M.train(s,0,kind,undefined,b.id));
   b.queue[0].left=0;
   advance(s,24);
   const u=s.men[0];
   assert.ok(u&&M.dist(u,{x,z})<3,kind+' stalled going to '+x+', '+z);
   assert.ok(!u.order)
  }
 }
});

test('Transport cap, paid production, five seats, fast travel and safe unloading',()=>{
 const s=quiet();s.sides[0].sup=s.sides[0].fuel=2000;
 assert.ok(!M.train(s,0,'transport'));
 assert.ok(M.build(s,0,'barracks',-17,157));advance(s,10);
 assert.ok(M.train(s,0,'transport'));assert.ok(M.train(s,0,'transport'));
 assert.ok(!M.train(s,0,'transport'));advance(s,13);
 const t=s.men[0];assert.equal(t.kind,'transport');
 const team=Array.from({length:6},(_,i)=>M.spawn(s,0,'rifle',t.x+i-3,t.z-11));
 const tank=M.spawn(s,0,'tank',t.x+5,t.z);
 boardTeam(s,0,t,[tank,...team]);advance(s,5);
 assert.equal(loadCount(t),5);assert.ok(s.men.includes(tank));
 assert.equal(s.men.filter(a=>a.kind==='rifle').length,1);
 assert.ok(!M.shoot(s,t,0,0)&&!M.jump(s,t)&&!M.grenade(s,t,0,0)&&!M.melee(s,t));
 const dest={x:t.x,z:t.z-55};
 M.order(s,t,dest.x,dest.z);advance(s,7);
 assert.ok(M.dist(t,dest)<3);
 const passengers=t.cargo.slice();
 unload(s,t);assert.equal(loadCount(t),0);
 for(const u of passengers){
  assert.ok(s.men.includes(u)&&M.dist(u,t)<8&&!u.order&&!u.aboard);
  assert.ok(!s.blocks.some(b=>M.inside(u.x,u.z,b,u.r)))
 }
});
test('Passengers cannot capture or fire and survive a wreck hurt and suppressed',()=>{
 const s=quiet(),p=s.major[1],t=M.spawn(s,0,'transport',p.x,p.z),a=M.spawn(s,0,'rifle',p.x+3,p.z);
 boardTeam(s,0,t,[a]);advance(s,8);
 assert.equal(loadCount(t),1);assert.equal(p.owner,-1);assert.ok(!M.shoot(s,a,0,0));
 t.hp=0;advance(s,.1);assert.ok(s.men.includes(a)&&a.suppressed>0&&a.hp===50)
});
test('Multiplayer boarding, driver ownership and dismount snapshots',()=>{
 const m=duel(),s=m.s,a=M.army(s,0)[0],t=M.spawn(s,0,'transport',a.x+3,a.z);
 m.action(1,{op:'take',rev:1,unit:a.id});
 m.action(1,{op:'take',rev:2,unit:t.id,board:true});
 assert.equal(t.pilot,1);assert.equal(loadCount(t),1);
 const c=M.create(1,79,0,true,'pass');receive(c,m.frame(0),1);
 assert.equal(loadCount(c.men.find(u=>u.id===t.id)),1);assert.ok(!c.men.some(u=>u.id===a.id));
 m.action(2,{op:'unload',truck:t.id});assert.equal(loadCount(t),1);
 m.action(1,{op:'unload',truck:t.id});
 receive(c,m.frame(0),1);assert.ok(c.men.some(u=>u.id===a.id));assert.equal(loadCount(t),0)
});

test('Forward Barracks keeps its rally queue when deselected and deploys at its own exit',()=>{
 const s=quiet(),hq=M.hq(s,0);
 s.sides[0].sup=s.sides[0].fuel=2000;
 s.points[5].owner=0;
 assert.ok(M.build(s,0,'barracks',-17,157));
 assert.ok(M.build(s,0,'barracks',-70,84));
 const [rear,front]=M.bases(s,0,'barracks');
 M.setRallyPoint(s,0,[front.id],-70,52);
 assert.match(M.reason(s,0,'rifle',front.id),/construction/);
 advance(s,10);
 assert.equal(trainingSite([hq],'rifle',front),hq);
 assert.equal(trainingSite([rear],'assault',front),rear);
 for(const kind of ['rifle','assault','rocket','sniper',...Array(M.QUEUE_LIMIT-4).fill('rifle')]){
  const site=trainingSite([],kind,front);
  assert.equal(site,front);
  assert.ok(M.train(s,0,kind,undefined,site.id))
 }
 const balance=s.sides[0].sup;
 assert.equal(trainingSite([front],'rifle',front),front);
 assert.ok(!M.train(s,0,'rifle',undefined,front.id));
 assert.equal(s.sides[0].sup,balance);
 assert.equal(hq.queue.length+rear.queue.length,0);
 advance(s,5.1);
 const rifle=s.men[0];
 assert.equal(rifle.kind,'rifle');assert.ok(M.dist(front,rifle)<8);
 assert.equal(rifle.order.z,52);
 advance(s,6);
 assert.ok(M.dist(front,s.men[1])<8);assert.ok(rifle.z<65);
 M.setRallyPoint(s,0,[front.id],front.x,front.z);
 assert.equal(trainingSite([],'rifle',front),undefined);
 assert.ok(M.train(s,0,'rifle'));assert.equal(hq.queue.length,1)
});
test('Each team can queue ten orders per HQ and pays only for accepted orders',()=>{
 const s=M.create(1,79,0,true,'six');
 assert.equal(s.sides.length,6);
 for(let k=0;k<6;k++){
  const h=M.hq(s,k);
  s.sides[k].sup=2000;
  for(let i=0;i<10;i++)assert.ok(M.train(s,k,'rifle',undefined,h.id));
  assert.equal(M.reason(s,k,'rifle',h.id),'Production queue full');
  assert.ok(!M.train(s,k,'rifle',undefined,h.id));
  assert.equal(s.sides[k].sup,2000-10*M.spec.rifle.price)
 }
});
test('Online rifle orders stay at the requested friendly Barracks',()=>{
 const m=duel(),s=m.s,hq=M.hq(s,0),b={...hq,id:s.next++,kind:'barracks',queue:[]};
 s.bases.push(b);s.sides[0].sup=1000;
 for(let i=0;i<11;i++)m.action(1,{op:'train',kind:'rifle',site:b.id});
 assert.equal(b.queue.length,10);
 b.hp=0;m.action(1,{op:'train',kind:'rifle',site:b.id});
 assert.equal(hq.queue.length,0)
});

test('Each company independently reserves 200 slots including passengers and queued units',()=>{
 for(const map of ['saire','six']){
  const s=M.create(1,79,0,true,map);
  assert.equal(s.limit,200);
  assert.equal(s.sides.length,map==='six'?6:2);
  for(const [k,side] of s.sides.entries()){
   side.sup=5000;
   const t=M.spawn(s,k,'transport',0,0);
   t.cargo=[{kind:'rifle',side:k,hp:100}];
   for(let n=M.army(s,k).length;n<198;n++)M.spawn(s,k,'rifle',0,0);
   assert.ok(M.train(s,k,'rifle'));
   const before=side.sup;
   assert.equal(M.reason(s,k,'rifle'),'Company at capacity');
   assert.ok(!M.train(s,k,'rifle'));assert.equal(side.sup,before);
   M.army(s,k)[0].hp=0;
   assert.ok(M.train(s,k,'rifle'))
  }
 }
});
test('Online commanders can move and halt a full 200-unit company',()=>{
 const m=duel(),s=m.s;
 for(let n=M.army(s,0).length;n<200;n++)M.spawn(s,0,'rifle',n%20,Math.floor(n/20));
 const team=M.army(s,0),ids=team.map(a=>a.id);
 m.action(1,{op:'order',ids,x:30,z:40,fast:true});
 assert.equal(team.filter(a=>a.order?.move).length,200);
 m.action(1,{op:'order',ids,halt:true});
 assert.ok(team.every(a=>!a.order));
});

test('Every battlefield has visible groves and distinct playable relief',()=>{
 const profiles=new Set();
 for(const map of ['saire','ridge','pass','canal','fort','delta','six','crown','estuary']){
  const s=M.create(1,79,0,true,map),trees=s.props.filter(o=>o.kind==='tree');
  assert.ok(trees.length>200&&trees.every(t=>Number.isFinite(t.turn)&&t.height>0),map);
  const samples=[];
  for(let x=-s.X;x<s.X;x+=8)for(let z=-s.Z;z<s.Z;z+=8)samples.push(s.ground(x,z));
  const high=Math.max(...samples),low=Math.min(...samples);
  assert.ok(high-low>8,map);
  profiles.add(high.toFixed(1)+','+low.toFixed(1));
  if(map==='pass')assert.ok(high>38);
  if(map==='canal'||map==='estuary')assert.ok(s.rooms.length>70)
 }
 assert.equal(profiles.size,9)
});
test('A mountain blocks direct fire and climbing costs more than descending',()=>{
 const s=M.create(1,79,0,true,'pass');s.props=[];s.rooms=[];s.men=[];refresh(s);
 const a=M.spawn(s,0,'rifle',145,66),b=M.spawn(s,1,'rifle',263,66);
 assert.ok(!M.sight(s,a,b));
 assert.ok(M.trace(s,a,Math.PI/2,0).d<M.dist(a,b));
 a.x=180;a.z=66;
 const up=M.travel(s,a,.1,0);
 a.x=180;
 assert.ok(up>0&&up<M.travel(s,a,-.1,0))
});

test('HQ cannon requires a nearby friendly HQ, reserves one slot and stays solid',()=>{
 const s=quiet(),h=M.hq(s,0);
 s.sides[0].sup=s.sides[0].fuel=1000;
 s.points[0].owner=0;
 assert.match(M.canPlace(s,0,'cannon',s.points[0].x,s.points[0].z+12),/HQ/);
 assert.match(M.canPlace(s,0,'cannon',0,h.z-18.1),/HQ/);
 assert.ok(!M.build(s,0,'cannon',0,-h.z+14));
 assert.ok(M.build(s,0,'cannon',0,h.z-14));
 assert.ok(!M.build(s,0,'cannon',14,h.z));
 assert.equal(s.sides[0].sup,680);
 const gun=M.bases(s,0,'cannon')[0],tank=M.spawn(s,1,'tank',35,gun.z);
 tank.cd=100;advance(s,23);
 assert.equal(tank.hp,tank.max);
 advance(s,1.2);assert.ok(s.blocks.includes(gun));
 assert.ok(!s.rooms.some(r=>r.owner===gun));
 assert.equal(tank.hp,tank.max);
 advance(s,1.5);assert.ok(tank.hp<tank.max)
});
for(const blood of [false,true])test('An unguarded HQ buys time against three tanks but falls to sustained fire · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 const s=quiet(),h=M.hq(s,0);
 s.major[0].owner=1; // Disable automatic HQ repairs.
 for(const x of [-9,0,9])M.order(s,M.spawn(s,1,'tank',x,h.z-60),h.x,h.z,h);
 advance(s,30);
 assert.ok(h.hp>0&&h.hp<h.max);
 advance(s,20);
 assert.equal(h.hp,0);
 assert.equal(s.over.winner,1)
});
for(const blood of [false,true])test('HQ cannon defeats three firing tanks but can be overwhelmed · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 for(const count of [3,6]){
  const s=quiet();s.sides[0].sup=s.sides[0].fuel=1000;
  assert.ok(M.build(s,0,'cannon',0,147));advance(s,25);
  const gun=M.bases(s,0,'cannon')[0];
  const attackers=Array.from({length:count},(_,i)=>M.spawn(s,1,'tank',(i-(count-1)/2)*9,85));
  for(const t of attackers)M.order(s,t,gun.x,gun.z,gun);
  advance(s,20);
  assert.ok(gun.hp<gun.max);
  assert.equal(gun.hp>0,count===3);
  assert.equal(attackers.every(t=>t.hp===0),count===3)
 }
});
test('HQ cannon prioritizes armor, respects smoke and ignores enemy buildings',()=>{
 const s=quiet();s.sides[0].sup=s.sides[0].fuel=1000;
 M.build(s,0,'cannon',0,147);advance(s,25);
 const gun=M.bases(s,0,'cannon')[0],rifle=M.spawn(s,1,'rifle',10,128),tank=M.spawn(s,1,'tank',0,60);
 rifle.cd=tank.cd=99;
 s.smokes.push({x:0,z:100,r:8,t:8});
 assert.ok(!M.sight(s,gun,tank));s.smokes=[];
 advance(s,.5);assert.ok(tank.hp<tank.max);assert.equal(rifle.hp,rifle.max);
 tank.z=50;rifle.z=80;
 const hp=tank.hp;advance(s,3);assert.equal(tank.hp,hp);assert.ok(!gun.aim)
});

test('All starting sides have space by HQ for a cannon',()=>{
 for(const map of ['saire','ridge','pass','canal','fort','delta','six','crown','estuary']){
  const s=M.create(1,79,0,true,map);
  for(const [side,team] of s.sides.entries()){
   team.sup=team.fuel=1000;
   const h=M.hq(s,side);
   const valid=Array.from({length:24},(_,i)=>i*Math.PI/12).some(a=>
    !M.canPlace(s,side,'cannon',h.x+15*Math.sin(a),h.z+15*Math.cos(a)));
   assert.ok(valid,map+' '+side)
  }
 }
});
test('Online cannon stays at its own HQ and transmits aim without a target reference',()=>{
 const m=duel(),s=m.s,h=M.hq(s,0);
 s.sides[0].sup=s.sides[0].fuel=1000;
 const cmd={op:'build',kind:'cannon',x:h.x+14,z:h.z};
 m.action(2,cmd);assert.equal(M.bases(s,1,'cannon').length,0);
 m.action(1,cmd);
 const gun=M.bases(s,0,'cannon')[0];assert.ok(gun);
 gun.angle=1.4;gun.pitch=-.17;gun.aim=s.men[0];
 const c=M.create(1,79,0,true,'pass');receive(c,m.frame(0),1);
 const copy=M.bases(c,0,'cannon')[0];
 assert.equal(copy.angle,gun.angle);assert.equal(copy.pitch,gun.pitch);assert.ok(!copy.aim)
});

test('MG teams reserve both places and deploy a rifle escort with the gunner',()=>{
 const s=quiet();s.sides[0].sup=s.sides[0].fuel=1000;
 assert.ok(M.build(s,0,'barracks',-17,157));advance(s,10);
 s.limit=1;assert.ok(!M.train(s,0,'mg'));
 s.limit=2;assert.ok(M.train(s,0,'mg'));assert.ok(!M.train(s,0,'rifle'));
 advance(s,15);
 const g=s.men.find(u=>u.kind==='mg'),r=s.men.find(u=>u.kind==='rifle');
 assert.equal(r.order?.escort,g);
 assert.ok(M.spreadFor({...g,moving:true},true)>M.spreadFor({...g,moving:false,posture:'prone'},true));
 g.x=0;g.z=20;g.cd=0;
 M.spawn(s,1,'rifle',0,0);const buddy=M.spawn(s,1,'rifle',1,0);
 assert.ok(M.shoot(s,g,0,0,true));assert.ok(buddy.suppressed>0)
});
test('Forward defenses need a ground engineer throughout construction',()=>{
 for(const kind of ['tower','bunker']){
  const s=quiet();s.sides[0].sup=s.sides[0].fuel=1000;
  M.spawn(s,0,'rifle',-40,35);assert.ok(!M.build(s,0,kind,-40,29));
  const e=M.spawn(s,0,'engineer',-40,35);
  assert.ok(!M.build(s,0,'cannon',-40,29));
  assert.ok(M.build(s,0,kind,-40,29));const b=s.bases.at(-1);
  advance(s,1);const p=b.progress;assert.ok(p>0);
  e.x=-60;advance(s,2);assert.equal(b.progress,p);
  e.x=-40;advance(s,M.spec[kind].time/2);assert.equal(b.progress,1)
 }
});
test('Strikers reserve a single team slot, clear terrain and cannot capture',()=>{
 const s=quiet();s.sides[0].sup=s.sides[0].fuel=1000;
 assert.ok(M.train(s,0,'plane'));assert.ok(!M.train(s,0,'plane'));advance(s,22);
 const u=s.men[0];assert.equal(u.kind,'plane');assert.ok(!M.train(s,0,'plane'));
 const p=s.major[1];s.controlled=u;u.x=p.x;u.z=p.z;advance(s,10);assert.notEqual(p.owner,0);
 for(const map of ['pass','ridge','canal','saire','six']){
  const state=M.create(1,47,0,true,map),air=M.spawn(state,0,'plane',0,0);
  for(let i=0;i<500;i++){
   M.fly(state,air,.05,38);
   assert.ok(air.deck>=14&&Math.abs(air.x)<=state.X&&Math.abs(air.z)<=state.Z)
  }
 }
});
test('Strikers usually survive three rifles but concentrated fire still downs them',()=>{
 for(const line of [[-5,0,5],[-10,-5,0,5,10]]){
  let down=0;
  for(let seed=47;seed<62;seed++){
   const s=M.create(1,seed,0,true);s.men=[];s.props=[];s.ground=()=>0;s.aiBuy=s.aiOrders=Infinity;refresh(s);
   const p=M.spawn(s,0,'plane',0,85);
   for(const x of line)M.spawn(s,1,'rifle',x,0);
   M.order(s,p,0,-100);advance(s,6.25);if(p.hp<=0)down++
  }
  if(line.length===3)assert.ok(down>0&&down<8);
  else assert.ok(down>=10)
 }
});

test('Tank works charges 300 supplies and 85 fuel per tank',()=>{
 const s=quiet(),a=s.sides[0];a.sup=a.fuel=1500;
 assert.ok(M.build(s,0,'motor',18,157));advance(s,19);
 a.sup=299;a.fuel=85;assert.ok(!M.train(s,0,'tank'));
 a.sup=300;assert.ok(M.train(s,0,'tank'));assert.equal(a.sup,0);assert.equal(a.fuel,0)
});
test('Mouse input and server input both respect the turret traverse speed',()=>{
 const s=quiet(),u=M.spawn(s,0,'tank',0,0),f={};readyHands(f);
 look(f,u,1500,-500);assert.equal(u.angle,0);
 const m=duel(),tank=M.spawn(m.s,0,'tank',0,0);
 m.action(1,{op:'take',rev:1,unit:tank.id});
 m.action(1,{op:'input',unit:tank.id,angle:f.tankYaw,pitch:f.tankPitch,keys:0});
 assert.equal(tank.angle,0);
 for(let i=0;i<16;i++){drive(s,f,u,new Set(),1/32);m.step(1/32)}
 for(const t of [u,tank]){
  assert.ok(Math.abs(t.angle-25*Math.PI/180)<.001);
  assert.ok(Math.abs(t.pitch-11*Math.PI/180)<.001)
 }
 u.angle=Math.PI-.01;assert.ok(M.traverseTank(u,-Math.PI+.01,u.pitch,1/32))
});
test('An AI tank waits for the gun to face a flanking enemy',()=>{
 const s=quiet(),u=M.spawn(s,0,'tank',0,0),v=M.spawn(s,1,'tank',30,0);
 v.cd=99;u.cd=0;advance(s,1);
 assert.ok(u.angle>.5&&u.angle<1);assert.equal(u.ammo,1);
 advance(s,1.25);assert.ok(u.reload>0)
});

function defendedHouse(s,kind='home'){
 const r=layout({kind,x:0,z:0,w:12,d:14,facing:1});
 s.props=[{room:r}];refresh(s);return r
}
for(const blood of [false,true])test('Building defense uses the door and assigns separate windows · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 const s=quiet(),r=defendedHouse(s,'church');
 const team=[20,22,24,26].map(x=>M.spawn(s,0,'rifle',x,1));
 const tank=M.spawn(s,0,'tank',30,4);
 const result=issueCommand(s,[...team,tank],'defend',false,{x:4,z:3});
 assert.match(result.message,/windows/);assert.ok(!tank.order.indoor);
 const entered=new Set();
 for(let i=0;i<32*18;i++){
  M.tick(s,1/32);
  for(const u of team)if(!entered.has(u)&&roomAt(s,u)===r){
   assert.ok(r.doors.some(d=>M.dist(u,d)<1));entered.add(u)
  }
 }
 assert.equal(entered.size,4);
 assert.equal(new Set(team.map(u=>u.indoor.post)).size,4);
 for(const u of team){assert.ok(u.crouch);assert.equal(roomAt(s,u),r)}
 M.takeControl(team[0]);assert.ok(!team[0].indoor&&!team[0].order)
});
test('Window defenders relocate, stay indoors and shoot through opposite openings',()=>{
 for(const kind of ['warehouse','bunker']){
  const s=quiet(),r=defendedHouse(s,kind),u=M.spawn(s,0,'rifle',22,1);
  sendTeam(s,[u],r,{mission:'defend'});advance(s,18);
  const e=M.spawn(s,1,'rifle',0,-27);s.controlled=e;
  for(const z of [-27,27]){
   e.z=z;e.max=e.hp=5000;
   for(let i=0;i<320;i++){M.tick(s,1/32);assert.equal(roomAt(s,u),r)}
   assert.ok(e.hp<5000);assert.ok(u.z*z>0)
  }
 }
});
test('Multiplayer resolves the building from the ordered point and honors only allied troops',()=>{
 const m=duel(),s=m.s,r=defendedHouse(s),a=M.spawn(s,0,'rifle',15,0),b=M.spawn(s,1,'rifle',15,5);
 m.action(1,{op:'order',mission:'defend',x:4,z:3,ids:[a.id,b.id]});
 assert.ok(a.order.indoor);assert.equal(a.order.x,r.x);assert.ok(!b.order?.indoor);
 m.action(1,{op:'order',mission:'defend',x:23,z:23,ids:[a.id]});assert.ok(!a.order.indoor)
});
test('Ridge defenders find a real facade door and avoid the stairs',()=>{
 const s=M.create(1,47,0,true,'ridge');s.men=[];s.aiBuy=s.aiOrders=Infinity;
 const r=s.defenseRooms.find(r=>r.x===-118&&r.z===12);
 const u=M.spawn(s,0,'rifle',r.x+10,r.z);
 sendTeam(s,[u],r,{mission:'defend'});advance(s,16);
 assert.ok(u.crouch&&M.inside(u.x,u.z,r)&&!u.deck)
});

for(const map of ['saire','ridge','canal','pass','fort','delta','six','crown','estuary']){
 test(map+' gives each team equal access to an extra fuel and supply pair',()=>{
  const s=M.create(1,79,0,true,map),added=s.points.filter(p=>p.sector!=null);
  assert.equal(added.length,s.sides.length*2);assert.equal(s.major.length,3);
  const lengths={};
  for(const p of added){
   const home=M.hq(s,p.sector),distance=M.dist(home,p);
   lengths[p.code]??=distance;
   assert.ok(Math.abs(lengths[p.code]-distance)<.01);
   assert.ok(p.aux&&p.owner===-1&&distance>55);
   assert.ok(!s.points.some(a=>a!==p&&M.dist(a,p)<2*M.CAP));
   assert.ok(!s.blocks.some(b=>M.inside(p.x,p.z,b,4)));
   assert.ok(!['lake','ford'].includes(terrainAt(s,p)));
   for(const kind of ['rifle','tank']){
    const unit={...M.army(s,p.sector)[0],kind,r:M.spec[kind].r};
    assert.ok(M.dist(route(s,unit,p).at(-1)||unit,p)<5,p.name+' '+kind)
   }
  }
  s.men=[];s.aiBuy=s.aiOrders=Infinity;
  for(const p of added)M.spawn(s,p.sector,'rifle',p.x,p.z);
  advance(s,5);
  for(const p of added)assert.equal(p.owner,p.sector);
  for(const k of s.sides.keys()){
   const rates=M.income(s,k);
   assert.ok(Math.abs(rates.sup-3.8)<.001&&Math.abs(rates.fuel-.7)<.001);
   assert.equal(s.sides[k].tickets,720)
  }
 })
}

for(const blood of [false,true])test('Squads enter and clear off-grid doorways without crossing walls · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 for(const kind of ['home','warehouse','church']){
  const s=quiet(),r=layout({x:1.07,z:.94,kind,w:13,d:14});
  s.props=[{room:r}];refresh(s);
  const squad=Array.from({length:6},(_,i)=>M.spawn(s,0,'rifle',r.x+i*1.15,r.z+21));
  for(const goal of [r,{x:23,z:1}]){
   sendTeam(s,squad,goal,{fast:true});
   for(let i=0;i<32*20;i++){
    M.tick(s,1/32);
    for(const u of squad)assert.ok(!r.blocks.some(b=>M.inside(u.x,u.z,b,u.r-.001)))
   }
   for(const u of squad)assert.ok(M.dist(u,goal)<5,kind+' stalled at '+u.x+', '+u.z)
  }
 }
});
test('Troops recover around a new barracks without dropping the next waypoint',()=>{
 const s=quiet();s.sides[0].sup=s.sides[0].fuel=2000;
 const team=['rifle','mg','engineer','transport','tank'].map((kind,i)=>M.spawn(s,0,kind,-17+i*1.7,176));
 const end={x:16,z:125};
 sendTeam(s,team,{x:-15,z:131},{fast:true});
 sendTeam(s,team,end,{fast:true,append:true});advance(s,1);
 assert.ok(M.build(s,0,'barracks',-17,157));advance(s,36);
 for(const u of team)assert.ok(M.dist(u,end)<6,u.kind+' stalled at '+u.x+', '+u.z)
});

test('Wheeled Tank Hunters train at a Barracks and replicate online',()=>{
 const m=duel(),s=m.s;
 s.men=[];s.props=[];s.ground=()=>0;refresh(s);
 const side=s.sides[0];side.sup=side.fuel=2000;
 assert.ok(!M.train(s,0,'hunter'));
 const home=M.hq(s,0);
 assert.ok(M.build(s,0,'barracks',-17,home.z-4));advance(s,10);
 side.sup=190;side.fuel=26;
 m.action(1,{op:'train',kind:'hunter'});
 assert.equal(side.sup,0);assert.equal(side.fuel,0);advance(s,17);
 const h=M.army(s,0).find(u=>u.kind==='hunter');
 assert.ok(h);assert.equal(M.jump(s,h),false);assert.ok(!M.grenade(s,h,0,0));
 const client=duel().s;receive(client,m.frame(0),1);
 assert.equal(client.men.find(u=>u.id===h.id).kind,'hunter');
 s.tanks=false;assert.equal(M.reason(s,0,'hunter'),'Tanks disabled')
});
test('Shield withstands a direct tank shell but does not block coaxial bullets',()=>{
 const s=quiet(),h=M.spawn(s,0,'hunter',0,20),tank=M.spawn(s,1,'tank',0,0);
 tank.cd=0;s.controlled=tank;
 const pitch=Math.atan2(1.1-M.eye(tank),20);
 assert.ok(M.shoot(s,tank,Math.PI,pitch,true));
 assert.ok(h.hp>35&&h.hp<45);
 const before=h.hp;
 assert.ok(M.shoot(s,tank,Math.PI,pitch,true,true));
 assert.ok(before-h.hp>26)
});
test('Tank Hunters beat unsupported tanks and lose to riflemen in open ground',()=>{
 for(const foe of ['tank','rifle']){
  let wins=0,losses=0;
  for(let i=0;i<20;i++){
   const s=M.create(1,47+i,0,true);
   s.men=[];s.props=[];s.ground=()=>0;s.aiBuy=s.aiOrders=Infinity;refresh(s);
   const h=M.spawn(s,0,'hunter',0,40),e=M.spawn(s,1,foe,0,0);
   M.order(s,h,e.x,e.z,e);M.order(s,e,h.x,h.z,h);
   for(let t=0;t<640&&e.hp&&h.hp;t++)M.tick(s,1/32);
   if(!e.hp)wins++;if(!h.hp)losses++
  }
  assert.ok(foe==='tank'?wins>=12:losses>=16)
 }
});
for(const kind of ['hedge','truck','cargo','logs'])test('Climb, fire, jump and step down from '+kind,()=>{
 const s=quiet(),u=s.controlled=M.spawn(s,0,'rifle',0,3);
 const o={kind,x:0,z:0,w:6,d:3,h:2.4};s.props.push(o);refresh(s);
 assert.ok(M.jump(s,u));assert.equal(u.perch?.o,o);
 assert.ok(!M.jump(s,u));advance(s,.5);
 assert.equal(u.deck,2.4);
 assert.ok(M.posture(u,'kneel'));assert.ok(M.shoot(s,u,0,0,true));
 assert.ok(M.jump(s,u));advance(s,1);assert.equal(u.deck,2.4);
 for(let i=0;i<40;i++)M.travel(s,u,0,-.1);
 assert.ok(!u.perch&&u.lift>0);advance(s,1);
 assert.equal(u.lift,0);assert.equal(u.deck,0);assert.ok(u.z<-1.5-u.r)
});
for(const kind of ['tank','transport'])test('Ride a moving '+kind+' and fall when it is destroyed',()=>{
 const s=quiet(),u=s.controlled=M.spawn(s,0,'rifle',0,4),t=M.spawn(s,0,kind,0,0);
 assert.ok(M.jump(s,u));advance(s,.5);assert.equal(u.perch?.o,t);
 const offset=u.z;t.x=5;t.hull=Math.PI/2;advance(s,.05);
 assert.ok(Math.abs(u.x-5+offset)<.01&&Math.abs(u.z)<.01);
 t.hp=0;advance(s,1);assert.ok(!u.perch);assert.equal(u.deck,0);assert.equal(u.lift,0)
});
test('Climbing respects walls, control handoff and destroyed cover',()=>{
 const s=quiet(),u=s.controlled=M.spawn(s,0,'rifle',0,3);
 const o={kind:'hedge',x:0,z:0,w:12,d:3,h:2.4};
 s.props.push(o,{kind:'wall',x:0,z:2.2,w:6,d:.2,h:4});refresh(s);
 M.jump(s,u);assert.ok(!u.perch);advance(s,1);
 s.props.pop();refresh(s);M.jump(s,u);assert.ok(u.perch);
 s.controlled=null;advance(s,1);assert.ok(!u.perch&&!M.inside(u.x,u.z,o,u.r));
 s.controlled=u;u.x=0;u.z=3;u.angle=0;M.jump(s,u);assert.ok(u.perch);
 s.props=[];refresh(s);advance(s,1);assert.ok(!u.deck&&!u.lift&&!u.perch)
});
test('Online player climbs a truck and observers receive roof height and pilot',()=>{
 const m=duel(),s=m.s;s.props=[];s.men=[];s.ground=()=>0;refresh(s);
 const u=M.spawn(s,0,'rifle',0,4);M.spawn(s,0,'transport',0,0);
 m.action(1,{op:'take',unit:u.id,rev:1});m.action(1,{op:'jump',unit:u.id});
 assert.ok(u.perch);
 const c=duel().s;receive(c,m.frame(0),1);
 const a=c.men.find(a=>a.id===u.id);
 assert.ok(a.onRoof&&a.deck>2);assert.equal(a.pilot,1)
});
test('Space vaults through an open window both ways and drops from an upstairs sill',()=>{
 const s=quiet(),o={kind:'home',x:0,z:0,w:10,d:10};
 o.room=layout(o);s.props=[o];refresh(s);
 const u=s.controlled=M.spawn(s,0,'rifle',6.2,2.5);
 u.angle=-Math.PI/2;assert.ok(M.jump(s,u));assert.equal(roomAt(s,u),o.room);advance(s,.6);
 u.angle=Math.PI/2;assert.ok(M.jump(s,u));assert.ok(!roomAt(s,u));advance(s,.6);
 u.x=4;u.deck=3.2;assert.ok(M.jump(s,u));assert.equal(u.deck,0);assert.ok(u.lift>3);
 advance(s,1.5);assert.ok(!roomAt(s,u)&&!u.lift&&!u.deck)
});
test('No window vault through masonry, bunker slits, or blocked landings',()=>{
 for(const [kind,z,blocked] of [['home',0,false],['home',2.5,true],['bunker',0,false]]){
  const s=quiet(),o={kind,x:0,z:0,w:10,d:10,facing:0};
  o.room=layout(o);s.props=[o];
  if(blocked)s.props.push({kind:'wall',x:3.8,z,w:.5,d:2,h:3});
  refresh(s);
  const u=s.controlled=M.spawn(s,0,'rifle',6.2,z);u.angle=-Math.PI/2;
  M.jump(s,u);assert.equal(u.x,6.2);assert.ok(!u.vault)
 }
});
test('Tree branches allow firing after climbing, Space to drop and safe removal',()=>{
 const s=quiet(),tree={kind:'tree',x:0,z:0,w:.78,d:.78,h:5.6,height:8};
 s.props=[tree];refresh(s);
 const u=s.controlled=M.spawn(s,0,'rifle',0,1.5);
 assert.ok(M.jump(s,u));assert.ok(u.climb);
 assert.ok(!M.shoot(s,u,0,0,true));advance(s,1.3);
 assert.ok(!u.climb&&u.deck>3&&!M.inside(u.x,u.z,tree,u.r));
 assert.ok(M.shoot(s,u,Math.PI,0,true));assert.ok(M.jump(s,u));advance(s,1);
 assert.ok(!u.deck&&!u.lift&&!u.perch);
 u.angle=Math.atan2(-u.x,u.z);assert.ok(M.jump(s,u));advance(s,.5);assert.ok(u.climb);
 s.props=[];refresh(s);advance(s,1);assert.ok(!u.perch&&!u.deck&&!u.climb&&!u.lift)
});
test('Online tree climb and dismount synchronize to the client',()=>{
 const m=duel(),s=m.s;s.men=[];s.props=[{kind:'tree',x:0,z:0,w:.78,d:.78,h:5.6,height:9}];s.ground=()=>0;refresh(s);
 const u=M.spawn(s,0,'rifle',0,1.6);
 m.action(1,{op:'take',unit:u.id,rev:1});m.action(1,{op:'jump',unit:u.id});
 advance(s,1.3);
 const c=duel().s;receive(c,m.frame(0),1);
 assert.equal(c.men[0].onRoof,2);assert.ok(c.men[0].deck>3);
 m.action(1,{op:'jump',unit:u.id});advance(s,1);receive(c,m.frame(0),1);
 assert.ok(!c.men[0].onRoof&&!c.men[0].deck)
});
test('Iron Ridge permits vaults at open facade windows but keeps the stair wall solid',()=>{
 const s=M.create(1,79,0,true,'ridge');
 s.men=[];
 const panels=s.props.filter(o=>o.kind==='facade'&&o.i!==0&&!o.t);
 for(const wall of panels){
  const u=s.controlled=M.spawn(s,0,'rifle',wall.x+wall.i*1.2,wall.z);
  u.angle=-wall.i*Math.PI/2;
  M.jump(s,u);
  assert.equal(!!u.jump?.window,wall.i!==wall.house.sign)
 }
 assert.ok(panels.length>=2)
});
test('Rapid online stance presses cycle crouch, prone, stand and skip prone in fords',()=>{
 const m=duel(),s=m.s,u=M.army(s,0)[0];
 m.action(1,{op:'take',unit:u.id,rev:1});
 const press=(expected,pose='cycle')=>{
  m.action(1,{op:'pose',unit:u.id,pose});
  assert.equal(u.posture,expected);assert.equal(u.crouch,expected!=='stand')
 };
 press('kneel');press('prone');press('stand');
 press('prone','toggleProne');press('stand','toggleProne');
 s.biome.water=()=>({depth:.4});
 press('kneel');press('stand')
});
