import {create,spawn,refresh,rng,tick,shoot,heading,eye} from '../sim.js';
// A marksman tracks heads with a 150 ms delay and fires as fast as the M1 allows.
const mixed=['rifle','assault','rocket','rifle','assault'];
for(const count of [1,3,4,5])for(const distance of [12,25,40,55]){
 const s=create(1);s.props=[];s.ground=()=>0;s.points=s.major=[];s.aiOrders=s.aiBuy=Infinity;refresh(s);
 let wins=0,kills=0;
 for(let i=0;i<100;i++){
  s.men=[];s.random=rng(1543+3991*i);s.t=0;s.over=null;
  const p=s.controlled=spawn(s,0,'rifle',0,distance);p.cd=0;
  const squad=Array.from({length:count},(_,j)=>spawn(s,1,process.argv.includes('--mixed')?mixed[j]:'rifle',(j-(count-1)/2)*2.5,0));
  const history=[];
  for(let j=0;j<240&&p.hp>0;j++){
   const v=squad.find(a=>a.hp>0);if(!v)break;
   history.push(new Map(squad.map(a=>[a,{x:a.x,z:a.z,height:eye(a)}])));
   const q=history[Math.max(0,j-3)].get(v);
   shoot(s,p,heading(p,q),Math.atan2(q.height-eye(p),Math.hypot(q.x,q.z-p.z)),true);
   tick(s,.05);s.events.length=0
  }
  kills+=squad.filter(a=>a.hp<=0).length;
  if(squad.every(a=>a.hp<=0))wins++
 }
 console.log({count,distance,wipes:wins,meanKills:kills/100})
}
