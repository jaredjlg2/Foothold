// Compare the same simple opening on both assisted levels and Recruit.
import {create,tick,army,command} from '../sim.js';
import {forwardStart} from '../combat.js';
import {laneOf} from '../maporders.js';
for(let level of [-2,-1,0])for(let front of [false,true]){
 let wins=0,losses=0,first=[],idle=[];
 for(let seed of [79,1,2,3,4]){
  let s=create(level,seed);
  if(front)s.controlled=forwardStart(s);
  for(let i=0;i<6000&&!s.over;i++){
   if(i===400){
    for(let [j,p] of s.major.entries()){
     let units=army(s,0).filter(a=>a!==s.controlled&&laneOf(a)===j);
     command(s,units,p.x,p.z)
    }
   }
   tick(s,.05);s.events.length=0
  }
  if(s.over?.winner===0){wins++;first.push(Math.round(s.t))}
  else if(s.over?.winner===1)losses++;else idle.push(seed)
 }
 console.log({level,front,wins,losses,secondsToWin:first,undecided:idle})
}
