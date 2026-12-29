import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../match.js';
import {NetMotion} from '../netmotion.js';

test('input acknowledgements are local to the pilot team and cannot supply a position',()=>{
 const m=new Match(0,true,[{id:1,side:0},{id:2,side:1}],[]);
 const u=m.players.get(2).unit,x=u.x;
 m.action(2,{op:'input',unit:u.id,seq:135,angle:0,pitch:0,keys:0,x:1000});
 assert.equal(m.frame(1).players[1].ack,135);
 assert.equal(m.frame(0).players[1].ack,0);
 assert.equal(u.x,x);
 m.action(2,{op:'take',unit:0,rev:1});
 assert.equal(m.frame(1).players[1].ack,0)
});

test('correction applies once, preserves unacknowledged movement and clears on takeover',()=>{
 const net=new NetMotion(),u={x:0,z:0,goalX:0,goalZ:0};
 const s={men:[u],controlled:u,t:1};
 net.frame(s,u,0,1);
 const ack=net.input(u);
 u.x=1;const next=net.input(u);
 s.t=1.06;u.goalX=-.12;net.frame(s,u,ack,1.06);
 for(let i=0;i<30;i++)net.draw(s,1/60,1.06+i/60);
 assert.ok(Math.abs(u.x-.88)<.002);
 s.t=1.12;u.goalX=.88;net.frame(s,u,next,1.12);
 net.draw(s,1/60,1.12);
 assert.ok(Math.abs(u.x-.88)<.002);
 const replacement={x:3,z:5,goalX:3,goalZ:5};
 s.controlled=replacement;s.men=[replacement];net.frame(s,replacement,0,1.18);
 net.draw(s,1/60,1.19);assert.equal(replacement.x,3);assert.equal(net.pending.length,0)
});

test('a delayed connection preserves a steady run and smooths other soldiers across uneven updates',()=>{
 const dt=1/60,v=5,local={x:0,z:0,goalX:0,goalZ:0},remote={...local,walk:0};
 const net=new NetMotion(),s={controlled:local,men:[local,remote],t:1};
 net.frame(s,local,0,0);
 let queue=[],oldSelf=0,oldOther=0,goal=0;
 let self=0,other=0,baselineSelf=0,baselineOther=0,n=0;
 for(let i=1;i<=360;i++){
  const before=[local.x,remote.x,oldSelf,oldOther];
  const time=i*dt;
  if(i%4===0){
   const jitter=[0,2,0,1,2,0,0,1,3,0][i/4%10];
   queue.push({at:i+10+jitter,ack:net.input(local),x:(i-1)*dt*v})
  }
  while(queue[0]?.at<=i){
   const p=queue.shift();
   goal=local.goalX=remote.goalX=remote.walk=p.x;s.t=1+p.x/v;
   net.frame(s,local,p.ack,time)
  }
  local.x+=v*dt;net.draw(s,dt,time);
  // 1.0.1 directly followed the latest packet with a fixed 72 ms lead.
  oldSelf+=v*dt;oldSelf+=(goal+.072*v-oldSelf)*(1-Math.exp(-dt*7));
  oldOther+=(goal-oldOther)*(1-Math.exp(-dt*24));
  if(i>60){
   const error=(after,before)=>Math.abs((after-before)/dt-v);
   self+=error(local.x,before[0]);other+=error(remote.x,before[1]);
   baselineSelf+=error(oldSelf,before[2]);baselineOther+=error(oldOther,before[3]);n++
  }
 }
 console.log('Mean absolute displayed speed error (m/s)',{self:self/n,baselineSelf:baselineSelf/n,other:other/n,baselineOther:baselineOther/n});
 assert.ok(self<baselineSelf*.35);assert.ok(other<baselineOther*.5);
 net.draw(s,dt,7);const stopped=remote.x;
 net.draw(s,dt,8);assert.equal(remote.x,stopped);
 assert.ok(remote.x<=goal+.076*v)
});

test('late arrivals do not replay a teleport or a vault',()=>{
 const net=new NetMotion(),a={x:0,z:0,goalX:0,goalZ:0,walk:0};
 const s={controlled:null,men:[a],t:1};net.frame(s,null,0,1);
 a.netSnap=true;a.goalX=43;s.t+=.066;net.frame(s,null,0,1.07);
 net.draw(s,.015,1.071);assert.equal(a.x,43);
 a.netSnap=false;a.goalX=65;s.t+=1;net.frame(s,null,0,2.07);
 net.draw(s,.015,2.071);assert.equal(a.x,65)
});
