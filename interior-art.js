import {box,group,tri,bake,cyl,crate} from './mesh.js';
import {layout} from './interiors.js';
const oak=0x574333,iron=0x343737,stone=0xaaa18b,brass=0xe7af4b;
export function nestArt(p){
 const r=layout({kind:'bunker',w:4.8,d:4,x:0,z:0,facing:0});
 for(const q of r.parts)box(p,q.x,q.y+q.h/2,q.z,q.w,q.h,q.d,0x817e71,'stone');
 for(const k of [-1,1]){
  box(p,1.01*k,1,2,.16,2,.09,iron,'steel');
  box(p,k*2.19,1.21,0,.51,.09,1.8,iron,'steel')
 }
 box(p,0,2.32,0,5,.14,4.2,0x565847,'stone');
 box(p,0,1.2,-1.8,3.33,.09,.56,iron,'steel');
 cyl(p,0,1.58,-1.95,.092,2.65,iron,'steel',12,1,Math.PI/2);
 cyl(p,0,1.58,-3.22,.13,.22,iron,'steel',12,1,Math.PI/2);
 box(p,0,2.05,1.7,.55,.07,.1,0xffde92,'lamp')
}
export function interiorArt(parent,chunk,r,buildable=false){
 const {x,z,w,d,base,kind,top,tower}=r,W=w/2,D=d/2;
 const seed=Math.floor(Math.abs(x*11+z*7))%4;
 const barn=['cabin','shed','farm'].includes(kind),mill=kind==='warehouse',church=kind==='church';
 const wall=barn?'wood':mill||seed===1&&!church?'brick':'stucco';
 const color=barn?0x937556:wall==='brick'?0xaa7153:[0xded1b8,0xcfc7b3,0xceb99b,0xc5bba9][seed];
 const shutter=[0x405e64,0x586045,0x80473b,0x44554c][seed];
 const low=group(chunk,x,base,z),high=group(parent,x,base,z),roof=group(high);
 if(!buildable)(parent.userData.storeys??=[]).push({r,high,roof});
 for(const q of r.parts){
  const y=q.y-base,p=q.style==='cap'?roof:y>top-.24?high:low,a=q.x-x,b=q.z-z;
  if(q.style==='crate'||q.style==='stack'){
   crate(p,a,.06,b,1.37);crate(p,a,1.08,b,q.style==='stack'?1.37:.65);continue
  }
  if(q.style==='pew'){
   box(p,a,.32,b,q.w,.56,.69,oak,'wood');
   box(p,a,.81,b+.24,q.w,.64,.18,oak,'wood');
   for(const k of [-1,1])box(p,a+k*(q.w/2-.08),.48,b,.16,.91,.7,0x805738,'wood');
   continue
  }
  const wood=q.style!=='wall'||tower;
  box(p,a,y+q.h/2,b,q.w,q.h,q.d,wood?0x856648:color,wood?'wood':wall)
 }
 if(!tower){
  box(low,0,-.24,0,w+.14,.61,d+.14,0x777263,'stone');
  box(low,0,.064,0,w-.5,.046,d-.5,0x917658,'wood');
  for(const [p,y] of [[low,0],[high,top]]){
   for(let i=-W+.44;i<W-.3;i+=.39)box(p,i,y+(y?0:.088),y&&i>W-2.1?1.13:0,.012,.008,d-.61-(y&&i>W-2.1?2.26:0),oak);
   for(const k of [-1,1]){
    box(p,k*(W-.31),y+.17,0,.09,.24,d-.61,oak,'wood');
    box(p,0,y+2.88,k*(D-.15),w+.19,.16,.46,oak,'wood');
    box(p,k*(W-.15),y+2.88,0,.46,.16,d+.19,oak,'wood');
    for(const j of [-1,1])box(p,k*(W-.13),y+1.46,j*(D-.13),.38,2.92,.38,barn?oak:stone,barn?'wood':'stone')
   }
   const beams=y?roof:p;
   for(let i=-D+2.6;i<D-.6;i+=2.45)box(beams,0,y+2.89,i,w-.55,.24,.17,oak,'wood');
   box(beams,0,y+2.74,.35,.38,.12,.38,iron,'steel');
   box(beams,0,y+2.64,.35,.22,.12,.22,0xffdc97,'lamp')
  }
  for(const a of r.windows){
   const {k,y,center,size,sill,lintel,side}=a,p=y?high:low;
   function trim(c,h,l,b,t,col,offset=0){
    const f=k*((side?W:D)-.15+offset);
    box(p,side?f:c,y+h,side?c:f,side?t:l,b,side?l:t,col,'wood')
   }
   for(const j of [-1,1]){
    trim(center+j*(size/2+.052),(sill+lintel)/2,.105,lintel-sill,.39,oak);
    if(sill&&!mill&&!church&&!barn)trim(center+j*(size/2+.29),1.8,.34,1.21,.08,shutter,.2)
   }
   trim(center,lintel+.072,size+.34,.15,.43,oak);
   if(sill)trim(center,sill-.055,size+.27,.11,.53,stone);
   else trim(center,.041,size,.08,.93,stone)
  }
  const eave=top+3.14,rise=mill?1.5:church?3.8:2.18,angle=Math.atan2(rise,W);
  for(const k of [-1,1]){
   const points=[-W,eave-.04,D*k,W,eave-.04,D*k,0,eave+rise,D*k];
   tri(roof,points,color,wall);
   tri(roof,[...points.slice(3,6),...points.slice(0,3),...points.slice(6)],color,wall);
   box(roof,k*W/2,eave+rise/2,0,Math.hypot(W,rise)+.65,.21,d+.73,seed%2||church?0x535865:0x97533c,'tile',0,0,-k*angle);
   box(roof,0,eave+.53,k*(D+.045),.79,.73,.1,shutter,'wood')
  }
  box(roof,0,eave+rise+.08,0,.33,.23,d+.82,oak,'tile');
  if(church){
   box(roof,0,9,D-2.2,3.45,5.6,3.45,stone,'stone');
   for(const k of [-1,1])for(const j of [-1,1])box(roof,k*1.46,12.71,D-2.2+j*1.46,.54,2.02,.54,stone,'stone');
   cyl(roof,0,12.47,D-2.2,.68,1.16,0x8d753d,'steel');
   box(roof,0,13.8,D-2.2,4,.32,4,iron,'tile');
   box(roof,0,14.9,D-2.2,.16,2,.16,oak);box(roof,0,15.18,D-2.2,1.06,.14,.16,oak)
  }else if(!mill){
   box(roof,-W*.55,eave+1.52,-D*.47,.78,2.86,.86,0x895e4a,'brick');
   box(roof,-W*.55,eave+2.97,-D*.47,.94,.19,1.02,stone,'stone')
  }
 }else if(kind==='waterTower'){
  for(const k of [-1,1])for(const j of [-1,1])box(roof,k*(W-.2),top+1.6,j*(D-.2),.15,3.2,.15,iron,'steel');
  cyl(roof,0,top+4,0,W,2.53,0x6e7069,'steel',18);
  for(const h of [2.78,4.97])cyl(roof,0,top+h,0,W+.09,.18,iron,'steel',18)
 }
 if(tower){
  for(const k of [-1,1]){
   const i=k*(W-.19),j=k*(D-.19);
   box(low,i,top-.33,0,.26,.31,d,oak,'wood');
   box(low,0,top-.33,j,w,.31,.26,oak,'wood');
   box(high,i,top+1.13,0,.42,.09,d+.06,oak,'wood');
   box(high,0,top+1.13,j,w+.06,.09,.42,oak,'wood');
   for(let h=.27;h<1.1;h+=.27){
    box(high,k*W,top+h,0,.02,.024,d,oak);
    box(high,0,top+h,k*D,w,.024,.02,oak)
   }
   for(const sign of [-1,1]){
    const a=sign*(W-.19);
    box(low,a,.14,j,.49,.48,.49,stone,'stone');
    box(low,a,top-1.64,j,.37,.21,.37,iron,'steel');
    box(low,a-sign*.65,top-1,j,1.91,.2,.2,oak,'wood',0,0,-sign*.79);
    box(low,a,top-1,j-k*.65,.2,.2,1.91,oak,'wood',k*.79);
    box(high,a,top+.54,j,.43,1.25,.43,oak,'wood');
    box(high,a,top+1.13,j,.45,.14,.45,iron,'steel')
   }
  }
 }
 const a=r.ladder.x-x,b=r.ladder.z-z-.68;
 for(const j of [-1,1]){
  box(low,a+j*.49,top/2,b,.106,top,.14,oak,'wood');
  box(high,a+j*.49,top+.44,b,.105,.88,.14,brass,'steel');
  for(let i=.34;i<top;i+=1.22)box(low,a+j*.49,i,b,.13,.19,.16,brass,'steel')
 }
 for(let i=.23;i<top;i+=.305)box(low,a,i,b,1,.068,.111,0xab9a7a,'steel');
 if(!buildable){high.remove(roof);bake(high);high.add(bake(roof))}
}
