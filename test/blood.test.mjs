import test from 'node:test';
import assert from 'node:assert/strict';
import {useBlood} from '../engine.js';
import {create,tick,trace,grenadePoint,grenadePath,sight,refresh} from '../sim.js';
import {route} from '../navigation.js';
import {compare} from '../benchmark.js';

for(const map of ['saire','pass','canal','ridge','six']){
 test('Blood equivalence on '+map,t=>{
  t.after(()=>useBlood(false));
  const s=create(1,79,0,false,map);
  for(let i=0;i<150;i++){
   if(i===75)refresh(s);
   const dest={x:Math.round(Math.sin(i*32)*s.X),z:Math.round(Math.cos(i*3)*s.Z)};
   const u=s.men[i%s.men.length],v=s.men[(i+12)%s.men.length];
   const [a,b]=[false,true].map(on=>{
    useBlood(on);
    const shot=trace(s,u,i*.261,-.3+i%15*.04);
    const g=grenadePath(s,u,i*.7,.05);
    return [route(s,u,dest),sight(s,u,v),shot.target?.id,shot.d,grenadePoint(g,.48)]
   });
   assert.deepEqual(b,a)
  }
  const states=[create(1,79,0,false,map),create(1,79,0,false,map)];
  for(let step=0;step<3200;step++){
   for(const [i,state] of states.entries()){
    useBlood(i===1);tick(state,.025);state.events.length=0
   }
   const [a,b]=states;
   assert.equal(a.men.length,b.men.length);
   assert.ok(a.men.every((u,j)=>u.x===b.men[j].x&&u.z===b.men[j].z&&u.hp===b.men[j].hp),'diverged at tick '+step)
  }
 })
}
test('paired benchmark compares equivalent simulations',async()=>{
 const result=await compare(()=>{});
 assert.equal(result.matched,true);
 assert.ok(result.median.every(t=>t>0))
});
