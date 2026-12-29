import {test} from 'node:test';
import assert from 'node:assert/strict';
import {relative,bearing,contacts,badgePosition} from '../fieldmap.js';
import {create,spawn,refresh} from '../sim.js';

const at={x:12,z:37};
test('Compass stays heading-up through all four cardinal directions',()=>{
 for(let [i,delta] of [[0,[0,-10]],[1,[10,0]],[2,[0,10]],[3,[-10,0]]]){
  let a=i*Math.PI/2,p=relative({x:at.x+delta[0],z:at.z+delta[1]},at,a,2);
  assert.ok(Math.abs(p.x)<1e-6&&Math.abs(p.y+20)<1e-6);
  assert.equal(bearing(a),['000°','090°','180°','270°'][i])
 }
 assert.equal(bearing(-Math.PI/2),'270°');assert.equal(bearing(Math.PI*4),'000°');
 let east=relative({x:22,z:37},at,0);assert.equal(east.x,10);assert.equal(east.y,0)
});
function clear(){
 let s=create();s.props=[];s.men=[];refresh(s);
 let u=s.controlled=spawn(s,0,'rifle',0,32),v=spawn(s,1,'assault',0,12),known=new Map();
 const scan=(yaw=0,angle=.85)=>contacts(s,u,known,yaw,angle);
 return {s,u,v,known,scan}
}
test('Losing contact freezes a snapshot which expires after three seconds',()=>{
 let {s,v,known,scan}=clear();
 scan();assert.equal(known.get(v.id).z,12);
 s.t=1;v.z=11;scan(Math.PI);assert.equal(known.get(v.id).z,12);
 s.t=3.1;scan(Math.PI);assert.equal(known.size,0);
 scan();assert.equal(known.get(v.id).z,11);v.hp=0;scan();assert.equal(known.size,0)
});
test('Walls and smoke block both personal sight and squad reports',()=>{
 let {s,v,known,scan}=clear();let ally=spawn(s,0,'rifle',1,31);ally.aim=v;
 s.props.push({kind:'home',x:0,z:21,w:6,d:3,h:5});refresh(s);scan();assert.equal(known.size,0);
 s.props=[];refresh(s);s.smokes=[{x:0,z:21,r:4}];scan();assert.equal(known.size,0);
 s.smokes=[];scan(Math.PI);assert.ok(known.has(v.id))
});
test('Infantry sight range, tank range and view direction constrain red contacts',()=>{
 let {u,v,known,scan}=clear();v.z=-43;scan();assert.equal(known.size,0);
 u.kind='tank';scan();assert.ok(known.has(v.id));known.clear();
 v.z=14;v.x=10;scan(0,.2);assert.equal(known.size,0);scan();assert.equal(known.size,1)
});
test('Local sector labels leave room for the player and close contacts',()=>{
 const icons=[{x:0,y:0,r:11},{x:22,y:0,r:4}];
 let p=badgePosition({x:0,y:0},10,icons,false);
 for(let q of icons)assert.ok(Math.hypot(q.x-p.x,q.y-p.y)>q.r+10);
 let a={x:0,y:-65};assert.equal(badgePosition(a,10,icons,false),a)
});
