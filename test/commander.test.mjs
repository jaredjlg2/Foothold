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
 issueCommand(s,[rocket],'armor');assert.equal(rocket.order.target,rifle)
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
