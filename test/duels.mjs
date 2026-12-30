import {create,spawn,refresh,rng,tick,shoot,heading,eye} from '../sim.js';
import {useBlood} from '../engine.js';
useBlood(true);
// A rifleman reacts in 300 ms, tracks center mass 150 ms behind and shoots every 350 ms.
for(const level of [-2,-1,0,1,2])for(const distance of [12,25,40]){
 const s=create(level);s.props=[];s.ground=()=>0;s.points=s.major=[];s.aiOrders=s.aiBuy=Infinity;refresh(s);
 let wins=0,losses=0;
 for(let i=0;i<100;i++){
  s.men=[];s.random=rng(1543+3991*i);s.t=0;s.over=null;
  const p=s.controlled=spawn(s,0,'rifle',0,distance),bot=spawn(s,1,'rifle',0,0);
  const history=[];
  for(let j=0;j<400&&p.hp>0&&bot.hp>0;j++){
   history.push({x:bot.x,z:bot.z,height:eye(bot)});
   if(j>=12&&(j-12)%14===0){
    const q=history[j-6];
    shoot(s,p,heading(p,q),Math.atan2(q.height*.72-eye(p),Math.hypot(q.x,q.z-p.z)),true);
   }
   tick(s,.025);s.events.length=0
  }
  if(bot.hp<=0)wins++;
  if(p.hp<=0)losses++
 }
 console.log(s.rules.name,distance,{player:wins,bot:losses})
}
