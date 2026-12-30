import {roofDetails,railDetails,verge} from './scenery.js';
import * as T from 'three';
import {hedge,brambles} from './foliage.js';
import {detailMap} from './finish.js';
import {art,maps} from './library.js';
import {bridgeHalf,crossings} from './theaters.js';
import {bridges,RIVER} from './front.js';
import {ground,rng} from './sim.js';
import {PI,V,mats,group,box,sack,rock,cyl,bar,tri,bake,metal,coal,iron,wood,olive,canvasTan,canvas,flag,drum,crate} from './mesh.js';
function tent(p,x,z,w,l,h,color){
 let g=group(p,x,0,z);
 box(g,0,h*.31,0,w,h*.63,l,color,'cloth');
 let rh=h*.37,len=Math.hypot(w/2,rh),angle=Math.atan2(rh,w/2);
 for(let d of [-1,1]){
  box(g,w*d*.25,h*.81,0,len+.18,.1,l+.3,color,'cloth',0,0,-angle*d);
  tri(g,[-w/2,h*.61,d*l/2,0,h,d*l/2,w/2,h*.61,d*l/2],color,'cloth');
  for(let k of [-.45,0,.45]){
   bar(g,V(d*w*.5,h*.64,l*k),V(d*(w*.5+.57),0,l*k),.024,wood);
   cyl(g,d*w/2,h*.315,k*l,.057,h*.65,wood,'wood',6)
  }
  box(g,0,h*.27,d*(l*.5+.018),w*.25,h*.55,.05,coal);
  box(g,w*.128,h*.28,d*(l*.5+.06),w*.08,h*.57,.095,0x76734f,'cloth',0,0,-.07)
 }
}
export function building(b){
 let p=group(),{kind,w,d,side}=b,c=side?0x716e5b:0x687052;
 box(p,0,-.04,0,w+.26,.48,d+.26,0x777362,'stone');
 if(kind==='hq'){
  box(p,0,1.75,0,w,3.32,d,side?0x898374:0x797558,'wood');
  for(let i=0;i<14;i++)for(let k of [-1,1])box(p,0,.3+i*.23,k*(d/2+.018),w,.042,.08,0x494536);
  for(let i=0;i<5;i++)for(let k of [-1,1])box(p,-4.89+i*2.445,1.74,k*4.09,.14,3.4,.14,wood,'wood');
  for(let k of [-1,1]){
   box(p,0,4.19,2.13*k,w+.85,.27,4.66,0x54594f,'tile',k*.376);
   tri(p,[5*k,3.25,-4,5*k,5.08,0,5*k,3.25,4],0x665941,'wood');
   box(p,0,1.52,k*4.09,1.91,2.78,.16,0x302c22,'wood');
   box(p,0,2.99,k*4.48,2.62,.13,1.17,c,'steel',k*.17);
   for(let j of [-1,1]){
    box(p,j*3.36,1.88,k*4.09,1.61,1.34,.13,0x2b3535,'steel');
    box(p,j*3.36,1.88,k*4.18,1.73,.09,.09,0xaea28b);
    box(p,j*3.36,1.88,k*4.18,.08,1.36,.09,0xaea28b)
   }
  }
  box(p,0,5.06,0,11,.14,.36,metal,'steel');box(p,2.35,4.67,1.43,.74,2.78,.8,0x906553,'brick');
  cyl(p,-3.64,5.75,.5,.078,9.5,metal,'steel');flag(p,side,10.32).position.set(-3.62,10.32,.5);
  for(let k of [-1,1])bar(p,V(-3.64,9.6,.5),V(-4.94,3.78,k*3.04),.022,coal);
  for(let y=6;y<=8;y+=.76)box(p,-3.64,y,.5,1.62,.061,.06,metal);
  crate(p,-1.89,.05,-4.37);crate(p,-2.92,.04,-4.32,.72);drum(p,1.68,.03,-4.32)
 }else if(kind==='barracks'){
  tent(p,0,0,w*.91,d*.96,3.78,c);crate(p,-3,0,-3,.9);drum(p,2.83,0,-3)
 }else if(kind==='supply'){
  tent(p,1,0,3.64,d,2.96,canvasTan);
  for(let i=0;i<3;i++){crate(p,-1.55,0,-1.59+i*1.18);crate(p,-1.55,.77,-1.59+i*1.18,.91);drum(p,-2.53,.1,-1.59+i*1.13,i%2?metal:0x804736)}
 }else if(kind==='motor'){
  for(let i=0;i<14;i++){
   let a=(i+.5)*PI/14;box(p,Math.cos(a)*4.4,Math.sin(a)*4.3+.52,0,1.06,.13,8.34,0x716f62,'steel',0,0,a-PI/2)
  }
  for(let k of [-1,1]){
   box(p,0,1.48,k*4,8.21,2.96,.1,0x666457,'wood');box(p,0,1.6,k*4.1,5.25,3.17,.21,0x201e19);
   box(p,0,3.31,k*4.11,6,.28,.34,iron);box(p,0,3.55,k*4.17,1.51,.1,.1,0xfadb94,'lamp');drum(p,3.5,0,k*3.96)
  }
 }else{
  box(p,0,.67,0,w,1.4,d,0x858276,'stone');box(p,0,1.55,0,w-.55,.45,d-.55,coal);
  box(p,0,2,0,w+.28,.58,d+.28,0x797a6d,'stone');
  for(let k of [-1,1])for(let j of [-1,1])box(p,k*1.9,1.57,j*1.62,.83,.55,.74,0x888372,'stone');
  box(p,0,1.56,1.8,w-.42,.48,.37,0x797a6d,'stone');
  cyl(p,0,1.58,-1.95,.092,2.65,iron,'steel',12,1,PI/2);
  cyl(p,0,1.58,-3.22,.13,.22,coal,'steel',12,1,PI/2);
  for(const k of [-1,1])bar(p,V(k*.65,2.3,-.46),V(0,2.3,-1.29),.084,0xdcd0a6,'stone')
 }
 return bake(p)
}
function house(p,o,r){
 let {w,d,kind}=o,church=kind==='church',barn=kind==='shed'||kind==='cabin';
 let h=church?8:barn?o.h-1.9:o.h-2,wall=barn?0x6e4837:church?0xa3967c:[0xc7b89c,0xa97b61,0xaaa08b][o.variant||0],mode=barn?'wood':o.variant===1||church||kind==='warehouse'?'brick':'stone';
 box(p,0,.18,0,w+.16,.75,d+.18,0x726a5e,'stone');
 box(p,0,h/2,0,w,h,d,wall,mode);
 let pitch=church?.59:.48,roof=church?0x565959:o.variant===1?0x615e55:0x797166;
 for(let k of [-1,1]){
  box(p,k*w/4,h+pitch*w/4,0,Math.hypot(w/2,pitch*w/2)+.69,.19,d+.81,roof,'tile',0,0,-k*Math.atan(pitch));
  tri(p,[-w/2,h-.05,k*d/2,0,h+pitch*w/2,k*d/2,w/2,h-.05,k*d/2],wall,mode);
  box(p,k*(w/2+.12),h-.09,0,.15,.18,d+.73,0x464542);
  for(let side=0;side<2;side++){
   let g=group(p);g.rotation.y=(k<0?PI:0)+side*PI*.5;
   let wid=side?d:w,dep=(side?w:d)/2;
   for(let floor=0;floor<(h>4.38&&!church?2:1);floor++)for(let j=-1;j<=1;j++){
    let x=j*wid*.314,door=floor===0&&j===0&&!side,high=door?2.46:church?3:1.34,y=door?1.35:church?4.3:1.61+floor*(h*.495),span=door?1.62:1.03;
    box(g,x,y,dep+.052,span+.33,high+.28,.115,0x9f927a,'stone');
    box(g,x,y,dep+.128,span,high,.08,door?0x4e3929:0x282e2c,door?'wood':'body');
    box(g,x,y,dep+.19,.073,high,.094,door?coal:0x8f8c7c);
    if(!door){
     box(g,x,y-.04,dep+.19,span,.087,.087,0x868877);
     box(g,x,y-.75,dep+.12,1.42,.14,.38,0xb8b6a5);
     if(!church&&!barn&&r()>.21)for(let e of [-1,1]){
      box(g,x+e*.855,y,dep+.154,.45,1.44,.068,o.variant?0x655c46:0x586555,'wood');
      box(g,x+e*.855,y+.43,dep+.207,.46,.072,.049,0x36382b)
     }
    }
   }
  }
 }
 if(!church)roofDetails(p,o,h,pitch);
 box(p,0,h+pitch*w/2,0,.23,.15,d+.94,roof);
 if(church){
  box(p,0,7.3,4.65,4.5,14.6,4.61,0x8d8371,'brick');box(p,0,14.4,4.65,4.8,.57,4.95,0x807b6a,'stone');
  for(let k of [-1,1]){box(p,0,12.6,4.65+2.34*k,1.74,2.86,.1,coal);box(p,2.29*k,12.6,4.65,.16,2.86,1.74,coal)}
  cyl(p,0,18.2,4.65,3.86,7.4,0x4a4a47,'steel',4,.01).rotation.y=PI/4;
  // Stone buttresses, arched doorway, rose window and louvred belfry.
  for(let k of [-1,1]){
   for(let j of [-.46,-.16,.16,.46]){
    box(p,k*(w*.5+.27),3.08,j*d,.8,6.42,.81,0xaca190,'stone');
    box(p,k*(w*.5+.27),6.41,j*d,.98,.3,.96,0x857f6d,'stone')
   }
   let z=k*(d*.5+.26);
   for(let j of [-1,1]){
    box(p,j*1.23,1.35,z,.42,2.88,.54,0xafa390,'stone');
    box(p,j*1.23,2.82,z,.59,.24,.65,0x837968,'stone')
   }
   for(let j=-5;j<=5;j++){
    let a=j*PI/11;
    box(p,Math.sin(a)*1.24,2.86+1.24*Math.cos(a),z,.36,.45,.47,0xb4a88f,'stone',0,0,-a)
   }
   cyl(p,0,2.79,z,1.05,.18,wood,'wood',24,1,PI/2);
   box(p,0,1.47,z,1.99,2.96,.24,0x524538,'wood');
   cyl(p,0,6.58,z,1.33,.44,0xb8b19e,'stone',24,1,PI/2);
   cyl(p,0,6.58,z+k*.21,1.05,.13,0x323935,'body',24,1,PI/2);
   for(let i=0;i<6;i++)box(p,0,6.58,z+k*.31,.099,2.19,.16,0xb3aa94,'stone',0,0,i*PI/6);
   for(let j=0;j<10;j++){
    box(p,0,11.31+j*.28,4.65+2.41*k,1.76,.11,.17,metal,'wood',.35);
    box(p,2.39*k,11.31+j*.28,4.65,.18,.11,1.76,metal,'wood')
   }
  }
  box(p,0,22.24,4.65,.15,2.43,.16,iron);box(p,0,22.62,4.65,1.36,.14,.16,iron)
 }else if(!barn){
  box(p,.21*w,h+.18*w,d*.29,.95,3.87,.74,0x774d3b,'brick');box(p,.21*w,h+.18*w+1.83,d*.29,1.1,.28,.93,0x453a32)
 }
}
// Broken plaster, brick courses and soot share the exact wall footprint.
// Keep splinters and loose stones below ankle height in the openings.
export function ruinSection(p,o){
 const r=rng(Math.round(o.x*9371+o.z*4903));
 const h=o.h,w=Math.max(o.w,o.d),t=Math.min(o.w,o.d);
 if(o.d>o.w)p.rotation.y=Math.PI/2;
 const color=h>3?0x80533f:h<1.4?0x998777:0xb3a28b;
 box(p,0,(h-.52)/2,0,w,h+.16,t,color,h>3?'brick':'stucco');
 box(p,0,.09,0,w,.37,t+.012,0x69584b,'brick');
 // The broken crown never extends past the collision height.
 const n=Math.ceil(w/.42),step=w/n;
 for(let j=0;j<n;j++){
  const rise=.08+r()*.1;
  box(p,(j+.5)*step-w/2,h-.18+rise/2,0,step-.009,rise,t*(.8+r()*.19),
   r()<.5?0x875945:0x665445,'brick')
 }
 for(const side of [-1,1]){
  // Ragged islands of exposed brick at the edges, with scorched joist pockets.
  for(let row=0;row<Math.floor((h-.3)/.17);row++){
   const width=Math.min(w,.13+r()*.19+(row<2?.18:0));
   if(r()<.38)continue;
   box(p,side*(w-width)/2,.36+row*.17,side*t/2,width,.158,.018,
    r()<.5?0x89513c:0x795040,'brick')
  }
  if(h>2.3)for(let j=0;j<Math.floor(w/.64);j++){
   const x=-w/2+.3+j*.64;
   box(p,x,2.04,side*t/2,.21,.24,.028,0x30251c,'wood');
   box(p,x,2.04,side*(t/2+.031),.15,.16,.066,0x514033,'wood')
  }
  for(let j=0;j<w*2;j++){
   const size=.08+r()*.18;
   rock(p,(r()-.5)*w,.035,side*(t/2+r()*.48),size,.12,size*.8,0x795c49,'body',0,r()*PI,0)
  }
 }
}
export function structures(s,parent,parts){
 const ground=s.ground;
 let r=rng(8),chunks={};
 const brush=group(parent);brush.name='brambles';
 const thickets={};
 function thicket(x,z){
  const key=Math.floor(x/60)+'_'+Math.floor(z/60);
  return thickets[key]??=group(brush)
 }
 for(let [id,tex,f] of [['brick','bricks',3.4],['stone','render',2.2],['wood','siding',3.2],['tile','slate',1.69]]){
  let m=mats[id];m.map=maps[tex];m.color.setScalar(f);
  if(maps[tex+'N']){m.normalMap=maps[tex+'N'];m.normalScale.setScalar(.58)}
 }
 mats.bark=new T.MeshStandardMaterial({map:maps.trunk,color:new T.Color(2.7,2.7,2.7),vertexColors:true});
 mats.leaves=new T.MeshStandardMaterial({map:maps.needles,color:new T.Color(2.26,2.5,2.05),vertexColors:true});
 function chunk(x,z){let id=Math.floor(x/33)+'_'+Math.floor(z/33);return chunks[id]??=group(parent)}
 mats.stucco=mats.stone.clone();mats.stucco.color.setScalar(2.17);if(mats.stucco.normalMap)mats.stucco.normalScale.setScalar(.26);
 mats.tile.normalMap=maps.tilesN;mats.tile.normalScale.setScalar(.69);
 for(const kind of ['brick','stone','tile','wood','stucco']){
  const mat=mats[kind],wall=kind==='stucco',brick=kind==='brick';
  mat.customProgramCacheKey=()=>kind+'-weathered';
  mat.onBeforeCompile=sh=>{
   // Weathering in world coordinates keeps mortar courses aligned even
   // across separately breakable walls and window surrounds.
   sh.uniforms.gritMap={value:detailMap()};sh.uniforms.underMap={value:maps.bricks};
   sh.vertexShader='varying vec3 facade;\n'+sh.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>','facade=(modelMatrix*vec4(position,1.)).xyz;',
    ...(brick||wall?[
     'vec3 axis=abs(mat3(modelMatrix)*normal);',
     'vec2 sheet=axis.y>.75?facade.xz:vec2(axis.x>.65?facade.z:facade.x,facade.y);',
     'vMapUv=sheet*'+(brick?'.511;':'.273;'),
     '#ifdef USE_NORMALMAP','vNormalMapUv=vMapUv;','#endif'
    ]:[])
   ].join('\n'));
   sh.fragmentShader='varying vec3 facade; uniform sampler2D gritMap,underMap;\n'+sh.fragmentShader.replace('#include <map_fragment>',[
    '#include <map_fragment>',
    'vec2 coord=vec2(facade.x+facade.z+.15*facade.y,facade.y+.19*facade.x);',
    'vec4 fleck=texture2D(gritMap,coord*.331);',
    'vec4 oxide=texture2D(gritMap,coord*vec2(.086,.046));',
    'float shade=clamp(.54+.29*facade.y+.23*fleck.a,.47,1.);',
    'float stain=oxide.a*.60+fleck.a*.34+fleck.g*.14;',
    'float lum=dot(diffuseColor.rgb,vec3(.29,.61,.10));',
    'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum),.27);',
    ...(brick?[
     // Pale lime mortar and faded clay. Preserve the baked tint on each building.
     'vec3 fired=vec3(.148,.091,.058)*(.56+.56*oxide.a+.26*fleck.g);',
     'diffuseColor.rgb=mix(diffuseColor.rgb,fired,.27+.19*smoothstep(.18,.54,lum));'
    ]:[]),
    ...(wall?[
     'float chip=smoothstep(.62,.74,stain+.07*(1.-shade));',
     'vec3 plaster=mix(diffuseColor.rgb,vec3(.76,.74,.69),.73);',
     'vec3 clay=texture2D(underMap,vMapUv*1.872).rgb*vec3(.95,.73,.55);',
     'diffuseColor.rgb=mix(plaster*1.19,clay,chip);'
    ]:[]),
    'diffuseColor.rgb*=shade*clamp(1.38-.83*stain+.18*fleck.b,.48,1.37);',
    'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.046,.027),smoothstep(.63,.91,stain)*.51);'
   ].join('\n'))
  }
 }
 // Burlap sacks pick up accumulated dirt below the seam.
 mats.cutLog=new T.MeshStandardMaterial({roughness:.94,vertexColors:true,map:canvas(256,256,(c,w,h)=>{
  const r=rng(322);
  c.fillStyle='#f6daae';c.fillRect(0,0,w,h);
  for(let i=2;i<167;i+=1+3*r()){
   c.beginPath();
   c.lineWidth=.66+r()*2;c.strokeStyle='rgba(101,63,33,'+(.09+r()*.4)+')';
   for(let k=0;k<101;k++){
    const f=k*PI*.02,R=i+Math.sin(f*5)*1.7+Math.sin(f*2)*3+r()*1.5;
    c.lineTo(133+R*Math.sin(f),122+R*Math.cos(f))
   }
   c.stroke()
  }
  for(let i=0;i<12;i++){
   const t=r()*PI*2;c.strokeStyle='#40251296';c.lineWidth=.4+r()*1.3;c.beginPath();
   for(let a=125*r();a<=150;a+=3)c.lineTo(133+Math.sin(t)*a+r()*3,122+Math.cos(t)*a+r()*2);
   c.stroke()
  }
 })});
 mats.sack=mats.cloth.clone();
 mats.sack.onBeforeCompile=sh=>{
  sh.uniforms.threadMap={value:detailMap()};
  sh.fragmentShader='uniform sampler2D threadMap;\n'+sh.fragmentShader.replace('#include <map_fragment>',[
   '#include <map_fragment>',
   'vec4 dirt=texture2D(threadMap,vMapUv*vec2(2.8,1.));',
   'vec4 weave=texture2D(threadMap,vMapUv*vec2(11.,2.8));',
   'float seam=abs(vMapUv.y-.5+.01*(dirt.a-.5));',
   'float thread=1.-smoothstep(.002,.009,seam);',
   'diffuseColor.rgb*=.43+.56*dirt.a+.38*weave.b+.30*vMapUv.y;',
   'diffuseColor.rgb*=mix(1.,.54+.34*step(.51,fract(vMapUv.x*228.)),thread);'
  ].join('\n'))
 };
 if(s.map==='canal'){
  for(const x of crossings){
   const p=group(chunk(x,0),x,0,0),half=bridgeHalf(x);
   box(p,0,-.35,0,2*half,.69,26,0x8f8b82,'stone');
   for(const k of [-1,1]){
    box(p,k*(half-.18),.067,0,.36,.14,24,iron,'steel');
    for(let z=-10;z<=10;z+=5)box(p,k*(half-.32),-.62,z,.66,1.47,.72,0x6f7066,'stone')
   }
   for(let z=-11;z<12;z+=3.8)box(p,0,.002,z,2*half,.01,.08,iron,'steel')
  }
  for(const k of [-1,1])for(let x=-s.X;x<s.X;x+=6){
   const p=chunk(x,11*k);box(p,x+3,-.8,k*11.6,6,1.6,.84,0x84796b,'brick');
   if(!crossings.some(q=>Math.abs(x-q)<bridgeHalf(q)+2))cyl(p,x,.06,11.72*k,.21,.38,metal,'steel',10)
  }
 }
 if(s.map==='saire')for(let z of bridges){
  let p=group(chunk(RIVER,z),RIVER,0,z);
  box(p,0,-.3,0,16,.64,14.52,0x969186,'stone');
  for(let x of [-5.4,-2,2,5.4])box(p,x,-1,0,.73,1.6,14.5,0x716d61,'brick')
 }
 if(s.map==='saire')for(let x of [-13,-18])for(let z=-212;z<212;z+=.82){
  if(x===-18&&Math.abs(z)>76)continue;
  let p=chunk(x,z);
  box(p,x,ground(x,z)+.04,z,2.52,.125,.24,r()>.36?0x574638:0x49382b,'wood');
  for(let dx of [-.75,.75]){
   let a=ground(x+dx,z-.42),b=ground(x+dx,z+.42);
   box(p,x+dx,.15+(a+b)/2,z,.112,.142,.855,0x705b4b,'steel',Math.atan((a-b)/.84))
  }
 }
 for(const lot of s.ruins){
  const rand=rng(Math.round(lot.x*727+lot.z*911));
  const floor=chunk(lot.x,lot.z);
  // Broken paving and fallen timbers sit flush with the terrain.
  for(let pile=0;pile<8;pile++){
   const cx=lot.x+(rand()-.5)*lot.w*.6,cz=lot.z+(rand()-.5)*lot.d*.6;
   for(let n=0;n<10;n++){
    const x=cx+(rand()-.5)*2,z=cz+(rand()-.5)*2,size=.12+rand()*.38;
    const y=ground(x,z)+rand()*.055;
    if(n%3)rock(floor,x,y,z,size,.18,size*.8,rand()<.5?0x978370:0x645a50,'body',0,rand()*PI,0);
    else box(floor,x,y,z,.32,.16,.16,0x884731,'body',0,rand()*PI)
   }
  }
  for(let i=0;i<6;i++){
   const x=lot.x+(rand()-.5)*5,z=lot.z+(rand()-.5)*5;
   box(floor,x,ground(x,z)+.067,z,1+rand()*1.7,.11,.16,0x493529,'wood',0,rand()*3)
  }
 }
 for(let o of s.props){
  if(s.map==='saire'&&o.kind==='tree'&&Math.abs(o.x)>4){
   brambles(thicket(o.x,o.z),o.x,ground(o.x,o.z),o.z,Math.floor(9793+o.x*77+o.z*19))
  }
  if(o.kind==='tree'||o.kind==='river')continue;
  if(s.ridge&&(o.y!=null||o.routeOnly||o.kind==='slit'||o.kind==='casemate'))continue;
  if(o.ruin){
   ruinSection(group(chunk(o.x,o.z),o.x,ground(o.x,o.z),o.z),o);
   continue
  }
  if(o.kind==='home'){
   let asset=['cottage','manor','villa'][o.variant];
   let m=art[asset].clone(),turn=o.turn||0;
   m.rotation.y=turn*PI/2;m.scale.set(turn%2?o.d:o.w,o.h,turn%2?o.w:o.d);
   m.position.set(o.x,ground(o.x,o.z)-.16,o.z);parent.add(m);
   box(chunk(o.x,o.z),o.x,m.position.y-.21,o.z,o.w,.62,o.d,0x6d665b,'stone');
   continue
  }
  let p=group(o.breakId?parent:chunk(o.x,o.z),o.x,ground(o.x,o.z)-.08,o.z);
  if(o.kind==='church'&&s.map==='saire'){
   const chapel=art.chapel.clone();
   chapel.scale.set(o.w/8.14,1.07,o.d/14.535);
   chapel.position.z=5.7025*chapel.scale.z;
   chapel.position.add(p.position);parent.add(chapel);
   box(p,0,.03,0,o.w+.25,.36,o.d+.25,0x837d6c,'stone');
   continue
  }
  if(o.kind==='freight'){
   railDetails(p);
   let paint=o.variant?0x565442:0x874331;
   box(p,0,1,0,3,.32,12.7,iron,'steel');
   for(let k of [-1,1]){
    for(let z of [-4.95,-3.6,3.6,4.95]){
     cyl(p,.76*k,.61,z,.47,.22,iron,'steel',14,1,0,PI/2);
     cyl(p,.9*k,.61,z,.16,.13,0x6f5b48,'steel',10,1,0,PI/2)
    }
    box(p,1.17*k,1,0,.24,.42,12.8,0x493629,'steel');
    box(p,1.41*k,2.65,0,.16,3.09,12.46,paint,'wood');
    for(let z=-6;z<=6;z+=1.5)box(p,1.52*k,2.61,z,.1,3.01,.12,0x3b3c34,'steel');
    box(p,1.57*k,2.62,0,.15,2.98,3,paint,'wood');
    box(p,1.66*k,2.62,0,.055,.13,4,0x46392c,'steel',.72);
    box(p,0,2.61,6.22*k,2.86,3.02,.12,paint,'wood');
    box(p,k*.82,4.21,.02,1.67,.16,12.92,0x4d524c,'steel',0,0,-k*.067)
   }
  }else if(o.kind==='cargo'){
   for(let dx=-o.w/2+.65;dx<o.w/2;dx+=1.31)for(let dz=-o.d/2+.58;dz<o.d/2;dz+=1.24){
    if(r()<.21){drum(p,dx,0,dz);continue}
    crate(p,dx,0,dz,1.22);if(r()>.32)crate(p,dx,.92,dz,1.16)
   }
  }else if(o.kind==='tower'||o.kind==='waterTower'){
   let water=o.kind==='waterTower',h=water?7.2:4.83;
   for(let j=0;j<4;j++){
    let a=group(p);a.rotation.y=j*PI/2;
    box(a,1.66,h/2,1.66,.24,h+.4,.24,wood,'wood');
    for(let k of [1,-1])bar(a,V(k*1.64,.6,1.66),V(-k*1.64,h-.2,1.66),.095,wood,'wood');
    if(!water){box(a,0,h+.6,1.78,3.63,1.21,.16,olive,'wood');box(a,1.69,h+1.44,1.69,.19,2.95,.19,wood)}
   }
   box(p,0,h,0,4.12,.3,4.12,0x716350,'wood');
   if(water){
    cyl(p,0,h+1.86,0,2.35,3.66,0x867057,'wood',24);
    for(let j of [.32,1.05,2.45,3.42])cyl(p,0,h+j,0,2.404,.123,iron,'steel',24);
    cyl(p,0,h+4.41,0,2.73,1.52,metal,'steel',24,.05)
   }else box(p,0,h+2.77,0,4.45,.23,4.25,metal,'steel');
   for(let k of [-1,1])box(p,.38*k,h/2,2,.079,h+.43,.12,metal);
   for(let y=.3;y<h;y+=.33)box(p,0,y,2,.81,.059,.081,metal)
  }else if(o.kind==='logs'){
   if(o.d>o.w)p.rotation.y=PI/2;
   for(let n=0;n<3;n++)for(let i=0;i<5-n;i++){
    let z=(i-2+n*.5)*.725,y=.43+n*.634,l=Math.max(o.w,o.d)+r()*.37;
    cyl(p,0,y,z,.362,l,0xa09174,'bark',10,1,0,PI/2);
    for(let k of [-1,1])cyl(p,k*l/2,y,z,.322,.042,0xc9b298,'cutLog',14,1,0,PI/2)
   }
  }else if(o.kind==='hedge'){
   hedge(p,o,s,ground)
  }else if(o.kind==='truck'){
   box(p,0,.83,0,2.06,.39,5.19,0x493f32,'steel');box(p,0,1.34,-1.93,1.82,.82,1.37,0x605037,'steel');
   box(p,0,1.96,-.75,2.14,1.61,1.6,0x544e39,'steel');box(p,0,2.17,-.78,2.18,.58,1.61,coal);
   for(let k of [-1,1]){
    box(p,k*.99,2.14,-1.58,.12,.78,.081,metal);box(p,k*.97,1.51,1.58,.13,.93,2.58,wood,'wood');
    for(let z of [-1.77,1.62]){cyl(p,k,.63,z,.57,.39,coal,'body',14,1,0,PI/2);cyl(p,k*1.21,.63,z,.31,.08,metal,'steel',10,1,0,PI/2)}
   }
   box(p,0,1.28,-2.65,1.12,.64,.12,coal);for(let i=0;i<8;i++)box(p,-.49+i*.14,1.28,-2.73,.045,.59,.056,metal);
  }else if(o.kind==='rail'||o.kind==='wall'||o.kind==='bags'){
   let bags=o.kind==='bags',len=Math.max(o.w,o.d);
   if(o.d>o.w)p.rotation.y=PI/2;
   if(s.map==='saire'){
    verge(p,o);
    if(!bags)for(const k of [-1,1])brambles(p,len*.37*k,.07,k*.62,Math.floor(9993+o.x*77+k*o.z*19))
   }
   if(!bags){
    box(p,0,.496,0,len,1.15,.66,0x988973,'brick');box(p,0,1.09,0,len+.12,.19,.8,0xb8ae92,'stone');
    for(let k of [-1,1])box(p,k*(len/2-.16),.67,0,.66,1.49,.85,0x918473,'brick')
   }else for(let row=0;row<4;row++)for(let i=0;i<len/.92;i++)
    sack(p,-len/2+i*.92+(row%2)*.32,.135+.247*row,0,1.13,.39,.75,r()>.58?0x918463:0x82775d,'cloth',0,r()*.18-.09,r()*.14-.07)
  }else house(p,o,r)
  if(o.breakId)parts.set(o.breakId,[bake(p)])
 }
 if(s.map==='saire')for(let side of [-1,1]){
  let prev=null;
  for(let z=-189;z<=190;z+=19){
   let x=side*7.4+Math.sin(z*.12)*1.72;
   if(s.blocks.some(o=>Math.abs(o.x-x)<o.w/2+.75&&Math.abs(o.z-z)<o.d/2+.75))continue;
   let p=chunk(x,z);cyl(p,x,3.53,z,.157,7.68,0x564631,'wood',7,.72);
   for(let i of [6.4,7.14]){box(p,x,i,z,2.13,.14,.15,wood);for(let d of [-.89,0,.89])cyl(p,x+d,i+.14,z,.081,.2,0xb3aba1)}
   if(prev)for(let d of [-.86,.86]){
    let last=V(prev.x+d,7.26,prev.z);
    for(let i=1;i<=8;i++){
     let t=i/8,v=V(prev.x+d+(x-prev.x)*t,7.26-1.34*Math.sin(t*PI),prev.z+(z-prev.z)*t);
     bar(p,last,v,.018,coal,'body',4);last=v
    }
   }
   prev={x,z}
  }
 }
 // Broken masonry and splinters follow damaged lots, shell holes and rail sidings.
 for(let o of s.props){
  if(o.ruin||!['wall','home','truck','church','warehouse','bags','rail'].includes(o.kind))continue;
  for(let i=0;i<(o.kind==='home'?26:15);i++){
   let k=r()>.5?1:-1,a=r()>.5,x=o.x+(a?k*(o.w*.49+r()*2):(r()-.5)*(o.w+1.5)),
   z=o.z+(!a?k*(o.d*.49+r()*2):(r()-.5)*(o.d+1.5)),sz=.21*r()+.065;
   let color=[0x776957,0x925f43,0x948979,0x5d5346,0x453a2d][Math.floor(r()*5)];
   if(i%3)rock(chunk(x,z),x,ground(x,z)+.024,z,sz*1.3,sz*.68,sz,color,'body',r(),r()*PI,r());
   else box(chunk(x,z),x,ground(x,z)+.02,z,sz*1.5,sz*.51,sz*.7,color,'body',r()*.48,r()*PI,r()*.34)
  }
 }
 if(s.map==='saire')for(let z of [-145,-70,-8,8,70,145]){
  for(let k of [-1,1]){
   let p=chunk(-13,z);
   for(let j=0;j<6;j++)box(p,-13+2.5*k,ground(-13,z)+.09*j,z,1.88,.108,.245,wood,'wood',.08,j*.12)
  }
 }
 for(let cp of s.points){
  let p=group(chunk(cp.x,cp.z),cp.x+(s.ridge&&cp.code==='B'?1.5:0),ground(cp.x,cp.z),cp.z);
  if(s.ridge&&cp.code==='B'){cyl(p,0,3.63,0,.08,7.42,metal,'steel');continue}
  cyl(p,0,3.63,0,.084,7.42,metal,'steel');cyl(p,0,.27,0,.33,.56,0x67614e);
  crate(p,.81,0,.95,.76);crate(p,-.1,0,.94,.6);drum(p,-.91,0,1.06,0x625d49)
 }
 for(let p of Object.values(thickets))bake(p,false);
 for(let p of Object.values(chunks))bake(p)
}

