import {rayBox} from './navigation.js';
import {obstacle} from './ridge-physics.js';

const types=new Set(['home','farm','cabin','church','warehouse','shed','tower','waterTower']);
const contains=(r,x,z,p=0)=>Math.abs(x-r.x)<r.w/2+p&&Math.abs(z-r.z)<r.d/2+p;
export function roomAt(s,u){return s.rooms?.find(r=>contains(r,u.x,u.z))}
export function defendRoom(s,p,side){
 const r=(s.defenseRooms||s.rooms).find(r=>contains(r,p.x,p.z));
 if(r?.ports?.length&&!r.tower&&(!r.owner||r.owner.side===side&&r.owner.hp>0))return r
}
export const TOWER_LIMIT=3;
export function towerLoad(s,r){
 return s.men.filter(u=>u.hp>0&&u.kind!=='plane'&&(u.deck>0||u.climb)&&contains(r,u.x,u.z)).length
}
export function ladderNear(s,u){
 const r=roomAt(s,u),l=r?.ladder;
 return l&&Math.hypot(l.x-u.x,l.z-u.z)<1.56?l:null
}
// One set of solid panels for the renderer, hitscan, grenades and walking.
export function layout(o,base=0){
 const {kind,x,z,w,d}=o,nest=kind==='bunker',tower=kind==='tower'||kind==='waterTower';
 const top=tower?(kind==='tower'?4.83:7.2):3.2;
 const field=!!o.building&&!nest&&!tower,upper=!nest&&!field,parts=[],blocks=[],windows=[];
 const r={kind,x,z,w,d,base,parts,blocks,windows,ports:[],doors:[],top,tower,nest};
 const swap=nest&&o.facing%2,sign=nest&&o.facing>=2?-1:1;
 function panel(a,b,y,width,depth,h,style){
  const p={x:x+sign*(swap?-b:a),z:z+sign*(swap?a:b),w:swap?depth:width,d:swap?width:depth,
   h,y:base+y,air:true,style,kind:'panel'};
  parts.push(p);
  if(y===0){
   // Merge adjacent sills and piers for ground navigation, preserving door gaps.
   const last=blocks.at(-1);
   if(style==='wall'&&last?.style==='wall'){
    if(last.x===p.x&&last.w===p.w&&Math.abs(Math.abs(last.z-p.z)-(last.d+p.d)/2)<.001){
     last.z=(last.z*last.d+p.z*p.d)/(last.d+p.d);last.d+=p.d;return
    }
    if(last.z===p.z&&last.d===p.d&&Math.abs(Math.abs(last.x-p.x)-(last.w+p.w)/2)<.001){
     last.x=(last.x*last.w+p.x*p.w)/(last.w+p.w);last.w+=p.w;return
    }
   }
   blocks.push({...p,roomWall:true,h:2.6})
  }
 }
 const W=(swap?d:w)/2,D=(swap?w:d)/2,t=nest?.42:.3;
 function face(side,k,y,height,door){
  const span=side?D:W,pos=k*((side?W:D)-t/2);
  const strip=(a,b,low,high,style='wall')=>{
   if(b-a<.001)return;
   const c=(a+b)/2;
   panel(side?pos:c,side?c:pos,y+low,side?t:b-a,side?b-a:t,high-low,style)
  };
  const openings=[];
  if(door)openings.push([0,nest?1.85:2.34,0,nest?2.08:2.48]);
  if(nest&&!door)openings.push([0,side?1.64:3.14,1.22,1.88]);
  if(!nest&&!tower){
   const count=Math.max(1,Math.floor(span/3));
   for(let j=0;j<count;j++)for(const dir of [-1,1]){
    const edge=door?1.17:0,bay=(span-edge)/count;
    openings.push([dir*(edge+bay*(j+.5)),Math.min(1.84,bay*.64),1.19,2.41])
   }
  }
  let cursor=-span;
  for(const [center,size,sill,lintel] of openings.sort((a,b)=>a[0]-b[0])){
   const a=center-size/2,b=center+size/2;
   strip(cursor,a,0,height);
   if(sill)strip(a,b,0,sill);
   strip(a,b,lintel,height);
   // Keep entry and firing points in world coordinates, including rotated nests.
   if(!y){
    const dx=sign*(swap?(side?0:-k):(side?k:0)),dz=sign*(swap?(side?k:0):(side?0:k));
    const a=side?k*W:center,b=side?center:k*D;
    const px=x+sign*(swap?-b:a),pz=z+sign*(swap?a:b);
    if(sill)r.ports.push({x:px-dx,z:pz-dz,dx,dz});
    else r.doors.push({x:px,z:pz,dx,dz})
   }
   if(!nest)windows.push({side,k,y,center,size,sill,lintel});
   cursor=b
  }
  strip(cursor,span,0,height)
 }
 for(const side of [false,true])for(const k of [-1,1]){
  if(!tower)face(side,k,0,nest?2.1:field?2.74:top,!side&&(!nest||k===1));
  if(upper)face(side,k,top,tower?1.16:3,false)
 }
 if(tower)for(const i of [-1,1])for(const j of [-1,1])panel(i*(W-.19),j*(D-.19),0,.32,.32,top,'post');
 if(upper){
  // Open hatch in the far right corner. The landing is clear on both levels.
  const a=W-1.26,b=-D+1.28;
  r.ladder={x:x+a,z:z+b,top};
  panel(-1.05,0,top-.19,w-2.1,d,.19,'floor');
  panel(W-1.05,1.13,top-.19,2.1,d-2.26,.19,'floor');
  if(!tower){
   panel(-W+1.06,D-1.04,0,1.43,1.38,1.24,'crate');
   if(kind==='church'){
    for(const k of [-1,1])for(let i=-1;i<=1;i++)panel(k*W*.54,3*i,0,W*.49,.7,1.13,'pew')
   }else if(kind==='warehouse'){
    for(const k of [-1,1])for(const i of [-1,1]){
     panel(k*W*.54,i*D*.38,0,1.43,1.38,1.22,'crate');
     panel(k*W*.54,i*D*.38+1.4,0,1.43,1.38,2.14,'stack')
    }
   }else if(d>9)panel(-W+1.32,0,0,2.64,.32,2.78,'wall')
  }
 }
 if(kind==='hq')panel(0,0,0,3.4,.44,2.74,'command');
 if(field)panel(-W+1.16,D-1.13,0,1.44,1.36,1.22,'crate');
 if(!tower){
  const roof=nest?2.1:field?2.74:top+3;
  panel(0,0,roof,w,d,nest?.3:.2,'cap');
  r.roof=base+roof+(nest?.3:.2)
 }
 return r
}
// Ridge houses use separate destructible facade modules and stairs.
export function defenseRooms(s){
 const rooms=s.rooms.filter(r=>r.ports?.length);
 if(!s.ridge)return rooms;
 const houses=new Map();
 for(const o of s.props){
  if(o.kind!=='facade')continue;
  const h=o.house;
  if(!houses.has(h))houses.set(h,{x:h.x,z:h.z,w:12,d:12,base:o.y,roof:o.y+o.h,
   ports:[],doors:[],blocks:s.blocks.filter(b=>b.house===h)});
  const r=houses.get(h);
  if(o.door)r.doors.push({x:o.x,z:o.z,dx:o.i,dz:o.j});
  else if(o.i!==h.sign||o.t!==0)r.ports.push({x:o.x-o.i,z:o.z-o.j,dx:o.i,dz:o.j})
 }
 return rooms.concat([...houses.values()].filter(r=>r.doors.length))
}
export function prepare(s){
 const terrain=s.ground,cells=new Map(),key=(i,j)=>i+256*j;
 s.props=s.props.map(o=>{
  if(!types.has(o.kind)||o.ruin)return o;
  const r=layout(o,terrain(o.x,o.z));
  for(let i=Math.floor((o.x-o.w/2-3)/16);i<=Math.floor((o.x+o.w/2+3)/16);i++)
   for(let j=Math.floor((o.z-o.d/2-3)/16);j<=Math.floor((o.z+o.d/2+3)/16);j++){
    const id=key(i,j);
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(r)
   }
  return {...o,room:r}
 });
 if(cells.size)s.ground=(x,z)=>{
  const list=cells.get(key(Math.floor(x/16),Math.floor(z/16)));
  if(!list)return terrain(x,z);
  let best=3,base;
  for(const r of list){
   const gap=Math.max(Math.abs(x-r.x)-r.w/2,Math.abs(z-r.z)-r.d/2);
   if(gap<=.35)return r.base;
   if(gap<best){best=gap;base=r.base}
  }
  if(best===3)return terrain(x,z);
  const t=(best-.35)/2.65;
  return base+(terrain(x,z)-base)*t*t*(3-2*t)
 }
}
export function roomHit(s,u,y,dx,dy,dz,d,target){
 let hit;
 for(const r of s.rooms||[]){
  if(r.owner&&(r.owner===u||r.owner===target)||rayBox(u.x,u.z,dx,dz,r)>=d)continue;
  for(const p of r.parts){
   const t=obstacle(s,p,u.x,y,u.z,dx,dy,dz,d);
   if(t<d){d=t;hit=r.owner||p}
  }
 }
 if(hit)return {hit,d}
}
export function touchesPanel(s,p){
 return s.rooms.some(r=>contains(r,p.x,p.z,.08)&&r.parts.some(q=>contains(q,p.x,p.z,.07)&&p.y>=q.y-.07&&p.y<=q.y+q.h+.07))
}
export function climbStep(u,dt){
 const c=u.climb;
 c.time+=dt;
 const t=Math.min(1,c.time/c.duration),f=Math.min(1,t*5);
 u.x=c.x+(c.startX-c.x)*(1-f);u.z=c.z+(c.startZ-c.z)*(1-f);
 u.deck=c.start+(c.end-c.start)*t;
 if(t===1){u.climb=null;u.repath=0;u.path=[]}
}
