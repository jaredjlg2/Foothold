// Iron Ridge scenery. Use the very same grid, ramp planes and wall modules as combat.
import * as T from 'three';
import {V,PI,box,group,bar,cyl,ell,sack,rock,bake,canvas,crate,iron,coal,metal} from './mesh.js';
import {ridgeRoads,emplaced,DECK,DEPTH,cut,trenchBays,bay,houses} from './ridge.js';
import {rng} from './sim.js';
const lightPoints=[],signs=new Map(),both=[-1,1];
function plaque(w,x,y,z,yaw,label,width=2.23){
 if(!signs.has(label)){
  const map=canvas(512,112,(c,W,H)=>{
   c.fillStyle='#353e35';c.fillRect(0,0,W,H);c.strokeStyle=c.fillStyle='#eacb91';c.lineWidth=4;c.strokeRect(6,6,W-12,H-12);
   c.font='bold 67px Georgia';c.textAlign='center';c.fillText(label,W/2,78,460);
   const r=rng(9);for(let n=0;n<900;n++){c.fillStyle=r()>.63?'#100e0c53':'#dba76c29';c.fillRect(r()*W,r()*H,r()*7,2)}
  });
  signs.set(label,new T.MeshStandardMaterial({map}))
 }
 let p=new T.Mesh(new T.PlaneGeometry(width,width*112/512),signs.get(label));
 p.position.set(x,y,z);p.rotation.y=yaw;p.receiveShadow=true;w.add(p)
}
function lamp(p,x,y,z){
 lightPoints.push(p.localToWorld(V(x,y,z+(z<0?-.48:.48))));
 cyl(p,x,y+.16,z,.15,.1,coal,'steel',8,.5);
 cyl(p,x,y,z,.089,.25,0xffd38d,'lamp',8);
 cyl(p,x,y-.15,z,.12,.07,iron,'steel',8);
 for(let k of both)box(p,x+.106*k,y,z,.016,.3,.022,coal,'steel')
}
function trenches(s,w,r){
 let sections={};
 function patch(x,z){
  const id=Math.floor((x+12)/24)+'/'+Math.floor((z+12)/24);
  return sections[id]??=group(w)
 }
 const timber=()=>[0xbfa080,0xae9372,0xd6b191,0x9c8368,0xc49f76][Math.floor(r()*5)];
 for(const c of trenchBays){
  let {x,z}=c,dir=c.ramp||[0,0],q=group(patch(x,z),x,12-cut(c,x,z),z);
  // Local +z goes up the inclined plane. Boards meet the adjoining bay flush.
  let along=dir[0]||(!c.ramp&&bay(x+4,z)&&!bay(x,z-4));
  let grade=c.ramp?(c.step?1.01:DEPTH)/4:0,m=Math.sqrt(1+grade**2);
  q.rotation.y=c.ramp?Math.atan2(dir[0],dir[1]):along?PI/2:0;
  const p=group(q);p.rotation.x=-Math.atan(grade);
  box(p,0,-.156,0,4.03,.3,4.05*m,0x493726,'stone');
  for(let k of both)box(p,k*.63,.014,0,.18,.09,4*m,0x34271d,'wood');
  for(let i=0;i<12;i++){
   let a=(i-5.5)*m/3;
   box(p,(r()-.5)*.17,.053,a,1.79+r()*.24,.073,.299*m,timber(),'wood',0,(r()-.5)*.027,(r()-.5)*.022);
   let x=(r()<.5?-1:1)*(1.09+r()*.81);
   rock(p,x,.01,a,.12+r()*.28,.06+r()*.13,.18+r()*.25,r()>.44?0x5f5144:0x443426,'body',r()*.38,r()*3)
  }
 }
 for(let o of s.props)if(o.kind==='revet'){
  let {x,y,z,h,i,j}=o;
  let p=group(patch(x,z),x,y,z);p.rotation.y=Math.atan2(-i,-j);
  box(p,0,h*.48,0,4.03,h*1.04,.19,0x30251c,'stone');
  const lines=h>1.4?7:4;
  for(let n=0;n<lines;n++){
   box(p,0,(n+.5)*h/lines,.11,4.02,h/lines-.016,.091,timber(),'wood',0,0,(r()-.5)*.007)
  }
  box(p,0,h-.02,0,4.03,.116,.48,0x594633,'wood');
  for(let d of [-1.8,1.8]){
   box(p,d,h*.51,.2,.18,h+.21,.21,timber(),'wood',0,0,(r()-.5)*.04);
   for(let a of [.19,.79])cyl(p,d,a*h,.318,.033,.046,iron,'steel',6,1,PI/2)
  }
  if(o.c.ramp)continue;
  for(let n=0;n<6;n++)rock(p,(n-2.5)*.76,h-.18,-.57,.9+r()*.65,.24+r()*.3,.82+r()*.45,r()<.5?0x605442:0x514738,'stone',.08,r(),r()*.17);
  if(Math.abs(z)===10&&!x){
   for(let a of [-1.34,-.67,0,.67,1.34]){
    box(p,a,h+.24,-.57,.067,.87,.064,iron,'steel',0,0,a*.09);
    bar(p,V(a-.4,h+.31,-.56),V(a+.38,h+.5,-.57),.012,coal,'steel');
    bar(p,V(a-.38,h+.54,-.55),V(a+.38,h+.27,-.57),.012,coal,'steel')
   }
  }
  if(r()<.55){
   for(let n=0;n<4;n++)sack(p,n-1.48,h+.119,-.34,1.19,.33,.75,r()<.5?0x938265:0x796c56,'cloth',.16*r(),r()*.19,.12*r()-.06)
  }else{
   bar(p,V(-2,h-.18,.33),V(0,h-.39,.35),.018,coal,'steel');
   bar(p,V(0,h-.39,.35),V(2,h-.18,.33),.018,coal,'steel')
  }
  if(r()<.2||(!x&&Math.abs(z)===10))lamp(p,1.52,h-.41,.39);
  if(r()<.21){
   box(p,-1.81,.72,.36,.221,1.97,.08,0x513c29,'wood',0,0,-.74);
   for(let i=0;i<4;i++)box(p,-1.69,.29+i*.29,.331,.12,.17,.05,0xd6b47b,'wood')
  }
 }
 for(let k of both){
  const yaw=k<0?PI:0;
  plaque(w,0,11.47,10.4*k,yaw,'← HILL 317');
  plaque(w,0,11.48,26.4*k,yaw,'317   ↓');
  for(let j of both)plaque(w,16*j,14.57,32.64*k,k>0?PI:0,'MG   /   0'+(j===k?1:2),2.05)
 }
 const tiles=[];
 for(let [key,p] of Object.entries(sections)){
  const [x,z]=key.split('/').map(Number);tiles.push({x:x*24,z:z*24,p:bake(p)})
 }
 return tiles
}
function bunkers(s,w){
 const tops=[];
 for(let k of both)for(let j of both){
  const x=16*j,z=36*k,p=group(w,x,12,z);p.rotation.y=k<0?PI:0;
  const cap=group(w,x,15.18,z);
  box(cap,0,.29,0,9,.58,7,0x968e7a,'stone');
  box(cap,0,.62,0,8.83,.13,6.87,0x645d47,'stone');
  tops.push({x,z,p:bake(cap)});
  const wall=(a,b,c,d,e,f)=>box(p,a,b,c,d,e,f,0x888776,'stone');
  for(const n of both){
   wall(n*4,1.6,0,.64,3.2,6);
   wall(n*2.7,1.6,-3,2.6,3.2,.6);
   wall(n*3.675,1.59,3,.65,3.2,.72);
   box(p,n*1.52,1.4,-2.68,.14,2.8,.13,iron,'steel');
   for(let b=0;b<6;b++)box(p,n*1.52,.76+b*.31,-2.58,.14,.095,.09,0xbb984e,'body');
   crate(p,n*3.17,0,-2.16,.74)
  }
  wall(0,.535,3,6.7,1.07,.72);wall(0,2.65,3,6.7,1.1,.72);wall(0,2.88,-3,2.8,.64,.6);
  box(p,0,1.05,2.97,6.73,.07,1.11,0x484339,'steel');
  for(let i=-3;i<=3;i++)box(p,i,3.1,0,.14,.18,6,iron,'steel');
  lamp(p,-1.48,2.31,-3.43);
  const gun=group(w,x,13.32,z+2.72*k);gun.rotation.y=k<0?PI:0;
  tops.at(-1).gun=gun;
  cyl(gun,0,-.13,0,.118,.27,iron,'steel');
  box(gun,0,.07,0,.21,.23,.73,iron,'steel');box(gun,0,.145,0,.19,.105,.68,metal,'steel');
  cyl(gun,0,.087,.83,.061,1.02,coal,'steel',10,1,PI/2);
  for(let i=0;i<9;i++)cyl(gun,0,.087,.4+i*.09,.069,.042,metal,'steel',8,1,PI/2);
  box(gun,.37,-.056,0,.35,.39,.52,0x515039,'steel');
  for(let i=0;i<10;i++)cyl(gun,.12+i*.039,.17-i*i*.00095,0,.017,.16,0xb89552,'steel',6,1,PI/2);
  for(const n of both)bar(gun,V(n*.095,.13,-.37),V(n*.12,-.088,-.51),.042,0x543722,'wood');
  bake(gun);bake(p)
 }
 return tops
}
function survey(){
 const map=canvas(768,504,(c,W,H)=>{
  const r=rng(317);
  c.fillStyle='#dbc79d';c.fillRect(0,0,W,H);c.translate(W/2,H/2);
  c.scale(2.05,2.05);
  for(let i=0;i<23;i++){
   c.beginPath();c.strokeStyle='#86663c85';c.lineWidth=.62;
   for(let t=0;t<=6.32;t+=.032){
    const a=43+i*2+1.8*Math.cos(t*14+i*.5)+6*Math.sin(t*7);
    c.lineTo(a*Math.cos(t),1.32*a*Math.sin(t))
   }
   c.stroke()
  }
  for(const [width,...points] of ridgeRoads){
   c.beginPath();for(const [x,z] of points)c.lineTo(x,z);
   c.lineWidth=width*.58;c.strokeStyle='#6d604c';c.stroke();
   c.lineWidth=width*.34;c.strokeStyle='#eed7ac';c.stroke()
  }
  c.fillStyle='#443b31';for(const h of houses)c.fillRect(h.x-6,h.z-6,12,12);
  c.fillStyle='#a95739';for(const {x,z} of trenchBays)c.fillRect(x-2,z-2,4,4);
  for(let i=0;i<400;i++){c.fillStyle='#6872407a';c.beginPath();c.arc(80+r()*102,r()*175-87,r()*4,0,PI*2);c.fill()}
  for(let i=-10;i<=10;i++){
   c.fillStyle='#55483648';c.fillRect(i*20,-150,.52,300);c.fillRect(-200,i*20,400,.52)
  }
  c.textAlign='center';c.font='bold 12px Georgia';
  for(const [x,t] of [[-104,'Bellcourt'],[0,'317'],[104,'Verger']]){
   c.strokeStyle='#8f3429';c.lineWidth=2.3;c.beginPath();c.ellipse(x,0,28,21,-.34,0,2*PI);c.stroke();
   c.fillStyle='#392f24';c.fillText(t,x,-51)
  }
  c.textAlign='left';c.font='bold 14px Georgia';c.fillText('IRON RIDGE   /   317',-177,-100);
  for(let i=0;i<7000;i++){c.fillStyle='#472e1427';c.fillRect(380*r()-190,246*r()-123,r()*2,1)}
 });
 return new T.MeshStandardMaterial({map})
}
function village(s,w,parts,r){
 const print=survey();
 const floors=[];
 for(const [id,h] of houses.entries()){
  const {x,z,sign:k}=h,low=group(w,x,.25,z),upper=group(w,x,.25+DECK,z),top=group(w,x,6.75,z);
  // One intact facade batch per house. Only a damaged house needs separate bays.
  const facade=group(w,x,.25,z),ids=[];
  const trim=[0x789489,0x946958,0x687992,0xb28359][id%4],plaster=[0xc9b696,0xb8a784,0xa3a695,0xbca187][id%4];
  const stone=id%3===0?'brick':'stucco',color=id%3===0?0xad8064:plaster;
  for(const o of s.props)if(o.kind==='facade'&&o.house===h){
   for(let floor=0;floor<=1;floor++){
    const standalone=!floor&&o.breakId;
    let p=standalone?group(w,o.x,.25,o.z):group(floor?upper:low,o.x-x,0,o.z-z);
    p.rotation.y=Math.atan2(o.i,o.j);
    let door=o.door&&!floor,blank=o.i===k&&!o.t;
    const wall=(a,b,d,e)=>box(p,a,b,0,d,e,.38,floor?plaster:color,floor?'stucco':stone);
    if(blank)wall(0,DECK/2,4,DECK);
    else{
     const span=door?1.4:1.12,y=door?2.67:2.49,base=door?0:.87;
     wall(0,(DECK+y)/2,4,DECK-y);
     if(!door)wall(0,.435,2*span,.87);
     for(let n of both){
      wall(n*(1+span/2),y/2,2-span,y);
      box(p,n*(span+.066),(base+y)/2,0,.134,y-base,.49,trim,'wood');
      if(!door&&o.t&&(id+floor+n+o.t)%4!==0){
       box(p,n*1.59,1.69,.239,.72,1.66,.07,trim,'wood',0,n*.043);
       for(let i=-2;i<=2;i++)box(p,n*1.59+i*.138,1.69,.275,.008,1.625,.024,0x332b21,'wood');
       box(p,n*1.59,1.687,.285,.061,1.26,.056,trim,'wood',0,0,n*.46);
       for(let a of [1.14,2.25]){
        box(p,n*1.59,a,.297,.7,.075,.052,0x564934,'wood');
        box(p,n*1.41,a,.331,.37,.044,.031,0x2e302d,'steel');
        cyl(p,n*1.247,a,.331,.029,.135,iron,'steel',7)
       }
      }
     }
     box(p,0,y+.094,0,2*span+.48,.18,.53,door?trim:0xb7a485,door?'wood':'stone');
     if(!door)box(p,0,.833,0,2.48,.105,.69,0xb8a58b,'stone');
     else{
      lamp(p,1.67,2.34,.38);
      box(p,0,2.99,.23,1.04,.42,.13,trim,'wood')
     }
    }
    if(!blank){
     box(p,0,door?2.83:2.635,0,door?3.42:2.85,.088,.645,0x9e8765,'stone');
     if(!door)for(let n of both){
      box(p,n*.932,.718,.203,.148,.194,.213,0x887660,'stone');
      box(p,n*1.164,1.707,-.248,.069,1.646,.072,0xb6a886,'wood')
     }
    }
    if(!door){
     box(p,0,.147,0,4,.26,.44,0x5d5041,'stone');
     // Pitted stone under the windows, splintered battens and missing shutters.
     if(r()>.37){
      const X=r()*2.4-1.2,Y=.38+r()*.27;
      for(let q=0;q<7;q++){
       const a=X+(r()-.5)*.93,b=Y+(r()-.5)*.41,t=.03+r()*.044;
       rock(p,a,b,.195,t*1.65,t*1.53,.021,0x695d4a,'stone',0,0,r()*3);
       rock(p,a,b,.208,t,t,.018,0x342d27,'stone',0,0,r()*3)
      }
     }
    }
    if(standalone){
     const debris=group(w,o.x,.25,o.z);debris.rotation.y=p.rotation.y;
     for(let i=0;i<21;i++){
      let u=r()*4-2;
      box(debris,u,.05+.21*Math.pow(u/2,4),r()*1.54-.77,.44,.13,.29,i%2?0x87583b:0xab967b,'brick',r()*.33,r()*3,r()*.46)
     }
     for(let n of both)box(debris,n*1.84,.45,0,.37,1.1,.31,color,'brick',0,0,n*.2);
     const copy=p.clone();copy.position.sub(facade.position);facade.add(copy);ids.push(o.breakId);
     parts.set(o.breakId,[bake(p),bake(debris)])
    }
   }
   if(o.door)plaque(w,o.x,3.24,o.z+.31*o.j,o.j<0?PI:0,String(12+id*2),.86)
  }
  const a=group(low),b=group(upper);
  a.rotation.y=b.rotation.y=k<0?PI:0;
  box(a,0,-.083,0,12,.2,12,0x8a735c,'wood');
  box(a,-2,1.61,0,4,3.2,.34,0xad9475,'brick');
  for(let n of [-4,0])box(a,n,1.625,0,.2,3.25,.45,0x503722,'wood');
  for(let n of both){
   box(a,-2,.28,.193*n,4,.52,.074,0x735338,'wood');
   box(a,-2,1.82,.194*n,1.64,1.15,.09,0x573d2a,'wood');
   box(a,-2,1.82,.248*n,1.45,.95,.02,0xb9ab8b,'cloth');
   const sheet=new T.Mesh(new T.PlaneGeometry(1.45,.95),print);
   sheet.position.set(x-2*k,2.07,z+.264*n*k);sheet.rotation.y=n*k<0?PI:0;sheet.receiveShadow=true;w.add(sheet);
   lamp(a,-.49,2.33,n*.38);
   // Two bordered, threadbare runners lead past the central cover.
   for(let [p,t] of [[a,.027],[b,.018]]){
    box(p,-1,t,3.3*n,3.21,.014,2.34,0x714032,'cloth');
    for(let side of both)box(p,-1,t+.01,3.3*n+side,3.12,.012,.073,0xaf9565,'cloth')
   }
  }
  for(let i=0;i<16;i++){
   const y=DECK*(i+.56)/16;
   box(a,4.44,y/2,3-(i*.4),2.83,y,.402,0xb78960,'wood');
   box(a,4.44,y,3-(i*.4),2.83,.052,.464,0xe7c69c,'wood');
   if(!(i%2))box(a,3.05,y+.4,3-i*.4,.12,.97,.12,0x5a3f2d,'wood')
  }
  bar(a,V(3.05,.91,3.24),V(3.05,DECK+.91,-3.24),.09,0x68452d,'wood');
  for(let [cx,cz,width,depth] of [[-1.5,0,9,12],[4.5,-4.6,3,2.8],[4.5,4.6,3,2.8]]){
   box(b,cx,-.085,cz,width,.17,depth,0xbb946e,'wood');
   for(let i=0;i<depth;i+=1.5)box(b,cx,-.259,cz-depth/2+i+.59,width,.18,.15,0x524030,'wood')
  }
  for(let n of both){
   for(let side of both){
    box(upper,n*6.03,0,side*5.98,.32,6.58,.32,trim,'wood');
    box(top,side*3.14,1.43,n*6.05,7.28,.27,.22,trim,'wood',0,0,-side*.37)
   }
   box(upper,n*6.14,0,0,.22,.26,12.48,trim,'wood');box(upper,0,0,n*6.14,12.48,.26,.22,trim,'wood');
   // Zinc gutters and tied downpipes follow the eaves and corners.
   cyl(top,n*6.467,.084,0,.089,13.12,0x54544c,'steel',8,1,PI/2);
   const spout=5.49*n;
   bar(upper,V(n*6.47,3.29,spout),V(n*6.263,2.86,spout),.068,metal,'steel');
   cyl(upper,n*6.263,-.086,spout,.069,5.89,0x555348,'steel',9);
   for(let j=-2.6;j<=2.7;j+=1.3)cyl(upper,n*6.263,j,spout,.082,.066,iron,'steel',8);
   for(let j=-5;j<=5;j+=1.25)cyl(top,n*6.464,.088,j,.101,.065,iron,'steel',8,1,PI/2);
   box(top,n*3.19,1.41,0,7.08,.21,13.06,id%2?0x864b39:0x4d5255,'tile',0,0,-n*.37);
   for(let i=0;i<13;i++){
    const width=12-i*.89;
    box(top,0,.26+i*.18,n*5.94,width,.181,.18,color,'stone')
   }
   for(let i=-5;i<=5;i+=2)box(top,n*6.02,.05,i,.91,.18,.16,0x513a29,'wood')
  }
  box(top,0,.068,0,12.29,.19,12.22,0x85735d,'wood');
  box(top,0,2.71,0,.23,.19,13.13,0x674637,'tile');
  box(top,3,1.85,3*k,1,3.7,.85,0x97644c,'brick');box(top,3,3.72,3*k,1.22,.22,1.06,0x736452,'stone');
  for(let n of both)cyl(top,3+.24*n,4.01,3*k,.18,.36,0x623f34,'brick',10);
  floors.push({h,ids,facade:bake(facade),low:bake(low),upper:bake(upper),top:bake(top)})
 }
 return floors
}
function autumn(w){
 const n=74,leaves=new T.InstancedMesh(new T.PlaneGeometry(.082,.143),new T.MeshStandardMaterial({side:T.DoubleSide}),n);
 const r=rng(87),d=new T.Object3D(),list=[];
 for(let i=0;i<n;i++){
  leaves.setColorAt(i,new T.Color(i%2?0xb16827:0xbf8b41));list.push([r()*38,r()*11,r()*38])
 }
 leaves.frustumCulled=false;w.add(leaves);
 return (s,a,t,on)=>{
  leaves.visible=on;if(!on)return;
  for(let [i,[x,y,z]] of list.entries()){
   let X=(x+t*1.77-a.x%38+76)%38-19+a.x,Z=(z+t*.44-a.z%38+76)%38-19+a.z;
   d.position.set(X,s.ground(a.x,a.z)+11-(y+t*.94)%11,Z+Math.cos(t+i));
   d.rotation.set(i+t*2,i+t*3,t+i);d.updateMatrix();leaves.setMatrixAt(i,d.matrix)
  }
  leaves.instanceMatrix.needsUpdate=true
 }
}
export function ridgeArt(s,w,parts){
 const r=rng(317);
 lightPoints.length=0;
 const tiles=trenches(s,w,r);
 const caps=bunkers(s,w),blocks=village(s,w,parts,r),leaves=autumn(w);
 const lights=Array.from({length:2},()=>{const l=new T.PointLight(0xffba67,0,6,1.7);w.add(l);return l});
 let previous=null,count=-1;
 return (state,a,fp,t)=>{
  if(previous!==state||state.breaches.length!==count){
   previous=state;count=state.breaches.length;
   const gone=new Set(state.breaches);
   for(let [id,[solid,rubble]] of parts){solid.visible=!gone.has(id);if(rubble)rubble.visible=!solid.visible}
   for(const {ids,facade} of blocks){
    facade.visible=!ids.some(id=>gone.has(id));
    if(facade.visible)for(const id of ids)parts.get(id)[0].visible=false
   }
  }
  for(const {x,z,p} of tiles)p.visible=!fp||(x-a.x)**2+(z-a.z)**2<134*134;
  for(let {h,upper,top} of blocks){
   // Cut away a roof in command view when friendly units are inside.
   const inside=!fp&&state.men.filter(u=>!u.side&&u.hp>0&&Math.abs(u.x-h.x)<6&&Math.abs(u.z-h.z)<6);
   top.visible=!inside?.length;upper.visible=!inside?.length||inside.every(u=>u.deck>DECK-.1)
  }
  for(let {x,z,p,gun} of caps){
   p.visible=fp||!state.men.some(u=>!u.side&&Math.abs(u.x-x)<4&&Math.abs(u.z-z)<3);
   const u=state.men.find(u=>Math.abs(u.x-x)<1&&Math.abs(u.z-z)<3&&emplaced(state,u));
   gun.rotation.set(u?-u.pitch:0,u?PI-u.angle:z<0?PI:0,0,'YXZ');
   gun.visible=!(u&&u===state.controlled)
  }
  let l0,l1,d0=64,d1=64;
  if(fp)for(let point of lightPoints){
   const d=(point.x-a.x)**2+(point.z-a.z)**2;
   if(d<d0){l1=l0;d1=d0;l0=point;d0=d}else if(d<d1){l1=point;d1=d}
  }
  for(let i=0;i<2;i++){
   const light=lights[i],point=i?l1:l0;
   light.intensity=point?(12+.47*Math.cos(t*8))*Math.min(1,(64-(i?d1:d0))/32):0;
   if(point)light.position.copy(point)
  }
  leaves(state,a,t,fp&&Math.abs(a.x)>55&&!houses.some(h=>Math.abs(a.x-h.x)<7&&Math.abs(a.z-h.z)<7))
 }
}

// The receiver and front post are aligned in the separate weapon camera.
export function mountedGun(scene){
 const g=group(scene);
 box(g,0,0,-.62,.166,.132,.65,0x393d3e,'steel');
 box(g,0,.072,-.64,.17,.032,.58,0x575956,'steel');
 for(let n of both){
  box(g,n*.092,.048,-.62,.012,.015,.62,coal,'steel');
  for(let i=0;i<5;i++)cyl(g,n*.072,.09,-.44-i*.108,.009,.006,metal,'steel',7)
 }
 cyl(g,0,.036,-1.31,.049,.91,coal,'steel',12,1,PI/2);
 for(let i=0;i<9;i++)cyl(g,0,.036,-.98-.078*i,.052,.052,metal,'steel',10,1,PI/2);
 box(g,0,.112,-1.61,.013,.104,.038,coal,'steel');box(g,0,.087,-1.61,.064,.042,.054,iron,'steel');
 for(let i=0;i<14;i++)cyl(g,-.11-i*.031,.013-i*i*.00077,-.62,.015,.169,0xb68a4f,'steel',7,1,PI/2);
 box(g,-.29,-.205,-.62,.31,.29,.34,0x52543e,'steel');
 for(let x of [-.042,.042])box(g,x,.12,-.6,.027,.07,.045,iron,'steel');
 bake(g);g.visible=false;
 const flame=ell(g,0,.048,-1.88,.18,.13,.34,0xffca72,'lamp');
 return (f,active)=>{
  g.visible=active;
  g.position.set(.032*(1-f.ads),-.223+.054*f.ads+.004*f.kick,.057*f.kick);
  flame.visible=f.flash>.02
 }
}
