import * as T from 'three';
import {canvas,mats,windTime,PI,col,rock,bar,V} from './mesh.js';
import {bay,houseAt} from './ridge.js';
import {rng} from './sim.js';

// A shared alpha cutout for twig silhouettes. These are attached to the same
// destructible hedge groups as the woody core.
// Thin leaves transmit sunlight most strongly when viewed against the sun.
function transmission(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  #if NUM_DIR_LIGHTS > 0
   vec3 lightDir=directionalLights[0].direction;
   float forward=pow(max(0.,dot(-normalize(vViewPosition),lightDir)),4.);
   float thin=max(0.,-dot(normal,lightDir));
   outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.25,.31,.095)*thin*(.14+forward);
  #endif
  #include <opaque_fragment>
 `)
}
let spray;
function leafMaterial(){
 if(spray)return;
 const r=rng(51);
 const map=canvas(256,256,(c,w,h)=>{
  c.lineCap='round';
  function sprig(x,y,a,len,depth){
   const x2=x+Math.cos(a)*len,y2=y+Math.sin(a)*len;
   c.lineWidth=1+depth;c.strokeStyle='#6b513b';
   c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
   for(let j=0;j<7;j++){
    let t=r(),b=a+(j%2?1:-1)*(.33+.95*r());
    const X=x+(x2-x)*t,Y=y+(y2-y)*t,l=6+10*r();
    c.save();c.translate(X,Y);c.rotate(b);
    c.fillStyle=['#adbb79','#edeb9e','#acaa74','#e1d498','#8c985a'][Math.floor(r()*5)];
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(5,-8,l,-3,l,0);c.bezierCurveTo(l-5,6,4,6,0,0);c.fill();
    c.beginPath();c.moveTo(0,0);c.lineTo(l,0);c.lineWidth=.65;c.strokeStyle='#3f4e2077';c.stroke();
    c.fillStyle='#26311c27';c.beginPath();c.moveTo(0,0);c.lineTo(l,0);c.quadraticCurveTo(.5*l,8,0,0);c.fill();c.restore()
   }
   if(!depth)return;
   for(let k of [-1,0,1])sprig(x2,y2,a+.64*k+(r()-.5)*.42,len*(.54+r()*.19),depth-1)
  }
  for(let i=0;i<6;i++)sprig(128,148,PI/3*i+1,42,2);
 });
 map.anisotropy=4;
 mats.twig=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.44,side:T.DoubleSide});
 mats.twig.onBeforeCompile=transmission;
 spray=new T.PlaneGeometry()
}
export function hedge(p,o,s,ground){
 leafMaterial();
 const len=Math.max(o.d,o.w),r=rng(Math.floor(o.x*1742+o.z*875)),depth=Math.min(o.d,o.w);
 if(o.d>o.w)p.rotation.y=PI/2;
 for(let x=-len/2+.16;x<len/2;x+=.48){
  let y=ground(o.x+(o.d>o.w?0:x),o.z-(o.d>o.w?x:0))-p.position.y;
  let h=o.h*(.78+r()*.2);
  bar(p,V(x,y-.1,0),V(x+r()*.42-.21,y+1.3,.17),.083,0x564934,'bark',5,.34);
  for(let j=0;j<3;j++){
   const tint=s.ridge?(r()>.54?0x827233:0x625429):(r()>.4?0x657237:0x515c34);
   rock(p,x,y+.55+j*(h-.84)/2,(r()-.5)*.34,1.49,1.28,depth*.84,tint,'leaves',0,r()*.34,0);
  }
  for(let j=-1;j<2;j++)for(let q=0;q<3;q++){
   const m=new T.Mesh(spray,mats.twig);
   m.userData={kind:'twig',tint:s.ridge?(r()>.42?0xb98e43:0xaca54c):(r()>.53?0x97af55:0x5f8b4d)};
   m.position.set(x+r()*.27,y+(j?.33+q*(h-.42)/2:h-.05)+r()*.29,j?j*depth*(.36+.103*r()):(q-1)*depth*.3);
   m.scale.setScalar(1.04+r()*.43);
   m.rotation.set(j?(r()-.5)*.83:-1.26,(r()-.5)*1.41,r()*PI);p.add(m)
  }
 }
 for(const k of [-1,1]){
  const x=k*len*.5;
  let y=ground(o.x+(o.d>o.w?0:x),o.z-(o.d>o.w?x:0))-p.position.y;
  for(let j=-1;j<2;j++)for(let i=0;i<6;i++){
   const m=new T.Mesh(spray,mats.twig);m.userData={kind:'twig',tint:s.ridge?(i%2?0xb38435:0x987741):0x859548};
   m.position.set(x+k*(.35+r()*.21),y+.18+i*o.h*.16,depth*j*.27);
   m.rotation.set(r()-.5,PI*.5+r()-.5,r()*PI);
   m.scale.setScalar(.77+r()*.57);p.add(m)
  }
 }
}

// Local clumps are generated from stable world grid coordinates. Moving the
// camera reuses fixed instance buffers and never allocates a new geometry.
export function groundCover(parent,s,soil,span=512){
 const r=rng(405),d=new T.Object3D(),color=new T.Color();
 const pos=[],colors=[];
 for(let k=0;k<21;k++){
  const a=r()*2*PI,h=.128+.32*r(),lean=h*(.19+r()*.83),x=(r()-.5)*.56,z=(r()-.5)*.56;
  const width=.0058+r()*.0145,dx=Math.cos(a)*lean,dz=Math.sin(a)*lean;
  const ux=Math.sin(a)*width,uz=-Math.cos(a)*width;
  const bottom=[x-ux,0,z-uz],edge=[x+ux,0,z+uz],mid=[x+.31*dx-ux*.58,.64*h,z+.31*dz-uz*.58],mid2=[mid[0]+ux*1.16,mid[1],mid[2]+uz*1.16],tip=[x+dx,h,z+dz];
  pos.push(...bottom,...edge,...mid,...mid,...edge,...mid2,...mid,...mid2,...tip);
  for(let level of [.23,.25,.78,.78,.25,.78,.78,.78,1.16])colors.push(level,level,level*.89)
 }
 const blades=new T.BufferGeometry();
 blades.setAttribute('position',new T.Float32BufferAttribute(pos,3));blades.setAttribute('color',new T.Float32BufferAttribute(colors,3));blades.computeVertexNormals();
 const grass=new T.InstancedMesh(blades,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),4600);
 grass.material.onBeforeCompile=sh=>{
  transmission(sh);
  sh.uniforms.breeze=windTime;
  sh.vertexShader='uniform float breeze;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   float wave=sin(dot(root,vec2(.67,.32))+breeze*1.7);
   float flutter=sin(root.x*3.8+position.z*9.+breeze*4.1);
   transformed.xz+=position.y*position.y*vec2(.38*wave+.09*flutter,.17*wave);
  `);
 };
 const gravel=new T.InstancedMesh(new T.IcosahedronGeometry(.69,0),new T.MeshStandardMaterial({roughness:.89}),2100);
 const fallen=new T.InstancedMesh(new T.OctahedronGeometry(.62),new T.MeshLambertMaterial(),2300);
 parent.add(grass,gravel,fallen);
 for(const m of [grass,gravel,fallen]){m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
 // Grass survives in the sheltered strips around cover even in a trampled yard.
 const edges=(s.props||[]).filter(o=>['wall','bags','freight','logs','tree'].includes(o.kind));
 let last;
 function stamp(m,x,y,z,w,h,dz,a,tint,bright){
  if(m.count>=m.instanceMatrix.count||s.biome?.water(x,z)?.edge<.3||s.rooms?.some(r=>!r.tower&&Math.abs(x-r.x)<r.w/2+.22&&Math.abs(z-r.z)<r.d/2+.22))return;
  d.position.set(x,y,z);d.scale.set(w,h,dz);d.rotation.set(0,a,0);d.updateMatrix();
  m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,color.setHex(tint).multiplyScalar(bright))
 }
 return (x,z,h,light)=>{
  const on=h<9;
  grass.visible=gravel.visible=fallen.visible=on;
  if(!on)return;
  const px=Math.round(x/4)*4,pz=Math.round(z/4)*4,id=px+1024*pz+Number(light)*1e6;
  if(last===id)return;
  last=id;grass.count=gravel.count=fallen.count=0;
  const radius=light?12:19;
  if(!light)for(const o of edges){
   if(Math.abs(o.x-px)>radius+8||Math.abs(o.z-pz)>radius+8)continue;
   const rnd=rng(1+Math.abs(Math.floor(o.x*7843+o.z*1543))),tree=o.kind==='tree';
   const length=tree?4:Math.max(o.w,o.d),width=tree?0:Math.min(o.w,o.d);
   for(let n=0;n<length*10;n++){
    const t=rnd()*2*PI,along=(rnd()-.5)*length,side=width*.5+.12+rnd()**2*1.12;
    const X=o.x+(tree?Math.sin(t)*side:o.w>o.d?along:side*Math.sign(t-PI));
    const Z=o.z+(tree?Math.cos(t)*side:o.w>o.d?side*Math.sign(t-PI):along);
    const h=(.43+rnd()*.89)*(.92+.28*Math.sin(X*2+Z));
    stamp(grass,X,s.ground(X,Z)-.032,Z,h,h,h,t,n%5?0x899341:0xc5a354,.68+rnd()*.68)
   }
  }
  for(let i=px-radius;i<=px+radius;i++)for(let j=pz-radius;j<=pz+radius;j++){
   if((i-px)**2+(j-pz)**2>radius*radius)continue;
   let seed=((i+221)*754331^(j+222)*7577)>>>0;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const scale=512/span,index=(Math.floor(i*scale+256)+Math.floor(j*scale+256)*512)*4,road=soil[index]>118||soil[index+2]>100,wooded=soil[index+1]>58;
   const count=road?1:(light?2:4)+Math.floor(rand()*2);
   for(let k=0;k<count;k++){
    const X=i+rand(),Z=j+rand(),y=s.ground(X,Z),size=rand(),a=rand()*PI*2;
    if(s.ridge&&houseAt(X,Z))continue;
    if(s.ridge&&bay(X,Z))continue;
    if(!road&&size<.69){
     const plant=(.43+.84*rand())*(wooded?.77:1);
     const tint=s.ridge?(k===1?0x9c824a:0x816f3a):k===1?0xb09a52:k===2?0x6e812d:0x626c37;
     stamp(grass,X,y-.022,Z,plant*1.33,plant,plant*1.33,a,tint,.74+rand()*.55)
    }else if(size>.61){
     let l=.023+.144*rand()**3;
     stamp(gravel,X,y+.005,Z,l*1.43,l*.51,l,a,size>.83?0x897965:0x5f5343,.7+rand()*.41)
    }
    if(wooded||s.ridge&&size<.51){
     for(let l=0;l<(wooded?3:1);l++){
      const w=.057+.112*rand();
      stamp(fallen,X+rand()*.37,y+.015,Z+rand()*.29,w,.014,w*.57,a+l*1.81,
       s.ridge?(l===0?0xb57631:0x98512a):0x74622e,rand()*.55+.54)
     }
    }
   }
  }
  for(const m of [grass,gravel,fallen]){
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}

// Small bramble clusters only around existing cover, batched into its static mesh.
export function brambles(p,x,y,z,seed){
 leafMaterial();
 const rand=rng(seed);
 for(let i=0;i<9;i++){
  const theta=i*2.4,size=.43+.46*rand();
  const m=new T.Mesh(spray,mats.twig);
  m.userData={kind:'twig',tint:[0x819343,0x738b43,0xb0a651][i%3]};
  m.position.set(x+.27*Math.cos(theta),y+size*.34,z+.27*Math.sin(theta));
  m.rotation.set(-.68+rand()*.4,theta,rand()*2);
  m.scale.setScalar(size);p.add(m)
 }
}
