import {flatWater} from './lighting.js';
import {waterways,paintFields} from './waterways.js';
import {terrainAt} from './biomes.js';
import * as T from 'three';
import {V,PI,col,canvas,group,noise,windTime} from './mesh.js';
import {groundCover} from './foliage.js';
import {detailMap} from './finish.js';
import {ridgeRoads,bay,ridgeSurface} from './ridge.js';
import {RIVER,roads as saireRoads,bridges,onRoad} from './front.js';
import {rng,clamp} from './sim.js';
import {art,maps} from './library.js';

export function terrain(parent,s){
 const ground=s.ridge?(x,z)=>bay(x,z)?ridgeSurface(x,z):s.ground(x,z):s.ground,roads=s.roads??(s.ridge?ridgeRoads:saireRoads);
 const span=s.ffa?1280:s.large?896:512,tileWidth=span/8;
 let r=rng(91);
 const mask=canvas(2048,2048,(c,w,h)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,h);c.translate(w/2,h/2);c.scale(w/span,h/span);
  function halo(x,z,rx,ry,color,a){
   c.save();c.translate(x,z);c.scale(rx,ry);c.globalAlpha=a;
   let grad=c.createRadialGradient(0,0,.06,0,0,1);grad.addColorStop(0,color);grad.addColorStop(1,'transparent');c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(let i=0;i<1360;i++)halo(s.large?(r()*2-1)*s.X:63+r()*170,(r()*2-1)*(s.Z+26),8+r()*12,13,'#00ff00',s.ridge?.26:.44);
  for(let p of s.props){
   if(p.kind==='tree')halo(p.x,p.z,6,6,'#00fe00',.71);
   if(p.kind==='home'||p.kind==='church')halo(p.x,p.z,p.w*1.48,p.d*1.28,'#0000ff',.92)
  }
  paintFields(c,s,false);
  if(s.map==='saire')for(let x of [-13,-18]){c.fillStyle='#ff2000';c.fillRect(x-2.2,-239,4.4,478)}
  if(s.map==='saire'){c.fillStyle='#ed3700';c.fillRect(RIVER-7,-256,14,512)}
  for(let [width,...road] of roads){
   c.lineCap=c.lineJoin='round';
   for(let i=0;i<10;i++){
    c.strokeStyle=road[0][0]<-92&&road[1][0]<-94?'rgba(0,0,255,.43)':'rgba(255,0,0,.42)';
    c.lineWidth=width*(1.4-.076*i);
    c.beginPath();for(let [x,z] of road)c.lineTo(x,z);c.stroke()
   }
  }
  if(s.ffa)for(const p of s.starts)halo(p.x,p.z,24,24,'#fa0000',.72);
  else for(let k of [-1,1])for(let i=0;i<4;i++)halo((i-2)*8,(s.HQ-12)*k,18,18,'#fa0000',.68);
  if(s.ridge)halo(0,0,58,74,'#fb1000',1);
  halo(0,1,42,39,'#e82000',1);if(!s.large)halo(-106,-6,40,41,'#0000ff',1);
  for(let i=0;i<2700;i++)halo((r()*2-1)*(s.X+7),(r()*2-1)*(s.Z+11),r()*4+1,r()*6+1,'#fa1300',r()*.7);
  for(let [width,...road] of roads){
   if(width<5)continue;
   for(let side of [-1,1])for(let k of [-.12,.12]){
    c.lineWidth=.32;c.strokeStyle='rgba(0,0,0,.34)';c.beginPath();
    for(let j=0;j<road.length;j++){
     let [x,z]=road[j],a=road[Math.max(0,j-1)],b=road[Math.min(road.length-1,j+1)],h=Math.atan2(b[1]-a[1],b[0]-a[0]);
     c.lineTo(x+Math.sin(h)*(k+side*1.12),z-Math.cos(h)*(k+side*1.12))
    }c.stroke()
   }
  }
 });
 mask.colorSpace=T.NoColorSpace;
 const zones=document.createElement('canvas');zones.width=zones.height=512;
 const brush=zones.getContext('2d');brush.drawImage(mask.image,0,0,512,512);
 parent.userData.span=span;
 parent.userData.zones=brush.getImageData(0,0,512,512).data;
 // Soft ground occlusion only needs two samples per metre. Surface textures
 // and the sharply defined road mask keep their full resolution.
 let lights=canvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#b8b8b8';c.fillRect(0,0,w,h);c.translate(w/2,h/2);c.scale(w/span,h/span);
  function shadow(x,z,w,d,amount,color='#1d1d1d'){
   c.save();c.translate(x,z);c.scale(w,d);
   c.globalAlpha=amount;
   let q=c.createRadialGradient(0,0,.21,0,0,1);q.addColorStop(0,color);q.addColorStop(1,'transparent');
   c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(let j=0;j<1600;j++)shadow((r()*2-1)*(s.X+30),(r()*2-1)*(s.Z+30),4+r()*24,6+r()*27,r()*.35,r()>.57?'#ffffff':'#515151');
  for(let o of s.props)if(o.kind!=='river'&&!o.air&&!o.routeOnly){
   shadow(o.x,o.z,o.w*.86+1.98,o.d*.86+1.98,o.kind==='tree'?.5:.67);
   if(o.kind==='tree')shadow(o.x+1.8,o.z+2,6.1,6.3,.37)
  }
  for(const o of s.ruins)shadow(o.x,o.z,o.w*.74,o.d*.74,.79,'#392e28');
  for(let j=0;j<490;j++){
   let x=(r()*2-1)*s.X,z=(r()*2-1)*s.Z,w=.47+r()*2.6;
   shadow(x,z,w*1.34,w,.74);shadow(x-.15,z-.28,w*.69,w*.61,.49)
  }
  for(let [width,...road] of roads){
   if(width<5)continue;
   for(let side of [-1,1]){
    c.lineWidth=.49;c.strokeStyle='rgba(19,19,19,.47)';c.beginPath();
    for(let i=0;i<road.length;i++){
     let [x,z]=road[i],p=road[Math.max(i-1,0)],q=road[Math.min(i+1,road.length-1)],a=Math.atan2(q[1]-p[1],q[0]-p[0]);
     c.lineTo(x+Math.sin(a)*1.12*side,z-Math.cos(a)*1.12*side)
    }c.stroke()
   }
  }
 });
 lights.colorSpace=T.NoColorSpace;
 // Every trench edge is an even metre. Two-metre triangles meet it exactly.
 let steps=s.large?448:s.ridge?256:384;
 let g=new T.PlaneGeometry(span,span,steps,steps).rotateX(-PI/2),a=g.attributes.position;
 for(let i=0;i<a.count;i++)a.setY(i,ground(a.getX(i),a.getZ(i)));
 if(s.ridge){
  const src=g.index.array,idx=[];
  for(let n=0;n<src.length;n+=3){
   const i=src[n],j=src[n+1],k=src[n+2];
   if(!bay((a.getX(i)+a.getX(j)+a.getX(k))/3,(a.getZ(i)+a.getZ(j)+a.getZ(k))/3))idx.push(i,j,k)
  }
  g.setIndex(idx)
 }
 g.computeVertexNormals();
 let mat=new T.MeshStandardMaterial({map:mask,roughness:1});
 mat.customProgramCacheKey=()=>s.map;
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 relief;\n'+sh.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n relief=vec2(position.y,1.-normal.y);');
  sh.fragmentShader='varying vec2 relief;\n'+sh.fragmentShader;
  let textures={clouds:maps.cloudbank,micro:detailMap(),baseGrass:maps.sward,dirt:maps.track,woods:maps.needles,stone:maps.pave,lightTex:lights,GN:maps.swardN,DN:maps.trackN,CN:maps.paveN};
  for(let k in textures)sh.uniforms[k]={value:textures[k]};
  sh.fragmentShader='uniform sampler2D '+Object.keys(textures).join(',')+';\n'+sh.fragmentShader;
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',[
  'vec2 world=vMapUv*'+span+'.; vec3 edge=texture2D(baseGrass,world*.137).rgb;',
  'vec4 grain=texture2D(micro,world*.724);',
  'vec4 swatch=texture2D(micro,world*.028);',
  'vec3 w=texture2D(map,vMapUv+(edge.rg-.22)*.0041).rgb;',
  'w=smoothstep(.095,.93,w); float light=texture2D(lightTex,vMapUv+(edge.rb-.23)*.005).r;',
  s.map==='pass'||s.map==='delta'||s.map==='estuary'?'vec3 grass=texture2D(baseGrass,world*.239).rgb*vec3(.58,.86,.61);':s.map==='canal'?'vec3 grass=texture2D(baseGrass,world*.239).rgb*vec3(.94,.87,.56);':s.ridge?'vec3 grass=texture2D(baseGrass,world*.239).rgb*vec3(1.14,.82,.57);':'vec3 grass=texture2D(baseGrass,world*.239).rgb*vec3(.67,.93,.79);',
  'grass*=mix(vec3(.77,.94,.67),vec3(1.21,1.01,.88),swatch.a);',
  'vec3 mud=texture2D(dirt,world*.164).rgb*vec3(.91,.84,.76);',
  'vec3 litter=texture2D(woods,world*.214).rgb;',
  'vec3 path=mix(mix(grass,litter*1.06,w.g*.75),mud,w.r);',
  'path=mix(path,texture2D(stone,world*.189).rgb*.8,w.b);',
  'float rock=smoothstep(.015,.19,relief.y+(.5-grain.a)*.065);',
  'path=mix(path,vec3(.135,.129,.114)*(.36+grain.a*.58+swatch.a*.65+edge.g*.54),rock*.85);',
  s.map==='pass'?'path=mix(path,vec3(.64,.73,.82)*(.74+.36*grain.a),smoothstep(27.,37.,relief.x+swatch.a*7.-rock*6.)*(1.-w.r));':'',
  s.map==='six'?'path*=mix(vec3(.84,.92,.78),vec3(1.42,.94,.62),smoothstep(-4.,11.,relief.x));':'',
  s.map==='canal'?'path=mix(path,texture2D(stone,world*.18).rgb*.57,(1.-smoothstep(42.,67.,abs(world.y-448.)))*.66);':'',
  'vec2 bounds=abs(world-'+span/2+'.)-vec2('+s.X+'.,'+s.Z+'.); float edgeDist=max(bounds.x,bounds.y);',
  'path=mix(path,vec3(.013,.019,.016),smoothstep(.0,47.,edgeDist));',
  'float dampSoil=smoothstep(.385,.715,grain.a*.36+swatch.a*.63+(.62-light)*.52);',
  'float wet=dampSoil*clamp(.24+w.r+w.b*.74,0.,1.);',
  'float nearSoil=1.-smoothstep(12.,38.,vViewPosition.z);',
  'float pool=nearSoil*(1.-smoothstep(.001,.015,relief.y))*smoothstep(.556,.635,grain.a*.18+swatch.a*.48+texture2D(micro,world*.173).a*.34)*smoothstep(.42,.96,w.r+.65*w.b);',
  'float wheel=abs(abs(world.x-'+span/2+'.+.062*(grain.a-.5)+.24*sin(world.y*.15))-1.16);',
  'float rut=(1.-smoothstep(.13,.32,wheel))*w.r*nearSoil;',
  'float tread=smoothstep(.23,.46,abs(fract(world.y*4.8+wheel*.87)-.5));',
  'path*=1.-rut*(.28+.21*tread);',
  'wet=max(wet,max(pool,.78*rut));',
  'path*=mix(1.,.54,wet)*(.73+.55*grain.g+.19*(swatch.b-.4));',
  'diffuseColor.rgb *= path*clamp(light*1.51,.315,1.45)*(.82+edge.r*.69);'].join('\n'));
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',[
   'vec3 surface=mix(texture2D(GN,world*.239).xyz,texture2D(DN,world*.164).xyz,w.r);',
   'surface=mix(surface,texture2D(CN,world*.189).xyz,w.b)*2.-1.;',
   'normal=normalize(normal+mat3(viewMatrix)*vec3(surface.x+(grain.r-.5)*.24,0.,-surface.y+(grain.g-.5)*.26)*(.86-.48*wet)*(1.-pool*.96));',
   'roughnessFactor=clamp(mix(.94,.32,wet)+nearSoil*(grain.g-.45)*.24-.16*pool,.15,1.);'].join('\n'));
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',[
   'float grazing=1.-max(0.,dot(normalize(vViewPosition),normal));',
   'vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);',
   'float az=atan(ray.z,ray.x)/6.2831853;',
   'vec2 skyUV=vec2(abs(fract(az*2.+.13)*2.-1.),clamp(ray.y*1.38+.02,.01,.91));',
   'vec3 reflected=mix(vec3(.32,.38,.47),texture2D(clouds,skyUV,2.).rgb,.72);',
   'float fresnel=.038+.78*pow(clamp(grazing,0.,1.),4.);',
   'float sheen=(.36*wet*wet+.84*pool)*fresnel*clamp(light*1.45,.18,1.);',
   'outgoingLight=mix(outgoingLight,reflected,sheen);',
   '#include <opaque_fragment>'].join('\n'))
 };
 // Split only the indices. Shared vertices keep the lighting continuous across
 // tile boundaries while the GPU can skip the ground behind the camera.
 const chunks=Array.from({length:64},()=>[]),src=g.index.array;
 for(let i=0;i<src.length;i+=3){
  const index=src[i],x=Math.min(7,Math.floor((a.getX(index)+span/2)/tileWidth)),z=Math.min(7,Math.floor((a.getZ(index)+span/2)/tileWidth));
  chunks[x+z*8].push(index,src[i+1],src[i+2])
 }
 for(let i=0;i<64;i++){
  let tile=new T.BufferGeometry();
  for(const attr in g.attributes)tile.setAttribute(attr,g.attributes[attr]);
  tile.setIndex(chunks[i]);tile.boundingSphere=new T.Sphere(V((i%8-3.5)*tileWidth,5,(Math.floor(i/8)-3.5)*tileWidth),Math.hypot(tileWidth*.71,s.map==='pass'?46:18));
  let m=new T.Mesh(tile,mat);m.receiveShadow=true;parent.add(m)
 }
 waterways(parent,s);
 if(s.map==='canal'){
  const water=new T.Mesh(new T.PlaneGeometry(span,22).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x496873,roughness:.31,metalness:.27,normalMap:maps.trackN,normalScale:new T.Vector2(.25,.33)}));
  const uv=water.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*87,uv.getY(i)*2.4);
  water.position.y=-.4;parent.add(water);flatWater(parent,water,true,maps.trackN)
 }
 if(s.ridge||s.large)return;
 let water=new T.Mesh(new T.PlaneGeometry(9.86,510).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x56737a,roughness:.39,metalness:.14,normalMap:maps.trackN,normalScale:new T.Vector2(.31,.37)}));
 water.geometry.attributes.uv.array.forEach((value,j,arr)=>arr[j]=value*(j%2?48:1.4));water.position.set(RIVER,-.31,0);parent.add(water);flatWater(parent,water,false,maps.trackN);
 // Sample in world space so neighbouring stones share a waterline, not a pattern.
 const shingle=new T.MeshStandardMaterial({roughness:.88});
 shingle.onBeforeCompile=sh=>{
  sh.uniforms.grit={value:detailMap()};
  sh.vertexShader='varying vec3 bankPos;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   bankPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
  sh.fragmentShader='varying vec3 bankPos; uniform sampler2D grit;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec4 chip=texture2D(grit,bankPos.xz*.81+bankPos.y*vec2(.36,-.58));
   float dry=smoothstep(-.32,-.16,bankPos.y+.07*(chip.a-.5));
   diffuseColor.rgb*=mix(.38,1.,dry)*(.46+.86*chip.a+.34*chip.g);
   roughnessFactor=mix(.32,.93,dry);`)
 };
 let gravel=new T.InstancedMesh(new T.IcosahedronGeometry(.64,1),shingle,3200),obj=new T.Object3D(),count=0;
 for(let i=0;i<3200;i++){
  let x=RIVER+(r()<.5?-1:1)*(5.3+r()*2.35),z=r()*417-208;
  if(bridges.some(q=>Math.abs(q-z)<7.5))continue;
  let width=.23+r()*.64;
  obj.position.set(x,ground(x,z),z);obj.scale.set(width*1.37,width*(.48+.3*r()),width);obj.rotation.set(r()*.46,r()*PI,r()*.42);obj.updateMatrix();
  gravel.setMatrixAt(count,obj.matrix);gravel.setColorAt(count++,col(0x796f5b).multiplyScalar(.45+r()*.86))
 }
 gravel.count=count;gravel.castShadow=gravel.receiveShadow=true;parent.add(gravel)
}
// Render a crown and trunk from the actual model once. The far woodland shares this cutout.
function treeCard(renderer,src,above=false){
 const size=512,target=new T.WebGLRenderTarget(size,size);
 const s=new T.Scene(),cam=new T.OrthographicCamera(-.54,.54,.54,-.54,.01,6);
 cam.position.set(0,above?2.3:.5,above?1:2);cam.lookAt(0,.5,0);
 let key=new T.DirectionalLight(0xffe2b9,2.69);key.position.set(-3,5,2);
 s.add(src.clone(),key,new T.HemisphereLight(0xfff4e3,0xa6aaa1,1.97));
 renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear(true,true,true);renderer.render(s,cam);renderer.setRenderTarget(null);
 return target.texture
}
// Branch fans share one vertex-coloured mesh and the same distant cards as the broadleaves.
function blackPine(){
 const tree=new T.Group(),rand=rng(42),vertices=[],colors=[];
 function face(a,b,c,color){
  vertices.push(...a,...b,...c);
  for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b)
 }
 const trunk=new T.CylinderGeometry(.006,.025,.94,9).translate(0,.47,0);
 tree.add(new T.Mesh(trunk,new T.MeshStandardMaterial({color:0x503f31})));
 for(let j=0;j<18;j++){
  const y=.22+j*.042,r=.32*(1-j/20);
  for(let i=0;i<12;i++){
   const a=i*PI/6+j*2.4,R=r*(.63+rand()*.4),dy=.024*rand();
   const at=(theta,d,h)=>[Math.cos(theta)*d,y+h,Math.sin(theta)*d];
   const tint=new T.Color(0x294e37).multiplyScalar(.65+rand()*.56+j*.025);
   for(let k=-2;k<=2;k++){
    const end=at(a+k*.125,R*(1-Math.abs(k)*.16),dy-.18*R);
    const root=at(a,.003,.059),tip=at(a+k*.13+.08,R*.72,dy+.019);
    face(root,end,tip,tint);face(root,tip,at(a+k*.13+.15,R*.91,dy-.23*R),tint)
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});mat.name='branches';
 tree.add(new T.Mesh(g,mat));return tree
}
export function forest(parent,s,renderer){
 const ground=s.ground;
 let r=rng(243),trees=s.props.filter(o=>o.kind==='tree').map(o=>({...o}));
 for(let i=0;i<960;i++){
  let x=(r()*2-1)*(s.X+65),z=(r()*2-1)*(s.Z+47);
  if(Math.abs(x)<s.X+8&&Math.abs(z)<s.Z+9)continue;
  trees.push({x,z,height:6+14*r(),poplar:r()<.37,turn:r()*PI})
 }
 let mtx=new T.Object3D(),levels=[],geos=[];
 for(let i=0;i<2;i++){
  let src=i&&s.map==='pass'?blackPine():art[i?'linden':'oak'].clone();
  if(!i){
   // Keep the broad trunk but replace the large leaf cards with smaller oak branches.
   let twigs=art.linden.children.find(m=>m.material?.name==='branches_projection');
   let large=src.children.find(m=>m.material?.name==='leaf');
   if(twigs&&large){
    src.remove(large);
    for(let j=0;j<2;j++){
     let q=twigs.clone();q.geometry=q.geometry.clone();
     q.geometry.scale(1-j*.18,.84,1-j*.18).rotateY(j*1.84).translate(0,.115+j*.034,0);
     src.add(q)
    }
   }
  }
  src.traverse(m=>{
   if(m.isMesh&&/leaf|branch/i.test(m.material.name)){
    m.material=m.material.clone();
    m.material.color.multiply(s.ridge?(i?new T.Color(1.72,.73,.27):new T.Color(2.02,.46,.21)):new T.Color(.89,1.06,.74));
    m.material.side=T.DoubleSide;m.material.alphaToCoverage=true
   }
  });
  let map=treeCard(renderer,src),crown=treeCard(renderer,src,true),far=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,alphaTest:.26,side:T.DoubleSide,color:0xe1dcc9}),trees.length*2);
  far.frustumCulled=false;parent.add(far);
  let hi=[];
  src.traverse(m=>{
   if(!m.isMesh)return;
   if(/leaf|branch/i.test(m.material.name)){
    m.material.onBeforeCompile=sh=>{
     sh.uniforms.treeTime=windTime;
     sh.vertexShader='uniform float treeTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'float gust=treeTime*1.52+dot(instanceMatrix[3].xz,vec2(.23,.14));',
      'transformed.xz+=position.y*position.y*vec2(.012*sin(gust)+.004*sin(gust*3.+position.z*34.),.007*cos(gust));'
     ].join('\n'))
    };m.material.needsUpdate=true
   }
   let batch=new T.InstancedMesh(m.geometry,m.material,35);batch.castShadow=batch.receiveShadow=true;batch.frustumCulled=false;parent.add(batch);hi.push(batch)
  });
  levels.push({far,hi,crown,map,trees:trees.filter((o,j)=>+(j%6!==0)===i)})
 }
 let lastX=1e4,lastZ=1e4,lastHeight=0,lastLight=false,lastRange=0;
 return (x,z,h,light=false,range=157)=>{
  if(lastRange===range&&lastLight===light&&Math.hypot(lastX-x,lastZ-z)<4&&(h<9)===(lastHeight<9)&&Math.abs(h-lastHeight)<7)return;
  lastX=x;lastZ=z;lastHeight=h;lastLight=light;lastRange=range;
  for(let {far,hi,crown,map,trees} of levels){
   far.material.map=h<9?map:crown;
   for(let t of trees)t.range=(x-t.x)**2+(z-t.z)**2;trees.sort((a,b)=>a.range-b.range);
   let n=0,k=0;
   for(let t of trees){
    if(h<9&&t.range>range*range)break;
    let w=t.height*(t.poplar?.55:1.08),height=t.height,y=ground(t.x,t.z)-.3;
    if(t.range<(h<14?(light?30:42):38)**2&&n<(light?(h<14?7:5):(h<14?14:10))&&h<93){
     mtx.position.set(t.x,y,t.z);mtx.scale.set(w,height,w);mtx.rotation.set(0,t.turn,0);mtx.updateMatrix();
     for(let b of hi)b.setMatrixAt(n,mtx.matrix);n++
    }else{
     mtx.position.set(t.x,y+height*.5,t.z);mtx.scale.set(w*1.08,height*1.08,1);
     for(let a of (h<9?[0,PI*.5]:[0])){mtx.rotation.set(h<9?-.19:-1.06,h<9?t.turn+a:0,h<9?0:t.turn*.3,'YXZ');mtx.updateMatrix();far.setMatrixAt(k++,mtx.matrix)}
    }
   }
   for(let b of hi){b.count=n;b.instanceMatrix.needsUpdate=true}
   far.count=k;far.instanceMatrix.needsUpdate=true
  }
 }
}
export function undergrowth(parent,s){
 const ground=s.ground;
 const flowers=vergeFlowers(parent,s);
 const near=groundCover(parent,s,parent.userData.zones,parent.userData.span);
 let r=rng(861),chunks={};
 function patch(x,z){
  let id=Math.floor(x/40)+'_'+Math.floor(z/40);
  return chunks[id]??={p:[],x:Math.floor(x/40)*40+20,z:Math.floor(z/40)*40+20}
 }
 for(let i=0;i<(s.large?114000:73500);i++){
  let x=(r()*2-1)*(s.X+7),z=(r()*2-1)*(s.Z+5);
  if(s.large?(s.map==='canal'&&Math.abs(z)<13||onRoad(x,z,-.42,s.roads)):s.ridge?(bay(x,z)||onRoad(x,z,-.4,ridgeRoads)||Math.abs(x+104)<26&&Math.abs(z)<49):Math.abs(x-RIVER)<6||Math.abs(x+13)<2.08||Math.abs(x+18)<2.1||onRoad(x,z,-.42)||Math.abs(x+105)<44&&Math.abs(z)<80)continue;
  if(s.rooms?.some(r=>!r.tower&&Math.abs(x-r.x)<r.w/2+.3&&Math.abs(z-r.z)<r.d/2+.3))continue;
  if(s.biome.water(x,z)?.edge<.3)continue;
  let {p}=patch(x,z),y=ground(x,z)-.069,plain=terrainAt(s,{x,z})==='plain';
  if(s.map==='pass'&&y>27)continue;
  let color=col(plain?0xb7a465:s.ridge?(r()<.55?0x93793d:0x79612e):r()<.27?0x706729:0x59632a).multiplyScalar(.5+r()*.69),h=plain?.17:r()*.35+.17;
  p.push(x,y,z,r()*PI*2,.83+.33*r(),h,color.r,color.g,color.b)
 }
 // Seeded clumps use the same two-metre cells as concealment and the map.
 const fieldRand=rng(729);
 for(const cell of s.biome.fields.values()){
  if(cell.type==='plain')continue;
  const reed=cell.type==='reeds';
  for(let j=0;j<16;j++){
   const x=cell.x-1+(j%4+fieldRand())*.5,z=cell.z-1+(Math.floor(j/4)+fieldRand())*.5;
   const c=col(reed?0x718648:fieldRand()<.35?0xbca65a:s.map==='pass'?0x738443:0x949348).multiplyScalar(.62+fieldRand()*.52);
   const section=patch(x,z);section.field=true;
   section.p.push(x,ground(x,z)-.055,z,fieldRand()*PI*2,1.5+fieldRand()*.47,(reed?1.66:1.24)+fieldRand()*.42,c.r,c.g,c.b)
  }
 }
 // Eight blades per clump, one shared vertex buffer. Each patch stores only
 // its transforms and tints, so switching maps doesn't retain millions of vertices.
 const verts=[],shades=[],jitter=rng(2003);
 for(let j=0;j<8;j++){
  const a=j*2.4,slope=(jitter()-.34)*.34,l=Math.cos(a)*.21,b=Math.sin(a)*.21,w=.009+jitter()*.016;
  verts.push(l-w,0,b-.012,l+w,0,b+.012,l+slope,jitter()*.54+.71,b+slope*.53);
  for(let k of [.55,.61,1.69])shades.push(k,k,k)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3));g.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),out=[],d=new T.Object3D(),tint=new T.Color();
 mat.onBeforeCompile=sh=>{
  sh.uniforms.grassTime=windTime;
  sh.vertexShader='uniform float grassTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',[
   '#include <begin_vertex>',
   'vec2 fieldPos=instanceMatrix[3].xz;',
   'transformed.x += position.y*position.y*(.044*sin(dot(fieldPos,vec2(.67,.35))+grassTime*2.5)+.021*cos(fieldPos.y+grassTime*3.3));'
  ].join('\n'))
 };
 for(const {x,z,p,field} of Object.values(chunks)){
  const m=new T.InstancedMesh(g,mat,p.length/9);
  for(let j=0;j<p.length;j+=9){
   d.position.set(p[j],p[j+1],p[j+2]);d.rotation.y=p[j+3];
   d.scale.set(p[j+4],p[j+5],p[j+4]);d.updateMatrix();
   m.setMatrixAt(j/9,d.matrix);m.setColorAt(j/9,tint.fromArray(p,j+6))
  }
  m.receiveShadow=true;parent.add(m);out.push({x,z,m,field})
 }
 return (x,z,h,light=false,scope=false)=>{near(x,z,h,light);flowers(x,z,h,light);for(let q of out)q.m.visible=h<65&&Math.hypot(q.x-x,q.z-z)<(q.field?(scope?360:light?85:126):light?40:63)}
}
// Clusters share a single draw and are rebuilt only when changing ground cells.
function vergeFlowers(parent,s){
 const sites=s.props.filter(o=>['tree','wall','bags','freight'].includes(o.kind));
 const vertices=[],colors=[];
 function tri(a,b,c,r,g,blue){
  vertices.push(...a,...b,...c);
  for(let i=0;i<3;i++)colors.push(r,g,blue)
 }
 const random=rng(173);
 for(let i=0;i<5;i++){
  const x=random()*.42-.21,z=random()*.42-.21,h=.24+.22*random(),dx=random()*.12-.06;
  const center=[x+dx,h,z];
  tri([x-.006,0,z],[x+.006,0,z],center,.086,.19,.023);
  tri([x,0,z-.005],[x,0,z+.005],center,.14,.23,.032);
  for(let j=0;j<7;j++){
   const a=j*2*PI/7;
   const edge=t=>[x+dx+.039*Math.cos(t),h+.014+.014*Math.sin(t+i),z+.039*Math.sin(t)];
   tri(center,edge(a),edge(a+.87),1,.94,.71);
   tri(center,[x+dx+.012*Math.cos(a),h+.008,z+.012*Math.sin(a)],
    [x+dx+.012*Math.cos(a+.91),h+.008,z+.012*Math.sin(a+.91)],.93,.48,.018)
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),420);
 m.frustumCulled=false;m.receiveShadow=true;parent.add(m);
 const d=new T.Object3D(),tint=new T.Color();
 let last;
 return (x,z,h,light)=>{
  m.visible=!light&&h<8;
  if(!m.visible)return;
  const a=Math.round(x/5),b=Math.round(z/5),key=a+2048*b;
  if(last===key)return;
  last=key;m.count=0;
  for(const o of sites){
   if(Math.hypot(a*5-o.x,b*5-o.z)>25)continue;
   const rand=rng(1+Math.abs(Math.floor(735*o.x+197*o.z)));
   for(let j=0;j<17&&m.count<420;j++){
    const t=rand()*PI*2;
    const X=o.x+Math.cos(t)*(o.w*.5+.4+rand()),Z=o.z+Math.sin(t)*(o.d*.5+.4+rand());
    if(Math.abs(X-o.x)<o.w*.5&&Math.abs(Z-o.z)<o.d*.5)continue;
    d.position.set(X,s.ground(X,Z)-.01,Z);
    d.scale.setScalar(.69+rand()*.7);d.rotation.y=t;d.updateMatrix();
    m.setMatrixAt(m.count,d.matrix);
    m.setColorAt(m.count++,tint.setHex(j%4?0xfff5db:0xd13419))
   }
  }
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
}
