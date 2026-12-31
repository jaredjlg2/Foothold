import {lorry,truckFire} from './lorry.js';
import {layout} from './interiors.js';
import {interiorArt,nestArt} from './interior-art.js';
import {railDetails,verge} from './scenery.js';
import * as T from 'three';
import {hedge,brambles} from './foliage.js';
import {detailMap} from './finish.js';
import {maps} from './library.js';
import {bridgeHalf,crossings} from './theaters.js';
import {bridges,RIVER} from './front.js';
import {ground,rng} from './sim.js';
import {PI,V,mats,group,box,sack,rock,cyl,bar,tri,bake,metal,coal,iron,wood,olive,canvasTan,canvas,flag,drum,crate} from './mesh.js';
function gunPlatform(side){
 const p=group(),base=group(p),head=group(p),tube=group(head,0,2.55,0);
 const paint=side?0x807564:0x61694d,stripe=side?0xbf6043:0x8ebccb;
 head.name='traverse';tube.name='barrel';
 box(base,0,.24,0,5,.7,5,0x827f71,'stone');
 cyl(base,0,.95,0,2.42,.94,0x96917f,'stone',12,.91);
 cyl(base,0,1.47,0,2.08,.22,iron,'steel',32);
 cyl(base,0,1.66,0,1.86,.18,metal,'steel',32);
 for(let i=0;i<24;i++){
  const a=i*PI/12;
  cyl(base,1.96*Math.sin(a),1.61,1.96*Math.cos(a),.057,.085,coal,'steel',6)
 }
 for(const k of [-1,1])for(const j of [-1,1]){
  box(base,2*k,.75,2*j,.73,.39,.73,0x777264,'stone');
  cyl(base,2*k,1,2*j,.12,.14,iron,'steel',6)
 }
 cyl(head,0,2.29,0,1.99,1.14,paint,'steel',8,.81);
 cyl(head,0,2.89,0,1.6,.095,olive,'steel',8);
 cyl(head,.67,3,0,.57,.2,iron,'steel',16);
 cyl(head,.67,3.12,0,.52,.08,paint,'steel',16);
 box(head,.67,3.2,0,.29,.09,.07,iron,'steel');
 box(head,-.68,3.04,-.22,.56,.32,.64,paint,'steel');
 box(head,-.68,3.07,-.55,.43,.14,.05,0x152125,'steel');
 box(head,0,2.44,-1.55,1.23,.97,.72,metal,'steel',-.13);
 for(const k of [-1,1]){
  box(head,k*1.77,2.21,0,.14,.5,.95,paint,'steel',0,0,k*.24);
  box(head,k*1.85,2.24,0,.055,.17,.92,stripe,'steel',0,0,k*.24);
  for(let i=0;i<5;i++)box(head,k*(.17+i*.18),2.28,1.75,.09,.55,.12,iron,'steel',-.28)
 }
 for(const [z,r,len,color] of [[-2,.32,.94,iron],[-2.9,.19,1.54,paint],[-2.52,.23,.14,metal],[-3.58,.21,.12,stripe],[-3.96,.255,.67,iron],[-4.31,.17,.025,coal]])
  cyl(tube,0,0,z,r,len,color,'steel',16,1,PI/2);
 for(const k of [-1,1])for(let i=0;i<3;i++)box(tube,k*.243,0,-3.8-i*.17,.035,.15,.09,coal,'steel');
 bake(base);bake(tube);
 head.remove(tube);bake(head);head.add(tube);
 return p
}
export function building(b){
 const p=group(),{kind,w,d,side}=b;
 if(kind==='cannon')return gunPlatform(side);
 if(kind==='tower'){
  interiorArt(p,p,layout({...b,x:0,z:0},0),true);
  return bake(p)
 }
 box(p,0,-.16,0,w+.18,.47,d+.18,0x777362,'stone');
 if(kind==='bunker'){nestArt(p);return bake(p)}
 const tent=kind==='barracks'||kind==='supply',hq=kind==='hq';
 const color=kind==='supply'?canvasTan:side?0x827766:0x697157;
 const mat=tent?'cloth':hq?'wood':'steel';
 const room=layout({...b,building:true,x:0,z:0});
 for(const q of room.parts){
  if(q.style==='crate'){crate(p,q.x,.08,q.z,1.35);continue}
  box(p,q.x,q.y+q.h/2,q.z,q.w,q.h,q.d,color,mat)
 }
 const rise=b.h-2.84;
 for(const k of [-1,1]){
  box(p,k*w*.25,2.84+rise/2,0,Math.hypot(w/2,rise)+.41,.17,d+.5,hq?0x50584c:color,tent?'cloth':hq?'tile':'steel',0,0,-k*Math.atan2(rise,w/2));
  tri(p,[-k*w/2,2.8,k*d/2,k*w/2,2.8,k*d/2,0,2.84+rise,k*d/2],color,mat);
  for(const n of [-1,1])for(const a of [1.23,w/2-.12])box(p,n*a,1.4,k*(d/2-.13),.14,2.8,.39,wood,'wood');
  box(p,0,2.62,k*d/2,2.65,.23,.36,iron,'steel');
  box(p,0,2.62,k*(d/2+.19),1.2,.08,.04,0xffdf91,'lamp');
  box(p,0,2.76,k*(d/2+.33),2.97,.12,.92,color,mat,k*.15)
 }
 if(hq){
  for(const k of [-1,1]){
   box(p,0,1.65,.23*k,2.94,1.48,.058,0x443e32,'wood');
   box(p,0,1.65,.27*k,2.77,1.32,.035,0xabb29a,'cloth');
   for(let i=0;i<4;i++)box(p,-1+i*.61,1.59+Math.sin(i)*.29,.3*k,.1,.1,.04,k>0?0x974a39:0x424d70)
  }
  cyl(p,-3.64,5.75,.5,.078,9.5,metal,'steel');flag(p,side,10.32).position.set(-3.62,10.32,.5);
  for(let k of [-1,1])bar(p,V(-3.64,9.6,.5),V(-4.94,3.78,k*3.04),.022,coal);
  for(let y=6;y<=8;y+=.76)box(p,-3.64,y,.5,1.62,.061,.06,metal)
 }
 return bake(p)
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
  if(o.room){interiorArt(parent,chunk(o.x,o.z),o.room);continue}
  let p=group(o.breakId?parent:chunk(o.x,o.z),o.x,ground(o.x,o.z)-.08,o.z);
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
   lorry(p,o);
   if(o.burning){
    (parent.userData.truckFires??=[]).push({o,animate:truckFire(parent,o,ground)})
   }
  }else if(o.kind==='rail'||o.kind==='wall'||o.kind==='bags'){
   let bags=o.kind==='bags',len=Math.max(o.w,o.d);
   if(o.d>o.w)p.rotation.y=PI/2;
   if(s.map==='saire'){
    verge(p,o);
    if(!bags)for(const k of [-1,1])brambles(p,len*.37*k,.07,k*.62,Math.floor(9993+o.x*77+k*o.z*19))
   }
   if(o.kind==='wall'&&o.h>1.6&&['fort','delta','crown','estuary'].includes(s.map)){
    const h=o.h+.08;
    box(p,0,h/2-.14,0,len,h-.1,1,0x888473,'stone');
    box(p,0,h-.13,0,len,.26,1.08,0xaea18a,'stone');
    for(let i=0;i<=Math.floor(len/4);i++){
     const x=(len-.7)*(i/Math.floor(len/4)-.5);
     box(p,x,h*.45,0,.65,h*.94,1.16,0x807766,'brick')
    }
   }else if(!bags){
    box(p,0,.496,0,len,1.15,.66,0x988973,'brick');box(p,0,1.09,0,len+.12,.19,.8,0xb8ae92,'stone');
    for(let k of [-1,1])box(p,k*(len/2-.16),.67,0,.66,1.49,.85,0x918473,'brick')
   }else for(let row=0;row<4;row++)for(let i=0;i<len/.92;i++)
    sack(p,-len/2+i*.92+(row%2)*.32,.135+.247*row,0,1.13,.39,.75,r()>.58?0x918463:0x82775d,'cloth',0,r()*.18-.09,r()*.14-.07)
  }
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

