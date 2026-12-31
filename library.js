import {marksman} from './marksman.js';
import * as T from 'three';
import {setGrip,infantryBody,fieldKit} from './figures.js';
import {gunFinish} from './finish.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {group,box,ell,bar,cyl,bake,texture,PI,V,metal,olive,wood} from './mesh.js';
import {samples} from './sound.js';
import {clamp} from './sim.js';

export const art={},maps={};
const guns={engineer:'garand',mg:'thompson',rifle:'garand',rocket:'bazooka',assault:'thompson'};
export function stride(g){
 let p=g.attributes.position;
 const target=sign=>{
  let a=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=clamp((.975-y)*5,0,1),s=x>0?sign:-sign;
   let angle=s*.61*k,dy=y-.887;
   let h=.887+Math.cos(angle)*dy-Math.sin(angle)*z,depth=Math.cos(angle)*z+Math.sin(angle)*dy;
   if(s<0&&y<.46){depth+=.26*(.46-y);h+=.06*(.46-y)}
   a.set([x,h,depth],i*3)
  }
  return new T.BufferAttribute(a,3)
 };
 // Drop the hip, fold one shin back and plant the opposite foot forward.
 let knee=new Float32Array(3*p.count);
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let thigh=clamp((.91-y)/.46,0,1),shin=clamp((.46-y)/.39,0,1);
  let h=y-.55+thigh*(x<0?.18:.54)+shin*(x<0?.37:.01);
  let depth=z+(x<0?-.21*thigh+.49*shin:-.42*thigh+.08*shin);
  knee.set([x,h,depth],i*3)
 }
 // Fold forward from the hips. Keep the head level with the sights,
 // settle the elbows, and bring one knee forward on each crawl stroke.
 const crawl=sign=>{
  const a=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),leg=clamp((1-y)*3.8,0,1);
   const reach=clamp((y-1.19)*3.2,0,1),head=clamp((y-1.4)*6,0,1);
   const bent=(x*sign>0?1:0)*leg,flex=Math.sin(clamp(y/.95,0,1)*PI);
   const side=x+Math.sign(x)*leg*(.06+.16*bent*flex);
   const h=.17+z*(1-.82*reach)+.125*reach+head*(y-1.43)+.08*flex*bent;
   const depth=(1.51-y)*(1-.86*head)+z*reach-.22*bent;
   a.set([side,Math.max(.03,h),depth],i*3)
  }
  return new T.BufferAttribute(a,3)
 };
 // Lateral strides plant a foot to the side while the rifle stays on target.
 const strafe=sign=>{
  let a=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),amount=clamp((.94-y)/.9,0,1);
   a.set([x+Math.sign(x)*(.11+.15*sign)*amount,y+amount*(sign*x>0?.12:.01),z],3*i)
  }
  return new T.BufferAttribute(a,3)
 };
 // Passing foot bends behind the planted foot halfway between stride extremes.
 const lift=sign=>{
  const a=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const y=p.getY(i);
   a[3*i]=p.getX(i);a[3*i+1]=y;a[3*i+2]=p.getZ(i);
   if(p.getX(i)*sign<0||y>.9)continue;
   const shin=clamp((.47-y)/.41,0,1),knee=Math.sin(PI*clamp(y/.9,0,1));
   a[3*i+1]+=.145*shin+.045*knee;
   a[3*i+2]+=.31*shin-.155*knee
  }
  return new T.BufferAttribute(a,3)
 };
 g.morphAttributes.position=[target(1),target(-1),new T.BufferAttribute(knee,3),crawl(1),crawl(-1),strafe(1),strafe(-1),lift(1),lift(-1)]
}
export async function readyAssets(){
 const source=document.getElementById('cargo'),data=JSON.parse(source.textContent);
 source.remove();const loader=new GLTFLoader(),textureLoader=new T.TextureLoader();
 let items=Object.keys(data);
 for(let i=0;i<items.length;i+=5){
  await Promise.all(items.slice(i,i+5).map(async file=>{
   const [name,type]=file.split('.');
   const url=data[file]===null?'assets/'+file:null;
   const bytesFor=async()=>{
    if(!url)return Uint8Array.from(atob(data[file]),c=>c.charCodeAt(0));
    let res=await fetch(url);
    if(!res.ok)throw Error('Missing asset '+file);
    return new Uint8Array(await res.arrayBuffer())
   };
   if(file==='equipment.webp'){
    const sheet=new Image();
    sheet.src=url||'data:image/webp;base64,'+data[file];
    await sheet.decode();
    document.getElementById('tactical').style.setProperty('--equipment','url("'+sheet.src+'")');
   }else if(type==='wav'){
    samples[name]=await bytesFor()
   }else if(type==='webp'){
    let m=maps[name]=await textureLoader.loadAsync(url||'data:image/webp;base64,'+data[file]);
    m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=6;
    if(!name.endsWith('N'))m.colorSpace=T.SRGBColorSpace;
   }else{
    let bytes=await bytesFor();
    let root=art[name]=(await loader.parseAsync(bytes.buffer,'')).scene;
    root.traverse(m=>{
     if(!m.isMesh)return;
     let mat=m.material;
     m.castShadow=m.receiveShadow=true;
     if(name==='ranger')setGrip(m);
     if(name==='ranger'||name==='grenadier'){stride(m.geometry);m.updateMorphTargets()}
     if(mat.map)mat.map.anisotropy=4;
     if(['villa','manor','cottage'].includes(name)){
      mat.color.set(0xd3c9af);
      mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.26,.63,.11))),.71);')}
     }
     if(mat.normalMap)mat.normalScale.multiplyScalar(.76);
     if(name==='garand')mat.color.set(0xb7c6cf);
     if(name==='oak'||name==='linden'){
      if(/leaf|branch/.test(mat.name)){mat.alphaTest=name==='linden'?.14:.36;mat.normalMap=null;mat.roughness=1;
       if(name==='oak'){
        mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float lum = dot(diffuseColor.rgb,vec3(.21,.72,.07)); diffuseColor.rgb=lum*vec3(.52,.58,.27);')}
       }else{mat.color.setRGB(2.06,1.95,1.43);mat.emissive.setRGB(.011,.015,.007)}}
      else mat.color.set(0x9b948b)
     }
    })
   }
   delete data[file]
  }))
 }
 const paint=texture('stone');
 for(let name of ['sherman','panzer'])art[name].traverse(m=>{
  if(!m.isMesh)return;
  m.material.map=paint;m.material.roughness=.66;m.material.metalness=.22;m.material.color.setScalar(1.29);
  m.material.flatShading=true;
  m.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 pointOnHull;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npointOnHull=position;');
   shader.fragmentShader='varying vec3 pointOnHull;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
    'vec3 q=pointOnHull*1.48;',
    'vec3 wt=abs(normalize(cross(dFdx(q),dFdy(q)))); wt*=wt;',
    'float patina=dot(wt,vec3(texture2D(map,q.zy).r,texture2D(map,q.xz).r,texture2D(map,q.xy).r));',
    'vec3 chipped=texture2D(map,(q.xy+q.zy)*.68).rgb;',
    'float wear=smoothstep(.27,.66,patina+chipped.g*.18);',
    'diffuseColor.rgb*=vec3(.94,.87,.76)*(.43+patina*.81);',
    'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.164,.105),wear*.27);',
    'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.047,.023),clamp(.67-q.y*.68,0.,.45));'
   ].join('\n'))
  }
 })
}
function beltGun(p){
 const kit=group();
 cyl(kit,0,.001,-.84,.026,.62,metal,'steel',16,1,PI/2);
 for(let i=0;i<11;i++)cyl(kit,0,0,-.61-.036*i,.032,.014,0x262922,'steel',12,1,PI/2);
 for(const k of [-1,1])bar(kit,V(0,-.02,-.89),V(k*.09,-.11,-.59),.008,metal,'steel');
 box(kit,-.091,-.073,-.42,.12,.142,.16,olive,'steel');
 for(let j=0;j<8;j++)cyl(kit,-.037-j*.014,.016-Math.pow(j*.021,2),-.417,.007,.075,0xc79446,'steel',8,1,PI/2);
 p.add(bake(kit))
}
export function soldier(side,kind){
 const p=group(),body=infantryBody(art,side),gun=kind==='sniper'?marksman():art[guns[kind]].clone();p.add(body,gun);
 if(kind!=='sniper')gun.traverse(m=>{if(m.isMesh)gunFinish(m,kind)});
 if(kind==='mg')beltGun(gun);
 gun.position.set(.095,1.427,-.196);
 if(kind==='rocket')gun.position.set(.117,1.517,-.109);
 fieldKit(p,side,kind);
 return {p}
}
export function armor(side){
 let src=art[side?'panzer':'sherman'],p=group(),hull=group(p),head=group(p),barrel=group(p,0,2.214,0);
 for(let o of src.children){
  let target=o.name==='cannon'?barrel:o.name==='turret'?head:hull,m=o.clone();target.add(m);m.position.y-=target.position.y
 }
 let skirts=group(hull);skirts.name="skirts";
 for(let k of [-1,1])for(let i=-2;i<=2;i++){
  box(skirts,k*1.59,.992,i, .091,1.06,.98,side?0x676556:0x676849,'steel');
  for(let d of [-.34,.34])box(skirts,k*1.64,1.38,i+d,.04,.078,.074,metal)
 }
 bake(skirts);skirts.visible=false;
 if(!side){
  const rack=group(hull);
  for(let side of [-1,1]){
   box(rack,side*1.44,1.17,0,.19,.087,5.45,0x535542,'steel');
   for(let i=0;i<6;i++){
    const z=-2.1+i*.83;
    cyl(rack,side*1.43,.56,z,.326,.09,0x36352e,'steel',16,1,0,PI/2);
    cyl(rack,side*1.493,.56,z,.182,.08,0x69634c,'steel',12,1,0,PI/2);
    cyl(rack,side*1.546,.56,z,.082,.065,0x383328,'steel',10,1,0,PI/2)
   }
   for(let z of [.63,1.46,2.29]){
    box(rack,side*1.38,1.49,z,.31,.47,.76,0x877457,'cloth');
    for(const dz of [-.24,.24])box(rack,side*1.39,1.49,z+dz,.35,.51,.061,0x403b2b,'cloth')
   }
  }
  cyl(rack,0,1.76,2.83,.235,2.55,0x89795b,'cloth',16,1,0,PI/2);
  for(const x of [-.91,.91])cyl(rack,x,1.76,2.83,.251,.09,0x40352b,'cloth',12,1,0,PI/2);
  bake(rack);
  let shape=new T.Shape();
  for(let j=0;j<10;j++){let a=j*PI/5,r=j%2?.116:.277;shape[j?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
  let g=new T.ShapeGeometry(shape),mat=new T.MeshStandardMaterial({color:0xd5d3bd,side:T.DoubleSide});
  for(let k of [-1,1]){let o=new T.Mesh(g,mat);o.position.set(k*1.166,2.24,-.047);o.rotation.y=k*PI/2;head.add(o)}
 }
 return {p}
}
// Widen just the inner rim of the first-person peep sights so a distant
// soldier stays visible through the aperture on a laptop display.
function openSight(mesh,kind){
 if(!['assault','rifle'].includes(kind))return;
 const rifle=kind==='rifle',x=rifle?.00091:-.000105,y=rifle?.06176:.06369,z=rifle?-.083:-.2275;
 mesh.geometry=mesh.geometry.clone();const pos=mesh.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
  if(Math.abs(pos.getZ(i)-z)>.003)continue;
  const dx=pos.getX(i)-x,dy=pos.getY(i)-y;
  const radius=Math.hypot(dx,dy);
  if(radius<.0005||radius>.0021)continue;
  const scale=rifle?2.17:1.91;
  pos.setXY(i,x+dx*scale,y+dy*scale*(rifle?1:.91))
 }
 pos.needsUpdate=true
}
export function weapon(kind){
 if(kind==='mg'){const w=weapon('assault');beltGun(w);return w}
 let p=group(),hands=group();
 if(kind==='sniper'){p.add(marksman(true));return p}
 if(kind==='tank'){
  cyl(hands,0,0,-1.85,.14,3.47,0x687247,'steel',36,1.21,PI/2);
  for(let [z,r,l] of [[-.617,.206,.845],[-.96,.218,.073],[-2.67,.16,.051],[-3.51,.156,.29],[-3.62,.168,.045]])
   cyl(hands,0,0,z,r,l,0x525847,'steel',32,1,PI/2);
  box(hands,0,-.42,-.82,4,.32,1.26,olive,'steel');
  for(let i=-9;i<=9;i++)cyl(hands,i*.096,-.247,-1.37,.019,.024,metal,'steel',6);
 }else{
  let gun=art[guns[kind]].clone();
  gun.traverse(m=>{if(m.isMesh){openSight(m,kind);gunFinish(m,kind,true);m.castShadow=false;m.receiveShadow=false}});
  p.add(gun);return p
 }
 p.add(bake(hands,false));return p
}
