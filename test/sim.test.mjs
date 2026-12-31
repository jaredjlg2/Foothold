import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../sim.js';
function advance(s,seconds,control){
 for(let j=0;j<Math.ceil(seconds*40)&&!s.over;j++){M.tick(s,.025,control);s.events.length=0}
}
function quiet(s){s.aiBuy=s.aiOrders=Infinity;return s}
test('Building needs land, supply and a friendly base or flag',()=>{
 let s=quiet(M.create());
 assert.equal(M.build(s,0,'barracks',0,161),false);
 assert.equal(M.build(s,0,'barracks',13,-50),false);
 assert.equal(s.sides[0].sup,290);assert.ok(M.build(s,0,'barracks',-15,157));
 assert.equal(s.sides[0].sup,180);assert.equal(M.train(s,0,'assault'),false);advance(s,9.1);
 assert.ok(M.train(s,0,'assault'));advance(s,6.1);assert.equal(M.army(s,0).length,12);
 assert.equal(M.army(s,0).at(-1).kind,'assault')
});
test('AI pays for a base, trains armor, and can defeat an idle player from Recruit through Veteran',()=>{
 for(let level=0;level<3;level++){
  let s=M.create(level),kinds=new Set(),armor=new Set();
  for(let i=0;i<19000&&!s.over;i++){
   M.tick(s,.025);s.events=[];
   assert.ok(s.sides[1].sup>=0&&s.sides[1].fuel>=0);
   for(let b of M.bases(s,1))kinds.add(b.kind);
   for(let u of M.army(s,1))if(u.kind==='tank'){assert.ok(s.t>=M.spec.motor.time+M.spec.tank.time-.05);armor.add(u.id)}
  }
  for(let kind of ['supply','barracks','motor'])assert.ok(kinds.has(kind),kind);
  assert.ok(armor.size>=1);assert.ok(s.sides[1].trained>0);
  assert.equal(s.over.winner,1)
 }
});
test('Capture sectors, collect income, win by draining enemy points',()=>{
 let s=quiet(M.create());s.men=M.army(s,0);
 for(let i=0;i<3;i++){let p=s.points[i];M.order(s,s.men[i],p.x,p.z)}
 advance(s,65);
 assert.deepEqual(s.major.map(p=>p.owner),[0,0,0]);
 assert.equal(M.income(s,0).sup,6);assert.ok(M.income(s,0).fuel>1.8);
 assert.equal(s.over,null);advance(s,240);
 assert.equal(s.over.winner,0)
});
test('Controlled tank can destroy the opposing headquarters with a clear shot',()=>{
 let s=quiet(M.create());let u=M.spawn(s,0,'tank',0,130);s.men=[u];s.controlled=u;
 u.x=0;u.z=-138;u.angle=0;s.points[1].owner=0;s.points[1].value=1;
 let b=M.hq(s,1);assert.equal(M.trace(s,u,0,0).target,b);
 const fire=u=>M.shoot(s,u,0,0,true);
 advance(s,64,fire);assert.ok(b.hp>0&&b.hp<b.max);assert.equal(s.over,null);
 advance(s,80,fire);assert.equal(s.over.winner,0);assert.equal(b.hp,0)
});
test('Cover obstructs a shot, taking control cancels orders, vault clears bags',()=>{
 let s=quiet(M.create()),u=s.men[0];s.men=[u];
 u.x=-5;u.z=134.35;M.order(s,u,-5,128);M.order(s,u,15,110,null,false,true);
 M.takeControl(u);s.controlled=u;assert.equal(u.order,null);advance(s,.5);assert.equal(u.z,134.35);
 assert.equal(M.trace(s,u,0,-.64).target.kind,'bags');assert.ok(M.vault(s,u));assert.ok(u.z<133-.55-u.r);advance(s,.6);
 const z=u.z;s.controlled=null;advance(s,3);assert.equal(u.z,z);
 M.order(s,u,-5,128);advance(s,3);assert.ok(u.z<129)
});
test('Artillery is disabled on both sides, even with surplus resources and radio technology',()=>{
 let s=quiet(M.create());
 assert.deepEqual(M.support,['smoke','ap','skirts']);assert.equal(M.ARTILLERY,false);
 for(let k of [0,1]){
  s.sides[k].sup=1000;s.sides[k].radio=true;
  assert.equal(M.reason(s,k,'research'),'Artillery disabled');
  assert.equal(M.reason(s,k,'barrage'),'Artillery disabled');
  assert.equal(M.artillery(s,k,0,k?161:-161),false);assert.equal(s.sides[k].sup,1000)
 }
 let a=s.men[0];s.arty.push({x:a.x,z:a.z,left:0,side:1});advance(s,.2);
 assert.equal(a.hp,a.max);assert.equal(s.arty.length,0)
});
test('All units move manually and only armed units can fire',()=>{
 for(let k of M.units){
  let s=quiet(M.create()),u=M.spawn(s,0,k,0,109);s.controlled=u;s.men=[u];
  advance(s,.3,(u,t)=>M.travel(s,u,0,-t));assert.ok(u.z<109);
  if(k==='hunter'){assert.ok(!M.shoot(s,u,0,0));advance(s,.55)}
  if(k==='transport'){assert.ok(!M.shoot(s,u,0,0));continue}assert.ok(M.shoot(s,u,0,0));
  assert.equal(u.ammo,M.spec[k].clip-1);M.reload(u);advance(s,4.2);assert.equal(u.ammo,M.spec[k].clip)
 }
});
test('Resource and collision invariants survive a long skirmish',()=>{
 let s=M.create(1);
 for(let j=0;j<12000&&!s.over;j++){
  if(j%243===0){M.train(s,0,'rifle');M.command(s,M.army(s,0),0,0)}
  M.tick(s,1/45);s.events.length=0;
  if(j%101===0)for(let u of s.men){
   assert.ok(Number.isFinite(u.x+u.z+u.hp));assert.ok(!s.blocks.some(o=>M.inside(u.x,u.z,o,u.r-.001)))
  }
 }
});
test('Armor angle, AP and side skirts make distinct matchups',()=>{
 let s=quiet(M.create()),tank=M.spawn(s,0,'tank',0,0);
 const hit=(x,z)=>M.armorMultiplier(s,tank,{x,z,kind:'tank',side:1});
 assert.ok(hit(0,-10)<hit(10,0));assert.ok(hit(0,10)>2*hit(0,-10));
 let side=hit(10,0),rear=hit(0,10);s.sides[0].skirts=true;
 assert.ok(hit(10,0)<side*.66);assert.equal(hit(0,10),rear);
 s.sides[1].ap=true;assert.equal(hit(0,10),rear*1.35);
});
test('Only one armor upgrade can be queued or researched',()=>{
 let s=quiet(M.create());s.sides[0].fuel=200;
 s.sides[0].sup=900;assert.ok(M.build(s,0,'motor',15,154));advance(s,19);
 assert.ok(M.train(s,0,'ap'));assert.equal(M.reason(s,0,'skirts'),'Armor choice locked');
 advance(s,19);assert.equal(s.sides[0].ap,true);assert.equal(M.train(s,0,'skirts'),false)
});
test('Smoke kit breaks sight and clears suppression then expires',()=>{
 let s=quiet(M.create()),u=s.men[0];s.men=[u];u.x=0;u.z=125;
 let v={x:0,z:103};assert.ok(M.sight(s,u,v));assert.ok(!M.smoke(s,u,0,114));
 u.suppressed=1;s.sides[0].smoke=true;assert.ok(M.smoke(s,u,0,114));assert.equal(u.suppressed,0);
 assert.ok(!M.sight(s,u,v));advance(s,12);assert.ok(M.sight(s,u,v));assert.ok(!M.smoke(s,u,0,114))
});
test('A tank routes over a bridge when ordered across the river',()=>{
 let s=quiet(M.create()),u=M.spawn(s,0,'tank',41,23);s.men=[u];
 M.order(s,u,76,23);let bridge=false;
 for(let j=0;j<1000;j++){
  M.tick(s,.025);if(Math.abs(u.x-57)<3){assert.ok(Math.abs(u.z)<6);bridge=true}
 }
 assert.ok(bridge);assert.ok(M.dist(u,{x:76,z:23})<3)
});
test('An MG nest pins exposed enemies in front, never behind',()=>{
 let s=quiet(M.create());s.men=[];M.spawn(s,0,'rifle',10,157);assert.ok(M.build(s,0,'bunker',16,157));advance(s,9);s.men=[];
 let v=M.spawn(s,1,'rifle',16,177);advance(s,.6);assert.ok(v.suppressed<=0);
 v.z=135;advance(s,.56);assert.ok(v.suppressed>0);assert.ok(v.hp>0)
});
test('Three kills earn a veteran reload and faster field recovery outside HQ',()=>{
 let s=quiet(M.create()),[rookie,vet]=s.men;s.men=[rookie,vet];vet.kills=3;
 for(let u of s.men){u.z=120;u.ammo=0;u.hp=30;M.reload(u)}
 assert.ok(vet.reload<rookie.reload);advance(s,11);
 assert.ok(vet.hp>rookie.hp);assert.ok(vet.ammo===M.spec.rifle.clip)
});
test('Auxiliary caches provide income without deciding control victory',()=>{
 let s=quiet(M.create());s.men=[];let before=M.income(s,0);
 for(let p of s.points)if(p.aux)p.owner=0;
 let after=M.income(s,0);assert.ok(after.sup>before.sup&&after.fuel>before.fuel);
 advance(s,94);assert.equal(s.over,null);assert.equal(s.sides[1].tickets,M.TICKETS)
});
test('MG firing arcs match north, east, south and west for both teams',()=>{
 for(let k=0;k<2;k++)for(let facing=0;facing<4;facing++){
  const s=quiet(M.create());s.men=[];s.props=[];s.ground=()=>0;M.refresh(s);
  const x=19,z=(k?-1:1)*153;
  M.spawn(s,k,'rifle',x-6,z);
  assert.ok(M.build(s,k,'bunker',x,z,undefined,facing));
  const b=M.bases(s,k,'bunker')[0];
  assert.deepEqual([b.w,b.d],facing%2?[4,4.8]:[4.8,4]);
  advance(s,8.5);s.men=[];
  const dx=[0,1,0,-1][facing]*11,dz=[-1,0,1,0][facing]*11;
  const v=M.spawn(s,1-k,'rifle',x-dx,z-dz);v.cd=100;
  advance(s,.65);assert.ok(v.suppressed<=0);assert.equal(v.hp,v.max);
  v.x=x+dx;v.z=z+dz;advance(s,.62);assert.ok(v.suppressed>0)
 }
});
test('The rotated footprint controls placement and malformed facings cost nothing',()=>{
 const s=quiet(M.create());s.men=[];s.props=[];M.refresh(s);
 M.spawn(s,0,'rifle',15,M.HQ);M.spawn(s,1,'assault',11,-157);
 assert.equal(M.canPlace(s,0,'bunker',8.5,M.HQ,0),'Ground obstructed');
 assert.equal(M.canPlace(s,0,'bunker',8.5,M.HQ,1),'');
 for(const facing of [-1,4,null,1.3,'2',{},NaN])assert.equal(M.build(s,0,'bunker',8.5,M.HQ,undefined,facing),false);
 assert.equal(s.sides[0].sup,290);
 assert.ok(M.build(s,1,'bunker',17,-157));
 assert.equal(s.bases.at(-1).facing,2)
});

test('MG construction needs living friendly infantry through completion and charges only once',()=>{
 const s=quiet(M.create());s.men=[];s.props=[];M.refresh(s);
 const x=16,z=157,side=s.sides[0],before=[side.sup,side.fuel];
 const soldier=M.spawn(s,0,'rifle',x+10.01,z);
 M.spawn(s,1,'assault',x-7,z);M.spawn(s,0,'tank',x+6,z);
 assert.match(M.canPlace(s,0,'bunker',x,z),/soldier within 10 m/);
 assert.equal(M.build(s,0,'bunker',x,z),false);
 assert.deepEqual([side.sup,side.fuel],before);
 s.men=[soldier];soldier.x=x+10;
 assert.ok(M.build(s,0,'bunker',x,z));
 const nest=s.bases.at(-1);advance(s,2);
 const progress=nest.progress;assert.ok(progress>0&&progress<1);
 soldier.x+=.1;advance(s,9);assert.equal(nest.progress,progress);
 soldier.x=x+5;soldier.hp=0;advance(s,.5);assert.equal(nest.progress,progress);
 M.spawn(s,0,'sniper',x-6,z);advance(s,6.5);
 assert.equal(nest.progress,1);assert.equal(side.built,1)
});
