// Neutral test range. Both groups stay put and engage using their normal autonomous targeting.
import {create,spawn,refresh,rng,tick,army,order} from '../sim.js';
export function trials(ours,theirs,range,{rear=false,ap=false,skirts=false,advance=false}={}){
 let s=create(),win=0,loss=0;
 s.props=[];s.points=s.major=[];s.aiOrders=s.aiBuy=Infinity;refresh(s);
 for(let i=0;i<120;i++){
  s.men=[];s.random=rng(1543+3991*i);s.t=0;s.over=null;s.sides[0].hold=s.sides[1].hold=0;
  s.sides[0].ap=ap;s.sides[1].skirts=skirts;
  for(let [side,group] of [ours,theirs].entries())group.forEach((type,n)=>{
   let u=spawn(s,side,type,(n-(group.length-1)*.5)*9,side?0:range);u.cd=.1+s.random()*.48;
   if(rear&&side)u.hull=0;
  });
  if(advance)for(const u of army(s,1))order(s,u,0,range,army(s,0)[0]);
  for(let j=0;j<450&&army(s,0).length&&army(s,1).length;j++){tick(s,.05);s.events.length=0}
  if(!army(s,0).length)loss++;if(!army(s,1).length)win++
 }
 return {win,loss,draw:120-win-loss}
}
for(let [a,b,d,opt] of [
 [['sniper'],['rifle','rifle'],76,{advance:true}],[['sniper'],['assault'],76,{advance:true}],
 [['sniper'],['assault'],12],[['sniper'],['rifle'],18],[['sniper'],['rifle'],35],
 [['sniper'],['rifle'],50],[['sniper'],['rifle'],76],[['sniper'],['tank'],65],
 [['rifle'],['assault'],13],[['rifle'],['assault'],38],[['rifle'],['rocket'],26],
 [['rocket'],['tank'],34],[['rocket'],['tank'],34,{rear:true}],[['rocket','rocket'],['tank'],34],
 [['tank'],['tank'],47],[['tank'],['tank'],47,{ap:true}],[['assault'],['tank'],15]
])console.log(a.join('+'),'vs',b[0],d,opt||'',trials(a,b,d,opt))
