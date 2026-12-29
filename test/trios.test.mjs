import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Teams} from '../teams.js';
import {Match} from '../match.js';
import {UnitStream} from '../stream.js';
import {NetMotion} from '../netmotion.js';
import {create} from '../sim.js';
import {receive} from '../netstate.js';
const wire=x=>JSON.parse(JSON.stringify(x));
function room(){
 const t=new Teams();t.join({id:1});
 assert.equal(t.edit(2,1,{op:'trios',enabled:true}),false);
 assert.ok(t.edit(1,1,{op:'trios',enabled:true}));return t
}
test('3v3 reserves seats for six people, keeps team choices, and rejects an extra connection',()=>{
 const t=room();
 assert.equal(t.open,5);assert.equal(t.ready,false);assert.equal(t.bots.length,0);
 assert.ok(t.join({id:2}));assert.equal(t.people.get(2).side,1);
 assert.ok(t.edit(2,1,{op:'team',side:0}));
 for(let id=3;id<=6;id++){assert.equal(t.ready,false);assert.ok(t.join({id}))}
 assert.equal(t.people.get(2).side,0);
 assert.equal(t.open,0);assert.ok(t.ready);assert.deepEqual([t.count(0),t.count(1)],[3,3]);
 assert.ok(!t.join({id:7}));assert.ok(!t.edit(1,1,{op:'addAI',side:1}));
 assert.ok(t.edit(1,1,{op:'swap',a:1,b:3}));
 assert.equal(t.people.get(1).side,1);
 assert.ok(t.edit(1,1,{op:'trios',enabled:false}));
 assert.ok(t.join({id:7}));assert.ok(!t.edit(1,1,{op:'trios',enabled:true}));
 assert.equal(t.limit,4);assert.equal(t.people.size,7)
});
test('fill-in AI yield seats before launch but a manually added AI is reserved',()=>{
 const t=room();
 assert.ok(!t.edit(2,1,{op:'fill'}));assert.ok(t.edit(1,1,{op:'addAI',side:0}));
 assert.ok(t.edit(1,1,{op:'fill'}));assert.equal(t.open,4);assert.ok(t.ready);
 assert.equal(t.bots.filter(b=>b.fill).length,4);
 for(const side of [1,0]){assert.ok(t.edit(1,1,{op:'team',side}));assert.ok(t.ready)}
 assert.equal(t.join({id:2},{humanTeams:[0,1]}),false);
 for(let id=2;id<=5;id++)assert.ok(t.join({id}));
 assert.ok(t.ready);assert.equal(t.bots.length,1);
 assert.equal(t.bots[0].side,0);assert.ok(!t.join({id:6}));
 assert.ok(t.edit(1,1,{op:'removeAI',id:t.bots[0].id}));assert.ok(!t.ready);
 assert.ok(t.join({id:6}));assert.ok(t.ready);assert.ok(!t.bots.length)
});
test('switching from co-op or a full custom team never discards people',()=>{
 const t=new Teams();for(let id=1;id<=6;id++)t.join({id});
 assert.equal(t.count(0),4);assert.ok(t.edit(1,1,{op:'trios',enabled:true}));
 assert.equal(t.people.size,6);assert.deepEqual([t.count(0),t.count(1)],[3,3]);
 assert.ok(t.edit(1,1,{op:'split'}));assert.equal(t.limit,3);
 assert.ok(t.edit(1,1,{op:'trios',enabled:false}));assert.equal(t.limit,4);
 t.people.delete(5);t.people.delete(6);
 assert.ok(t.edit(1,1,{op:'trios',enabled:true}));assert.ok(t.edit(1,1,{op:'coop'}));
 assert.equal(t.limit,4);assert.equal(t.count(0),4);assert.equal(t.count(1),1)
});
test('six clients reconstruct independent team views including shots, movement, orders and reconnects',()=>{
 const t=room();t.edit(1,1,{op:'fill'});
 for(let id=2;id<=6;id++)t.join({id});
 const m=new Match(1,true,t.humans,t.bots,'ridge');
 const writers=[new UnitStream(),new UnitStream()];
 const players=t.humans.map(({id,side})=>({id,side,state:create(1,79,side,true,'ridge'),read:new UnitStream()}));
 let before=0,after=0,shots=0,changes=0;
 assert.equal(new Set([...m.players.values()].map(p=>p.unit)).size,6);
 for(let i=0;i<110;i++){
  if(i===22){m.remove(6);m.add(6,1);writers[1].reset();players[5].read=new UnitStream()}
  if(i===45)m.action(1,{op:'order',ids:[m.s.men[5].id],x:20,z:64});
  if(i===50)m.action(1,{op:'train',kind:'rifle'});
  if(i===78)m.s.men.at(-1).hp=0;
  for(const p of m.players.values()){
   const u=p.unit;if(!u)continue;
   m.action(p.id,{op:'input',unit:u.id,seq:i+1,angle:p.side?Math.PI:0,pitch:.09,keys:i%22<11?2:8,aim:true,trigger:i%13===0})
  }
  m.step(1/30);m.step(1/30);
  const f=m.frames();
  for(const side of [0,1]){
   const original=JSON.stringify(f[side]);before+=original.length;
   const message=JSON.stringify(writers[side].encode(f[side]));after+=message.length;
   const expected=JSON.parse(original);
   shots+=expected.events.filter(e=>e.type==='shot').length;
   if(!JSON.parse(message).men)changes++;
   for(const p of players.filter(p=>p.side===side)){
    const data=p.read.decode(JSON.parse(message));assert.deepEqual(data,expected);
    const local=receive(p.state,data,p.id);p.state.controlled=local.unit;
    if(local.unit)assert.equal(local.unit.side,0);
    p.state.events.length=0
   }
  }
 }
 console.log('3v3 snapshot bytes',{before,after,saved:Math.round(100*(1-after/before))+'%'});
 assert.ok(shots>0&&changes>170);assert.ok(after<before*.66)
});
test('remote players turn through the short arc, while local aim stays instant',()=>{
 const local={angle:.5,x:0,z:0,goalX:0,goalZ:0},a={...local,pilot:2,angle:3.1,pitch:.2,walk:0};
 const s={t:1,men:[a,local],controlled:local},net=new NetMotion();
 net.frame(s,local,0,1);s.t=1.066;a.angle=-3.1;a.pitch=.4;net.frame(s,local,0,1.066);
 net.draw(s,.016,1.078);assert.ok(Math.abs(a.angle-Math.PI)<.01);
 assert.ok(Math.abs(a.pitch-.3)<.001);assert.equal(local.angle,.5)
});
