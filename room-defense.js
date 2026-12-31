import {near,rayBox,route} from './navigation.js';
import {dist,inside,heading,sight,engagementRange,travel,spec,posture} from './sim.js';

const offset=(p,n)=>({x:p.x+p.dx*n,z:p.z+p.dz*n});
const free=(s,u,p)=>!near(s,p.x,p.z).some(b=>inside(p.x,p.z,b,u.r+.025));

// The world grid is wider than some doorways. Use exact door centres and
// corners locally so paths through furniture never cut across a wall.
function localPath(s,u,r,goal,insideRoom){
 const pad=u.r+.09,nodes=[u,goal];
 const blocks=insideRoom?r.blocks:s.blocks.filter(b=>inside(b.x,b.z,r,13+Math.max(b.w,b.d)/2));
 const add=p=>{if((!insideRoom||inside(p.x,p.z,r,-pad))&&free(s,u,p))nodes.push(p)};
 for(const door of r.doors){
  if(!insideRoom)add(offset(door,1.2));
  add(offset(door,-1.2))
 }
 for(const b of blocks){
  if(!inside(b.x,b.z,r,3+Math.max(b.w,b.d)/2))continue;
  for(const i of [-1,1])for(const j of [-1,1])
   add({x:b.x+i*(b.w/2+pad),z:b.z+j*(b.d/2+pad)})
 }
 const cost=nodes.map(()=>Infinity),prev=[],done=new Set();cost[0]=0;
 while(true){
  let i=-1;
  for(let j=0;j<nodes.length;j++)if(!done.has(j)&&cost[j]<(cost[i]??Infinity))i=j;
  if(i<0)return null;
  if(i===1){
   const path=[];
   while(i){path.unshift(nodes[i]);i=prev[i]}
   return path
  }
  done.add(i);
  const a=nodes[i];
  for(let j=1;j<nodes.length;j++){
   const b=nodes[j],next=cost[i]+dist(a,b);
   if(done.has(j)||next>=cost[j])continue;
   if(blocks.some(o=>rayBox(a.x,a.z,b.x-a.x,b.z-a.z,o,u.r-.001)<1))continue;
   cost[j]=next;prev[j]=i
  }
 }
}
function chooseWindow(s,u,r,old){
 const range=engagementRange(s,u);
 const enemies=s.men.filter(v=>v.hp>0&&!v.aboard&&v.side!==u.side&&dist(v,r)<range+Math.max(r.w,r.d))
  .sort((a,b)=>dist(r,a)-dist(r,b)).slice(0,8);
 let best=Infinity,post;
 for(const p of r.ports){
  if(!free(s,u,p))continue;
  let score=dist(u,p)-(old===p?4:0);
  for(const a of s.men)if(a!==u&&a.hp>0&&a.side===u.side&&a.indoor?.post===p)score+=120;
  for(const v of enemies){
   if((v.x-p.x)*p.dx+(v.z-p.z)*p.dz<=0||dist(p,v)>range)continue;
   if(sight(s,{...u,x:p.x,z:p.z,height:1.61},v)){score-=70;break}
  }
  if(score<best){best=score;post=p}
 }
 return post
}
export function defendInside(s,u,r,dt){
 const insideRoom=inside(u.x,u.z,r);
 const state=u.indoor??={check:0,path:[]};
 if(state.room!==r||state.inside!==insideRoom){
  Object.assign(state,{room:r,inside:insideRoom,path:[],check:0,post:null})
 }
 if(!insideRoom){
  if(!state.path.length||state.stuck>.45||state.retry<s.t){
   const doors=r.doors.filter(d=>free(s,u,offset(d,1.6))).sort((a,b)=>dist(u,a)-dist(u,b));
   if(!doors.length)doors.push(...r.doors);
   const goal=offset(doors[0],1.6);
   let path;
   if(dist(u,goal)<11)for(const d of doors){
    path=localPath(s,u,r,offset(d,-1.2),false);
    if(path)break
   }
   state.path=path||route(s,u,goal,state.stuck>.45);state.retry=s.t+3;state.stuck=0
  }
 }else if(state.check<=s.t||state.stuck>.45){
  state.check=s.t+.75+(u.id%5)*.06;
  const post=chooseWindow(s,u,r,state.post);
  if(post&&(state.post!==post||state.stuck>.45||!state.path.length&&dist(u,post)>.32)){
   state.path=state.stuck>.45?route(s,u,post,true):localPath(s,u,r,post,true)||[];
   state.post=post;state.stuck=0
  }
 }
 const path=state.path;
 while(path.length&&dist(u,path[0])<.13)path.shift();
 const p=path[0];
 const settled=insideRoom&&state.post&&dist(u,state.post)<.34;
 u.ducking=!!(settled&&(!u.aim||u.reload>0));
 posture(u,u.ducking?'kneel':'stand');
 if(p){
  const yaw=heading(u,p),step=Math.min(dist(u,p),spec[u.kind].speed*dt*(u.suppressed>0?.45:.91));
  state.stuck=travel(s,u,step*Math.sin(yaw),-step*Math.cos(yaw))<step*.1?(state.stuck||0)+dt:0;
  if(!u.aim)u.angle=yaw
 }else if(settled&&!u.aim)u.angle=Math.atan2(state.post.dx,-state.post.dz);
 return settled
}
