import binary from './battle-wasm.js';

let instance;
export let blood=null;
export function useBlood(on){
 if(!on){blood=null;return}
 instance??=makeEngine();
 blood=instance
}

function makeEngine(){
 const bytes=Uint8Array.from(atob(binary),c=>c.charCodeAt(0));
 const e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
 e.__wasm_call_ctors?.();
 // Each simulation uses the same scratch space between synchronous calls.
 // Reserve all regions before taking views, since allocation can grow memory.
 const maxCells=1024*1024,maxRows=8192,maxHeap=8*12000+1;
 const alloc=n=>{
  const p=e.blood_alloc(n,16)>>>0;
  if(!p)throw Error('Blood workspace allocation failed');
  return p
 };
 const gridPtr=alloc(maxCells),prevPtr=alloc(maxCells*4),cost=alloc(maxCells*4),
  closed=alloc(maxCells),nodes=alloc(maxHeap*4),ranks=alloc(maxHeap*8);
 const slots=Array.from({length:3},()=>({ptr:alloc(maxRows*5*8)}));
 const shotPtr=alloc(maxRows*6*8),hitPtr=alloc(8);
 const memory=e.memory.buffer;
 const shotRows=new Float64Array(memory,shotPtr,maxRows*6),hit=new Float64Array(memory,hitPtr,1);
 let lastSolids,targets,indices;
 function trace(s,u,origin,y,dx,dy,dz,limit){
  if(lastSolids!==s.solids){
   targets=s.solids.filter(o=>!(o.hp<=0));
   if(targets.length>maxRows)throw Error('Obstacle capacity exceeded');
   indices=new Map();
   let j=0;
   for(const o of targets){
    indices.set(o,j/6);
    shotRows[j++]=o.x;shotRows[j++]=o.z;shotRows[j++]=o.w;shotRows[j++]=o.d;
    shotRows[j++]=s.ground(o.x,o.z);shotRows[j++]=o.h
   }
   lastSolids=s.solids
  }
  const index=e.trace(shotPtr,targets.length*6,origin.x,y,origin.z,dx,dy,dz,limit,indices.get(u)??-1,hitPtr,1);
  return [targets[index]??null,hit[0]]
 }
 const prev=new Int32Array(memory,prevPtr,maxCells);
 const cells=new Uint8Array(memory,gridPtr,maxCells);
 let lastGrid;
 for(const slot of slots)slot.data=new Float64Array(memory,slot.ptr,maxRows*5);
 function clear(s,items,a,b,pad,eye,rise){
  const sight=eye!==undefined;
  const slot=slots[sight?0:items===s.routeBlocks?1:2];
  if(items.length>maxRows)throw Error('Obstacle capacity exceeded');
  if(slot.items!==items){
   const data=slot.data;
   let i=0;
   slot.ids=new Map();
   for(const o of items){
    slot.ids.set(o,i/5);
    data[i++]=o.x;data[i++]=o.z;data[i++]=o.w;data[i++]=o.d;
    data[i++]=sight?s.ground(o.x,o.z)+o.h:0
   }
   slot.items=items
  }
  return !!e.clear(slot.ptr,items.length*5,a.x,a.z,b.x-a.x,b.z-a.z,pad,+sight,eye??0,rise??0,
   sight?slot.ids.get(a)??-1:-1,sight?slot.ids.get(b)??-1:-1)
 }
 function search(grid,w,h,start,x,z,coord){
  const n=grid.length;
  if(n>maxCells||start<0||start>=n||x<0||z<0||x>=w||z>=h)return null;
  if(grid!==lastGrid){cells.set(grid);lastGrid=grid}
  const end=e.search(gridPtr,n,prevPtr,n,cost,n,closed,n,nodes,maxHeap,ranks,maxHeap,w,h,start,x,z);
  const path=[];
  for(let t=end;t!==start&&t>=0;t=prev[t])path.push(coord(t));
  return path
 }
 return {clear,search,trace,slope:e.slope,score:e.score,arc:e.arc}
}
