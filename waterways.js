import * as T from 'three';
import {windTime} from './mesh.js';
import {maps} from './library.js';

// Join the lake and its winding channel in one strip so the normal map
// flows continuously past the mouth and there are no overlapping surfaces.
export function waterways(parent,s){
 const positions=[],indices=[],uv=[],colors=[];
 for(const b of s.biome.rivers){
  const start=positions.length/3;
  for(let i=0;i<=b.length+b.r+1;i++){
   const t=i-b.r-1,y=b.level(t);
   const lake=k=>b.bank(t*b.r/(b.r+1),k)+1;
   const channel=t>0?b.width(t)+1.1:0;

   for(let j=0;j<=8;j++){
    const half=Math.max(lake(j<4?-1:1),channel);
    const p=b.point(t,b.bend(t)+half*(j/4-1)),edge=Math.abs(j-4)/4;
    const deep=Math.max(0,1-Math.hypot(t/b.r,edge));
    positions.push(p.x,y,p.z);uv.push(p.x*.155,p.z*.155);
    colors.push(.075+.15*edge**4-.056*deep,.155+.083*edge**3-.078*deep,.149+.018*edge-.052*deep);
    if(i&&j){
     const a=start+i*9+j;
     indices.push(a-10,a,a-9,a-10,a-1,a)
    }
   }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.28,metalness:.13,normalMap:maps.trackN,normalScale:new T.Vector2(.26,.37)});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.waterTime=windTime;
  shader.vertexShader='uniform float waterTime;\n'+shader.vertexShader.replace('#include <uv_vertex>',
   '#include <uv_vertex>\n vNormalMapUv += vec2(waterTime*.024, sin(position.x*.71+waterTime*.83)*.018-waterTime*.012);');
 };
 const water=new T.Mesh(geometry,mat);water.receiveShadow=true;parent.add(water);
 // Small, non-blocking shingle clusters outline the water even at commander zoom.
 const stones=[],dummy=new T.Object3D();
 let seed=9472;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const b of s.biome.rivers)for(let t=-b.r;t<b.length;t+=.74)for(const k of [-1,1]){
  if(Math.sin(t*.41+k)<-.24&&random()>.15)continue;
  for(let i=0;i<4;i++){
   const v=Math.max(b.bank(t,k),t>0?b.width(t):0);
   const p=b.point(t,b.bend(t)+k*(v+random()*2.15-.46)),size=.06+.32*random()**2;
   dummy.position.set(p.x,s.ground(p.x,p.z)-size*.09,p.z);
   dummy.rotation.set(random()*.51,random()*6,random()*.48);
   dummy.scale.set(size*1.3,size*.68,size);dummy.updateMatrix();
   stones.push(dummy.matrix.clone())
  }
 }
 const gravel=new T.InstancedMesh(new T.IcosahedronGeometry(.83),new T.MeshStandardMaterial({roughness:1}),stones.length);
 stones.forEach((matrix,i)=>{
  gravel.setMatrixAt(i,matrix);
  gravel.setColorAt(i,new T.Color(i%3?0x817866:0x706e62).multiplyScalar(.4+random()*.64))
 });
 gravel.receiveShadow=true;parent.add(gravel)
}
export function paintFields(c,s,chart){
 if(!s.biome)return;
 for(const {x,z,type} of s.biome.fields.values()){
  c.fillStyle=chart?(type==='plain'?'#948456':type==='reeds'?'#496e54':'#728039'):(type==='plain'?'#561700af':'#00660098');
  c.fillRect(x-1,z-1,2.05,2.05)
 }
 for(const b of s.biome.rivers){
  c.beginPath();
  for(let t=0;t<=b.length;t+=2){
   const p=b.point(t,b.bend(t));c.lineTo(p.x,p.z)
  }
  c.lineWidth=chart?10:14;c.strokeStyle=chart?'#548a92':'#b14500';c.stroke();
  c.beginPath();c.ellipse(b.x,b.z,b.r,b.R,Math.atan2(b.dz,b.dx),0,2*Math.PI);
  c.fillStyle=c.strokeStyle;c.fill();
  if(chart){
   c.beginPath();c.ellipse(b.x,b.z,b.r*.77,b.R*.77,Math.atan2(b.dz,b.dx),0,2*Math.PI);
   c.fillStyle='#274e63';c.fill()
  }
 }
}
