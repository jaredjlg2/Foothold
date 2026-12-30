import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../sim.js';
import * as L from '../squad.js';
import {forwardStart} from '../combat.js';

function field(n=3){
 let s=m.create(1,394);
 s.men=[];s.props=[];s.aiBuy=s.aiOrders=Infinity;m.refresh(s);
 let u=s.controlled=m.spawn(s,0,'rifle',0,32);
 let team=Array.from({length:n},(_,i)=>m.spawn(s,0,'rifle',i%2?-3:3,32+1.5*i));
 return {s,u,team,mark:{x:0,z:10,yaw:0},step:t=>advance(s,t)}
}
function advance(s,t){
 for(let j=0;j<Math.round(t*60)&&!s.over;j++){m.tick(s,1/60);s.events=[]}
}
test('F calls six close infantry and preserves other formations, armor and future map orders',()=>{
 let {s,u,team,step}=field(8),tank=m.spawn(s,0,'tank',-5,40),far=m.spawn(s,0,'assault',102,123);
 let point={x:70,z:-14};
 for(let a of [...team,tank,far])m.order(s,a,point.x,point.z);
 let prev=team[0].order;
 assert.ok(L.issue(s,'follow').ok);assert.equal(L.squad(s).length,6);
 for(let a of [tank,far,team[6],team[7]])assert.ok(!a.task&&a.order.x===70);
 u.z=14;step(5);
 assert.ok(team.slice(0,6).every(a=>m.dist(a,u)<10));
 assert.ok(team[0].x*team[1].x<0);
 L.releaseSquad(s,u);s.controlled=null;assert.equal(team[0].order,prev);
 assert.equal(team[0].task,null);
 s.controlled=u;L.issue(s,'hold');m.order(s,team[0],7,-22);
 assert.equal(team[0].task,null);assert.equal(team[0].posture,'stand');step(.6);
 assert.equal(team[0].order.x,7)
});
test('Take cover reaches distinct protected positions and gets down at the freight yard',()=>{
 let s=m.create();s.aiBuy=s.aiOrders=Infinity;let u=s.controlled=forwardStart(s);
 s.men=s.men.filter(a=>!a.side);s.arty=[];
 let group=L.issue(s,'cover',L.markAt(s,u.angle,u.pitch)).cmd.team;
 advance(s,7);
 assert.equal(group.length,3);
 for(let a of group){assert.ok(m.cover(s,a));assert.equal(a.posture,'kneel');assert.ok(a.height<1.1)}
 assert.ok(group.every(a=>group.every(b=>a===b||m.dist(a,b)>1)))
});
test('Cover has a kneeling fallback. Hold guards the current location and move replaces it',()=>{
 let {s,team,step,mark}=field();assert.match(L.issue(s,'cover',mark).text,/Kneeling/);
 let a=team[0],at={x:a.x,z:a.z};L.issue(s,'hold',mark);step(1);assert.equal(m.dist(at,a),0);
 assert.equal(a.posture,'kneel');L.issue(s,'move',mark);step(6);
 assert.ok(m.dist(a,mark)<3);assert.equal(a.task.role,'guard');assert.equal(a.posture,'kneel')
});
for(let [id,sign] of [['left',-1],['right',1]])test('Flank '+id+' splits into covering fire and a wide approach',()=>{
 let {s,team,step,mark}=field(4);let res=L.issue(s,id,mark);
 assert.equal(res.cmd.fire,2);
 let wing=team.filter(a=>a.task.role==='wide'),fire=team.filter(a=>a.task.role==='support');
 assert.equal(wing.length,2);assert.ok(wing.every(a=>a.order.x*sign>=8));
 step(1.1);assert.ok(fire.every(a=>a.ammo<8));
 step(7.9);assert.ok(wing.every(a=>a.x*sign>=6&&Math.abs(a.z-mark.z)<4&&a.task.role==='guard'));
 step(5.3);assert.ok(fire.every(a=>a.task.role==='guard'))
});
test('Suppression needs small arms, ammunition, range and clear sight. It ends automatically',()=>{
 let {s,team,step,mark}=field(1);let a=team[0];a.kind='rocket';assert.ok(!L.issue(s,'suppress',mark).ok);
 a.kind='rifle';let v=m.spawn(s,1,'rifle',0,10),b=m.spawn(s,1,'tank',5,9);v.cd=b.cd=100;
 a.ammo=0;m.reload(a);L.issue(s,'suppress',mark);step(1);assert.ok(v.suppressed<=0);
 s.smokes.push({x:1,z:20,t:3,r:7.8});step(1.6);assert.ok(v.suppressed<=0);
 s.smokes=[];step(.85);assert.ok(v.suppressed>0);assert.ok(b.suppressed<=0);
 step(7);assert.equal(a.task.role,'guard')
});
test('Focus uses a visible enemy, rejects an empty mark and ends on the kill',()=>{
 let {s,u,team,step,mark}=field();let v=m.spawn(s,1,'rifle',0,12);v.cd=100;
 assert.ok(!L.issue(s,'focus',mark).ok);
 let target=L.markAt(s,0,Math.atan2(m.ground(0,12)+1.26-m.ground(u.x,u.z)-m.eye(u),20));
 assert.equal(target.target,v);assert.ok(L.issue(s,'focus',target).ok);
 step(5);assert.ok(!v.hp);assert.equal(s.lead.xp,1);assert.ok(team.every(a=>a.task.role==='guard'&&!a.order))
});
test('Leadership shortens fire interval, speeds pin recovery and travels with the player',()=>{
 let {s,u,team,step}=field(2);
 let [a,b]=team;a.x=1;b.x=31;a.z=b.z=32;
 let v=m.spawn(s,1,'assault',16,14);v.cd=100;s.random=()=>.5;
 a.suppressed=b.suppressed=1;a.cd=b.cd=0;
 step(.05);assert.ok(a.led&&!b.led);assert.ok(a.suppressed<b.suppressed);
 step(.37);assert.ok(a.ammo===7&&b.ammo===7&&a.cd<b.cd);
 L.earn(s,3,'test');step(.1);assert.ok(b.led);assert.equal(L.radius(s),34);
 u.z=75;step(.1);assert.ok(!a.led&&!b.led);
 s.controlled=null;step(.1);assert.ok(!a.spirit&&!b.spirit)
});
test('A direct tank kill inspires nearby troops, a promotion unlocks Rally, and death briefly breaks leadership',()=>{
 let {s,u,team,step}=field(2),a=team[0];u.kind='rocket';u.cd=0;
 let tank=m.spawn(s,1,'tank',0,20);tank.hp=1;tank.cd=200;a.suppressed=3;
 assert.ok(m.shoot(s,u,0,0,true));assert.equal(tank.hp,0);assert.equal(s.lead.xp,3);
 assert.equal(a.inspired,12);assert.equal(a.suppressed,0);assert.match(L.rally(s),/6 XP/);
 L.earn(s,3,'test');step(12.3);assert.equal(a.inspired,0);
 a.suppressed=2;assert.match(L.rally(s),/2 inspired/);assert.equal(a.suppressed,0);assert.match(L.rally(s),/40s/);
 u.hp=1;s.shells=[{x:u.x,z:u.z,left:0,u:{side:1,kind:'rifle'}}];step(.05);assert.equal(u.hp,0);
 assert.ok(s.lead.shock>11);s.controlled=team[1];step(.1);
 assert.equal(a.inspired,0);assert.equal(a.spirit,0);assert.match(L.rally(s),/disrupted/);
 step(12);assert.ok(a.led);assert.equal(s.lead.xp,6);assert.equal(m.create().lead.xp,0)
});
test('Capture XP is personal and the final promotion speeds squad maneuvers',()=>{
 let {s,u,step}=field(1);
 u.x=s.major[1].x;u.z=s.major[1].z;step(6);assert.equal(s.lead.xp,2);
 step(1);assert.equal(s.lead.xp,2);
 function measure(xp){
  let {s,team,step,mark}=field(1);L.earn(s,xp,'test');L.issue(s,'move',mark);
  let a=team[0],start={x:a.x,z:a.z};step(1);return m.dist(start,a)
 }
 assert.ok(measure(10)>measure(9)*1.18)
});
test('Suppressors protect the approach and respect cover that fully blocks the lane',()=>{
 let {s,team,step,mark}=field(1),a=team[0],v=m.spawn(s,1,'assault',2,24);v.cd=90;
 assert.ok(m.dist(mark,v)>10);assert.ok(L.inLane(a,mark,v));
 L.issue(s,'suppress',mark);step(.38);
 assert.ok(v.suppressed>0);assert.equal(v.pinnedBy,s.lead.last.serial);
 s.props.push({x:2,z:27,h:4,w:18,d:2,kind:'home'});m.refresh(s);v.suppressed=0;
 step(.65);assert.ok(v.suppressed<=0)
});
test('A cancelled focus or impossible order leaves current instructions alone',()=>{
 let {s,team,mark}=field(1),a=team[0];L.issue(s,'follow',mark);
 let original=a.task;
 assert.ok(!L.issue(s,'focus',mark).ok);assert.ok(!L.issue(s,'left',{x:1,z:32,yaw:0}).ok);
 assert.equal(original,a.task);s.men=s.men.filter(o=>o!==a);assert.ok(!L.issue(s,'follow').ok)
});
test('An idle soldier stays upright after the hit timer ends',()=>{
 let {team,step}=field(1);team[0].hit=.16;step(15);assert.equal(team[0].hit,0)
});

test('Switching into a follower keeps the formation and restores prior orders on release',()=>{
 const {s,u,team}=field();
 m.order(s,u,23,30);
 const before=u.order;
 L.issue(s,'follow');
 const next=team[0];
 L.handoff(s,u,next);L.dismiss(next);s.controlled=next;
 assert.equal(u.task.leader,next);
 assert.equal(team[1].task.leader,next);
 assert.equal(s.lead.last.leader,next);
 L.releaseSquad(s,next);
 assert.equal(u.order,before);
 assert.equal(team[1].task,null)
})
test('Quick switch and roster include nearby tanks but skip occupied, dead and remote units',async()=>{
 const {roster,nearby,steerRoster}=await import('../transfer.js');
 const {s,u,team}=field(5);
 team[0].pilot=2;team[1].hp=0;team[4].z=110;
 const tank=m.spawn(s,0,'tank',0,33);
 const list=roster(s,u);
 assert.deepEqual(list,[tank,...team.slice(2,4)]);
 assert.equal(nearby(list,u),tank);
 assert.equal(nearby(list,u,[tank.id,team[2].id]),team[3]);
 tank.z=u.z+45;
 assert.ok(roster(s,u).includes(tank));
 tank.z+=.01;
 assert.equal(nearby([tank,team[4]],u),undefined);
 team[2].hp=team[3].hp=0;
 assert.deepEqual(roster(s,u),[]);
 const w={list:[...list,...list,...list,...list],x:0,y:0,index:8};
 steerRoster(w,45,0);
 assert.equal(w.index,9)
})

test('Hold Here finds a protected firing position and leaves it on Follow',()=>{
 const {s,u,team,step,mark}=field(1),a=team[0];
 s.props=[{kind:'wall',x:3,z:28,w:6,d:1,h:1.14}];m.refresh(s);
 L.issue(s,'hold',mark);step(2);
 assert.ok(a.z>28&&a.z<30);assert.equal(a.posture,'kneel');
 L.issue(s,'follow',mark);assert.ok(!a.post);assert.equal(a.task.leader,u)
});
