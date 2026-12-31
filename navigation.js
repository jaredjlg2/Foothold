import {layout,defenseRooms} from './interiors.js';
import {blood} from './engine.js';
// Reuse the search workspace across units. Grid coordinates are local to the active map.
let prev=new Int32Array(),cost=new Float32Array(),closed=new Uint8Array();
export function rayBox(x,z,dx,dz,o,p=0){
 let lo=0,hi=Infinity;
 if(Math.abs(dx)<1e-7){if(Math.abs(x-o.x)>o.w/2+p)return Infinity}
 else{let q=(o.x-x)/dx,u=(o.w/2+p)/Math.abs(dx);lo=Math.max(lo,q-u);hi=Math.min(hi,q+u)}
 if(Math.abs(dz)<1e-7){if(Math.abs(z-o.z)>o.d/2+p)return Infinity}
 else{let q=(o.z-z)/dz,u=(o.d/2+p)/Math.abs(dz);lo=Math.max(lo,q-u);hi=Math.min(hi,q+u)}
 return lo<=hi?lo:Infinity
}
export function refresh(s){
 // A destroyed watchtower takes its ladder and deck with it.
 for(const r of s.rooms||[])if(r.tower&&r.owner&&(r.owner.hp<=0||!s.bases.some(b=>b.id===r.owner.id))){
  for(const u of s.men)if((u.deck||u.climb)&&Math.abs(u.x-r.x)<r.w/2&&Math.abs(u.z-r.z)<r.d/2){
   u.deck=0;u.climb=null;u.path=[]
  }
 }
 s.rooms=s.props.filter(o=>o.room).map(o=>o.room);
 s.solids=s.props.filter(o=>!o.room);
 for(const b of s.bases)if(b.hp>0){
  if(b.progress===1&&b.kind!=='cannon')s.rooms.push({...layout(b,s.ground(b.x,b.z)),owner:b});
  else s.solids.push(b)
 }
 s.blocks=s.ridge?s.solids.filter(o=>!o.air&&!o.pass&&!o.routeOnly):s.solids;
 s.sightBlocks=s.blocks;
 s.blocks=s.blocks.concat(s.rooms.flatMap(r=>r.blocks),s.props.length?s.biome?.deep||[]:[]);
 s.routeBlocks=s.ridge?s.blocks.concat(s.props.filter(o=>o.routeOnly)):s.blocks;
 s.defenseRooms=defenseRooms(s);
 s.grids={};s.cells={};
 for(let o of s.blocks)for(let j=Math.floor((o.z-o.d/2-3)/12);j<=Math.floor((o.z+o.d/2+3)/12);j++)
 for(let i=Math.floor((o.x-o.w/2-3)/12);i<=Math.floor((o.x+o.w/2+3)/12);i++)(s.cells[j*100+i]??=[]).push(o);
 for(let u of s.men)u.repath=0
}
export const near=(s,x,z)=>s.cells[Math.floor(z/12)*100+Math.floor(x/12)]||[];
// Refine only the part near a doorway or a stalled unit. Centre the grid
// on the unit so a soldier against a wall starts on the correct side.
function detailRoute(s,u,dest,barriers){
 const step=.4,dx=dest.x-u.x,dz=dest.z-u.z;
 const scale=Math.min(1,28/Math.hypot(dx,dz));
 const gx=Math.round(dx*scale/step),gz=Math.round(dz*scale/step);
 const x0=32-Math.min(gx,0),z0=32-Math.min(gz,0);
 const W=65+Math.abs(gx),H=65+Math.abs(gz),grid=new Uint8Array(W*H);
 const coord=i=>({x:u.x+(i%W-x0)*step,z:u.z+(Math.floor(i/W)-z0)*step});
 const local=[],pad=u.r+.065;
 for(const o of barriers){
  const x=x0+(o.x-u.x)/step,z=z0+(o.z-u.z)/step;
  const w=(o.w/2+pad)/step,d=(o.d/2+pad)/step;
  if(x+w<0||z+d<0||x-w>=W||z-d>=H)continue;
  local.push(o);
  const left=Math.max(0,Math.ceil(x-w)),right=Math.min(W-1,Math.floor(x+w));
  for(let j=Math.max(0,Math.ceil(z-d));j<=Math.min(H-1,Math.floor(z+d));j++)
   grid.fill(1,j*W+left,j*W+right+1)
 }
 for(let i=0;i<W;i++)if(Math.abs(u.x+(i-x0)*step)>s.X)
  for(let j=0;j<H;j++)grid[j*W+i]=1;
 for(let j=0;j<H;j++)if(Math.abs(u.z+(j-z0)*step)>s.Z)grid.fill(1,j*W,(j+1)*W);
 const clear=(a,b,p)=>!local.some(o=>rayBox(a.x,a.z,b.x-a.x,b.z-a.z,o,p)<1);
 // A unit pressed against a jamb may need to step away before turning.
 const start=x0+z0*W;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const next=start+i+j*W;
  if(!clear(u,coord(next),u.r-.0001))grid[next]=1
 }
 const path=searchJS(grid,W,H,start,x0+gx,z0+gz,coord);
 const result=[];
 let from=u;
 while(path.length){
  let i=path.length-1;
  if(!clear(from,path[i],u.r-.0001))break;
  while(i&&clear(from,path[i-1],pad-.01))i--;
  from=path[i];result.push(from);path.length=i
 }
 if(scale===1&&clear(from,dest,u.r+.005)&&Math.hypot(from.x-dest.x,from.z-dest.z)>.01)result.push(dest);
 return result
}
export function route(s,u,dest,recover=false){
 const {X,Z}=s,W=X+1,H=Z+1,N=W*H;
 const coord=i=>({x:(i%W)*2-X,z:Math.floor(i/W)*2-Z});
 // The two-metre grid can skip a thin doorway or wall. Route reinforcements
 // around completed bases, keeping normal infantry orders free to enter them.
 const key=u.kind==='hunter'||u.kind==='tank'||u.kind==='transport'?'armor':dest.rally?'rally':'foot';
 const barriers=key==='armor'?(s.grids.gates??=s.routeBlocks.concat(s.tankGates||[],s.rooms)):
  key==='rally'?(s.grids.baseBlocks??=s.routeBlocks.concat(s.rooms.filter(r=>r.owner))):s.routeBlocks;
 let pad=u.r+.085,grid=s.grids[key];
 const clear=(a,b)=>blood?blood.clear(s,barriers,a,b,pad):!barriers.some(o=>rayBox(a.x,a.z,b.x-a.x,b.z-a.z,o,pad)<1);
 if(clear(u,dest))return [dest];
 const inRoom=p=>s.defenseRooms.some(r=>Math.abs(p.x-r.x)<r.w/2+.1&&Math.abs(p.z-r.z)<r.d/2+.1);
 const indoors=key==='foot'&&(inRoom(u)||inRoom(dest)&&Math.hypot(dest.x-u.x,dest.z-u.z)<28);
 if(indoors||recover){
  const fine=detailRoute(s,u,dest,barriers);
  if(fine.length){
   const last=fine.at(-1);
   if(Math.hypot(dest.x-u.x,dest.z-u.z)>28&&Math.hypot(u.x-last.x,u.z-last.z)>5)
    return fine.concat(coarseRoute({...u,x:last.x,z:last.z}));
   return fine
  }
 }
 return coarseRoute(u);
 function coarseRoute(u){
  if(!grid){
   grid=s.grids[key]=new Uint8Array(N);
   for(let o of barriers){
    let p=key==='armor'?1.9:.62;
    for(let j=Math.max(0,Math.ceil((o.z+Z-o.d/2-p)/2));j<=Math.min(H-1,Math.floor((o.z+Z+o.d/2+p)/2));j++)
     for(let i=Math.max(0,Math.ceil((o.x+X-o.w/2-p)/2));i<=Math.min(W-1,Math.floor((o.x+X+o.w/2+p)/2));i++)grid[i+j*W]=1;
   }
  }
  let a=Math.round((u.x+X)/2)+Math.round((u.z+Z)/2)*W,bx=Math.round((dest.x+X)/2),bz=Math.round((dest.z+Z)/2);
  const path=blood?.search(grid,W,H,a,bx,bz,coord)??searchJS(grid,W,H,a,bx,bz,coord);
  let result=[],from=u;
  while(path.length){
   let i=path.length-1;
   for(let j=i-1;j>=0;j--){if(!clear(from,path[j]))break;i=j}
   from=path[i];result.push(from);path.length=i
  }
  return result
 }
}

function searchJS(grid,W,H,a,bx,bz,coord){
 const N=grid.length;
 if(prev.length<N){prev=new Int32Array(N);cost=new Float32Array(N);closed=new Uint8Array(N)}
 let open=[];
 function push(t,d){
  let i=open.length;while(i&&open[(i-1)>>1][1]>d){open[i]=open[(i-1)>>1];i=(i-1)>>1}open[i]=[t,d]
 }
 function pop(){
  let ans=open[0][0],v=open.pop();
  if(!open.length)return ans;
  let i=0;
  while(i*2+1<open.length){
   let c=i*2+1;if(c+1<open.length&&open[c+1][1]<open[c][1])c++;
   if(open[c][1]>=v[1])break;open[i]=open[c];i=c
  }open[i]=v;return ans
 }
 prev.fill(-1,0,N);cost.fill(Infinity,0,N);closed.fill(0,0,N);push(a,0);cost[a]=0;
 let best=a,mind=Infinity,limit=0;
 while(open.length&&limit++<12000){
  let t=pop();if(closed[t])continue;closed[t]=1;
  let x=t%W,z=Math.floor(t/W),ds=Math.hypot(bx-x,bz-z);
  if(ds<mind){best=t;mind=ds}if(ds<.5)break;
  if(mind<6&&grid[bx+bz*W]&&limit>150+cost[best]*3)break;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   let n=t+i+j*W;
   if(x+i<0||x+i>=W||z+j<0||z+j>=H||closed[n]||grid[n]||i*j&&t!==a&&(grid[t+i]||grid[t+j*W]))continue;
   let g=cost[t]+(i*j?1.4142:1);if(g>=cost[n])continue;
   prev[n]=t;cost[n]=g;push(n,g+Math.hypot(bx-x-i,bz-z-j)*1.16)
  }
 }
 let path=[];for(let t=best;t!==a&&t>=0;t=prev[t])path.push(coord(t));
 return path
}
