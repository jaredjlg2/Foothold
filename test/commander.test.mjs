import test from 'node:test';
import assert from 'node:assert/strict';
import {create,army,hq,spawn,tick,train,refresh,MAX_STOPS} from '../sim.js';
import {ControlGroups,issueCommand,producer} from '../commander-orders.js';
import {Match} from '../match.js';

test('mixed groups survive snapshots and temporary pilots, lose dead members and reset between battles',()=>{
 const s=create(),g=new ControlGroups(),[a,b]=army(s,0),base=hq(s,0);
 g.assign(8,[a,base,hq(s,1)]);
 g.assign(8,[b,b],true);
 assert.deepEqual(g.resolve(s)[8],[a,base,b]);
 a.pilot=2;s.bases=s.bases.filter(u=>u!==base);
 assert.deepEqual(g.resolve(s)[8],[b]);
 const copy={...a,pilot:0};s.men=s.men.map(u=>u===a?copy:u);b.hp=0;
 assert.deepEqual(g.resolve(s)[8],[copy]);
 g.assign(8,[]);assert.equal(g.slots[8].size,0);
 assert.equal(new ControlGroups().resolve(s).flat().length,0)
});

test('nearest capture is shared by the formation and Shift queues distinct objectives',()=>{
 const s=create(),[a,b]=army(s,0),base=hq(s,0);
 a.x=0;b.x=20;a.z=b.z=0;
 s.points=[{x:10,z:0,owner:0},{x:0,z:0,owner:1,name:'West'},{x:12,z:0,owner:-1,name:'East'}];
 issueCommand(s,[a,b,base],'capture');
 for(const u of [a,b])assert.equal(u.order.capture,s.points[2]);
 issueCommand(s,[a,b,base],'capture',true);
 assert.equal(b.order.next[0].capture,s.points[1]);assert.equal(base.order,undefined);
 issueCommand(s,[a,b,base],'halt');assert.equal(a.order,null);assert.equal(b.order,null)
});

test('role hunting and direct focus track live targets without reassigning incompatible units',()=>{
 const s=create(),rocket=army(s,0).find(u=>u.kind==='rocket'),sniper=army(s,0).find(u=>u.kind==='sniper');
 const tank=spawn(s,1,'tank',rocket.x,rocket.z-8),rifle=spawn(s,1,'rifle',sniper.x,sniper.z-8);
 const dead=spawn(s,1,'rifle',sniper.x,sniper.z-2);dead.hp=0;
 issueCommand(s,[rocket,sniper],'hunt');
 assert.equal(rocket.order.target,tank);assert.equal(sniper.order.target,rifle);
 issueCommand(s,[rocket,sniper],'armor');assert.equal(sniper.order.target,rifle);
 issueCommand(s,[rocket,sniper],'focus',false,rifle);
 assert.equal(rocket.order.target,rifle);assert.equal(sniper.order.target,rifle);
 issueCommand(s,[rocket,sniper],'focus',false,hq(s,0));assert.equal(rocket.order.target,rifle);
 s.men=s.men.filter(u=>u.kind!=='tank');
 issueCommand(s,[rocket],'armor');assert.equal(rocket.order.mission,'armor');
 assert.equal(rocket.order.target,null)
});

test('visible focus overrides autonomous armor priority and AT grenadiers close to throwing range',()=>{
 const s=create();s.men=[];s.props=[];s.aiBuy=s.aiOrders=Infinity;refresh(s);
 const rocket=spawn(s,0,'rocket',0,20),at=spawn(s,0,'rifle',3,20);at.kit='atKit';
 const tank=spawn(s,1,'tank',3,-12),rifle=spawn(s,1,'rifle',0,10);
 issueCommand(s,[rocket],'focus',false,rifle);issueCommand(s,[at],'hunt');
 tick(s,.05);assert.equal(rocket.aim,rifle);assert.equal(at.order.target,tank);assert.ok(at.z<20)
});

test('online orders exclude occupied troops and buildings and use authoritative target IDs',()=>{
 const m=new Match(-2,false,[{id:1},{id:2}]),s=m.s,[a,b]=army(s,0),enemy=army(s,1)[0];
 m.action(2,{op:'take',unit:b.id,rev:1});
 const requests=[];s.request=(op,data)=>requests.push({op,...data});
 issueCommand(s,[a,b,hq(s,0)],'focus',false,enemy);
 assert.deepEqual(requests[0].ids,[a.id]);assert.equal(requests[0].target,enemy.id);
 delete s.request;m.action(1,requests[0]);assert.equal(a.order.target,enemy);assert.equal(b.order,null)
});

test('a full route rejects the whole queued command before any orders change',()=>{
 const s=create(),[a,b]=army(s,0);
 issueCommand(s,[a,b],'infantry');
 a.order.next=Array(MAX_STOPS-1).fill(a.order.target);
 assert.match(issueCommand(s,[a,b],'infantry',true).message,/full/);
 assert.equal(b.order.next,undefined)
});

test('selected production buildings are preferred only when friendly, ready and available',()=>{
 const s=create(),hq0=hq(s,0),other={...hq0,id:s.next++,queue:[]};s.bases.push(other);
 assert.equal(producer([other],'rifle'),other);
 assert.ok(train(s,0,'rifle',undefined,other.id));assert.equal(other.queue.length,1);
 assert.ok(train(s,0,'rifle',undefined,hq(s,1).id));assert.equal(hq0.queue.length,1);
 assert.equal(hq(s,1).queue.length,0);
 other.progress=.5;assert.equal(producer([other],'rifle'),undefined)
});
import {spec,units,atBase} from '../sim.js';
import {receive} from '../netstate.js';
import {useBlood} from '../engine.js';

function trainingField(){
 const s=create();s.men=[];s.props=[];s.ground=()=>0;s.aiOrders=s.aiBuy=Infinity;refresh(s);
 return s
}
function runTicks(s,n){for(let i=0;i<n;i++){tick(s,.025);s.events.length=0}}

for(const blood of [false,true])test('Hunt engages other threats, switches on sight and reacquires · '+(blood?'Blood':'JS'),t=>{
 useBlood(blood);t.after(()=>useBlood(false));
 const s=trainingField(),hunter=spawn(s,0,'rocket',0,20),soldier=spawn(s,1,'rifle',4,9);
 const armor=spawn(s,1,'tank',0,-14);
 for(const u of s.men)u.cd=99;
 s.smokes.push({x:0,z:-2,t:20,r:4});
 assert.match(issueCommand(s,[hunter],'armor').message,/Looking for nearest tank/);
 runTicks(s,1);assert.equal(hunter.aim,soldier);
 s.smokes=[];runTicks(s,14);assert.equal(hunter.aim,armor);
 armor.hp=0;runTicks(s,14);assert.equal(hunter.aim,soldier);assert.equal(hunter.order.mission,'armor');
 const replacement=spawn(s,1,'tank',0,-8);replacement.cd=99;runTicks(s,14);
 assert.equal(hunter.aim,replacement);assert.equal(hunter.order.target,replacement);
 issueCommand(s,[hunter],'halt');runTicks(s,1);assert.equal(hunter.order,null)
});

for(const kind of units)test(kind+' heals slowly at first and finishes after one training cycle',()=>{
 const s=trainingField(),u=spawn(s,0,kind,0,s.HQ-10);
 u.hp=u.max*.3;u.quiet=50;u.kills=5;
 const ticks=spec[kind].time*40;
 runTicks(s,ticks/2);assert.ok(u.hp>u.max*.3&&u.hp<u.max*.65);
 runTicks(s,ticks/2-1);assert.ok(u.hp<u.max);
 runTicks(s,1);assert.equal(u.hp,u.max)
});

test('retreat enters HQ before healing, then resumes a queued order after recovery',()=>{
 const s=trainingField(),u=spawn(s,0,'rifle',0,s.HQ-28);u.hp=27;u.quiet=20;
 issueCommand(s,[u],'retreat');issueCommand(s,[u],'capture',true);
 for(let i=0;i<300&&!atBase(s,u);i++){runTicks(s,1);assert.equal(u.hp,27)}
 assert.ok(atBase(s,u));runTicks(s,199);assert.ok(u.hp<u.max);assert.equal(u.order.mission,'retreat');
 runTicks(s,1);assert.equal(u.hp,u.max);assert.ok(u.order.capture);
 u.hp=50;runTicks(s,5);u.z=s.HQ-30;runTicks(s,1);assert.equal(u.recovery,null)
});

test('the server resolves friendly escorts and shares role orders only with allies',()=>{
 const m=new Match(1,false,[{id:1},{id:2}]),s=m.s;
 const [a,b]=army(s,0),enemy=army(s,1)[0];
 const order=(mission,escort)=>m.action(1,{op:'order',mission,escort,ids:[a.id],x:0,z:0});
 order('escort',enemy.id);assert.equal(a.order,null);
 order('escort',b.id);assert.equal(a.order.escort,b);
 const client=create();receive(client,JSON.parse(JSON.stringify(m.frame())),1);
 assert.equal(client.men.find(u=>u.id===a.id).order.escort.id,b.id);
 order('retreat');assert.equal(a.order.mission,'retreat');assert.ok(a.order.move);
 assert.ok(Math.abs(a.order.z-s.HQ)<17)
});

test('Squad slots 1-8 scope possession and infantry orders, leaving slot 9 for command',async()=>{
 const {roster}=await import('../transfer.js'),{issue}=await import('../squad.js');
 const s=create(),g=new ControlGroups(),[a,b,c]=army(s,0).filter(u=>u.kind==='rifle');
 g.assign(8,[a,b]);assert.equal(g.squadIndex(a),-1);
 g.assign(0,[a,b]);g.assign(7,[a,c,hq(s,0)]);
 assert.equal(g.squadIndex(a),7);
 s.controlled=a;s.squadIds=g.slots[g.squadIndex(a)];
 c.z=a.z-90;
 assert.deepEqual(roster(s,a),[c]);
 assert.deepEqual(issue(s,'follow').cmd.team,[c]);
 assert(!b.task);
 c.pilot=9;assert.deepEqual(roster(s,a),[]);
 c.pilot=0;c.hp=0;assert.deepEqual(roster(s,a),[])
});
test('Scroll picker wraps, renews its two-second deadline and recognizes clicks off the ring',async()=>{
 const {scrollRoster,hoverRoster}=await import('../transfer.js');
 const w={list:[1,2,3],index:-1,scrollOnly:true};
 scrollRoster(w,-1,50);assert.equal(w.index,2);assert.equal(w.until,2050);
 scrollRoster(w,1,1800);assert.equal(w.index,0);assert.equal(w.until,3800);
 globalThis.innerWidth=710;globalThis.innerHeight=665;
 try{
  hoverRoster(w,0,216);assert(w.outside);
  hoverRoster(w,0,-216);assert(!w.outside);
  hoverRoster(w,0,-108);assert(w.outside)
 }finally{delete globalThis.innerWidth;delete globalThis.innerHeight}
});
