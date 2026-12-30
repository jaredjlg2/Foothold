import {blood,useBlood} from './engine.js';
import {create,plan,tick} from './sim.js';

export function trial(v4,steps=2400){
 useBlood(v4);
 const s=create(1,79,0,false,'saire'),samples=[];
 const start=performance.now();
 for(let i=0;i<steps;i++){
  if(i%200===0)plan(s,0);
  tick(s,.025);
  s.events.length=0;
  if(i%400===399)samples.push(s.men.map(u=>[u.id,u.x,u.z,u.hp]));
 }
 const ms=performance.now()-start;
 return {ms,state:JSON.stringify([samples,s.points.map(p=>p.owner),s.bases.map(b=>b.hp)])}
}

export async function compare(progress){
 const initial=!!blood,times=[[],[]];
 let reference,matched=true;
 try{
  for(let round=0;round<5;round++){
   for(const version of round%2?[1,0]:[0,1]){
    await progress(round,version);
    const {ms,state}=trial(!!version);
    reference??=state;
    matched&&=state===reference;
    if(round)times[version].push(ms)
   }
  }
  const median=times.map(a=>{a.sort((x,y)=>x-y);return (a[1]+a[2])/2});
  return {median,matched,times}
 }finally{useBlood(initial)}
}
