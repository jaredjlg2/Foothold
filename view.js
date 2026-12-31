import {fieldGun} from './field-gun.js';
import {striker,cockpit} from './airframe.js';
import {lorry} from './lorry.js';
import {roomAt} from './interiors.js';
import {presets} from './quality.js';
import {runningGear} from './tracks.js';
import {skyProbe} from './lighting.js';
import {cinema} from './cinema.js';
import * as T from 'three';
import {PI,V,group,canvas,flag,windTime,bake,makeMats,dispose,col,rock,box,cyl} from './mesh.js';
import {Fragments} from './particles.js';
import {Arms} from './arms.js';
import {OPTIC} from './marksman.js';
import {aimAngles,damp,scopeFov} from './combat.js';
import {maps,armor,soldier,weapon} from './library.js';
import {structures,building} from './world.js';
import {terrain,forest,undergrowth} from './land.js';
import {detailLevels} from './figures.js';
import {ambient} from './finish.js';
import {houseAt,bay,emplaced} from './ridge.js';
import {ridgeArt,mountedGun} from './ridge-art.js';
import {sky} from './art.js';
import {RenderBudget} from './controls.js';
import {homePoint} from './six.js';
import {reloadPhase,REACH,siteSpec,mgAngle,grenadePoint,eye,clamp,spec,canPlace,rng} from './sim.js';
export class View {
 constructor(el,s){
  this.el=el;
  let renderer=this.renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false,powerPreference:'high-performance'});
  this.quality=presets.medium;this.budget=new RenderBudget();renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;renderer.autoClear=false;
  const w=this.scene=new T.Scene();w.background=new T.Color(0xd8c5aa);w.fog=new T.FogExp2(0xc2bfb3,.0132);
  this.camera=new T.PerspectiveCamera(54,1,.073,900);
  this.armScene=new T.Scene();this.armCam=new T.PerspectiveCamera(60,1,.017,7);
  let key=this.sun=new T.DirectionalLight(0xffd49b,4.13);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.024;key.shadow.bias=-.000115;
  Object.assign(key.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:210});key.shadow.camera.updateProjectionMatrix();
  w.add(new T.HemisphereLight(0xc7dfff,0xd8b990,2.16),key,key.target);
  let gunLight=this.keyLight=new T.DirectionalLight(0xffefd3,3.4);gunLight.position.set(-2,4,2);
  let rim=this.edgeLight=new T.DirectionalLight(0xd4e6ff,2.7);rim.position.set(3,4,-2);
  this.armScene.add(this.gunSky=new T.HemisphereLight(0xdbeafa,0xc9b498,1.77),gunLight,rim);
  makeMats();
  this.sky=sky(w,maps.cloudbank);this.maps=new Map();this.loadMap(s);
  this.objects=new Map();this.assets=new Map();this.guns={};
  for(let k of ['tank','rifle','rocket','assault','sniper','mg']){let p=weapon(k);p.visible=false;this.armScene.add(p);this.guns[k]=p}
  this.fieldGun=fieldGun(0,true);this.fieldGun.p.visible=false;this.armScene.add(this.fieldGun.p);
  this.cockpit=cockpit();this.cockpit.visible=false;this.armScene.add(this.cockpit);
  this.mounted=mountedGun(this.armScene);
  this.bits=new Fragments(w);
  this.arms=new Arms(this.armScene,this.guns);
  this.cursor=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.44,depthWrite:false}));w.add(this.cursor);

  this.smokeTex=canvas(128,128,c=>{
   let r=rng(3);
   for(let i=0;i<130;i++){
    let a=PI*2*r(),l=38*r(),x=64+l*Math.cos(a),y=64+l*Math.sin(a),g=c.createRadialGradient(x,y,0,x,y,r()*15+9);
    g.addColorStop(0,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)
   }
  });
  this.shadowMat=new T.MeshBasicMaterial({map:canvas(96,96,c=>{let g=c.createRadialGradient(48,48,1,48,48,47);g.addColorStop(0,'#180f09f2');g.addColorStop(1,'#1a110a00');c.fillStyle=g;c.fillRect(0,0,96,96)}),transparent:true,depthWrite:false,opacity:.88});
  this.shadowGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  this.clouds=[];this.dust=[];this.beams=[];this.markers=[];
  this.fireLight=new T.PointLight(0xff6819,0,7);w.add(this.fireLight);
  this.fxLight=new T.PointLight(0xff982d,0,13);w.add(this.fxLight);
  this.debris=[];this.scars=[];
  const rubble=this.rubble=group(),r=rng(22);
  for(let i=0;i<48;i++)rock(rubble,(r()-.5)*6.1,r()*.32,(r()-.5)*4.5,.47+r()*1.64,.57+r()*.59,.84,0x504d43,'stone',r(),r(),r());
  for(let i=0;i<11;i++)box(rubble,r()*3-1.5,r()*.64,(r()-.5)*3.9,.26,.33,4,0x2e2521,'wood',r()*.35-.19,r()*PI);
  bake(rubble);
  const wreck=this.wreck=group();
  box(wreck,0,.54,0,2.63,.93,4.85,0x392f25,'steel');
  box(wreck,0,1.06,.48,2.87,.51,3.52,0x2e302c,'steel');
  cyl(wreck,-.15,1.51,.03,1.19,.58,0x393831,'steel',10,.85,.15);
  cyl(wreck,-.31,1.14,-1.78,.121,3.3,0x413c38,'steel',9,.92,1.29);
  for(let k of [-1,1])for(let j=0;j<7;j++)cyl(wreck,k*1.36,.44,-1.96+j*.66,.406,.48,0x232420,'body',9,1,0,PI/2);
  bake(wreck);
  this.craterMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(128,128,c=>{
   let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#1b1813ed');g.addColorStop(.49,'#36271bda');g.addColorStop(.71,'#58432bb2');g.addColorStop(1,'#251d1500');c.fillStyle=g;c.fillRect(0,0,128,128);
   for(let i=0;i<340;i++){c.fillStyle=r()<.33?'#15120c95':'#372c2075';let a=r()*6.28,l=r()*57;c.fillRect(64+Math.sin(a)*l,64+Math.cos(a)*l,1+r()*4,1+r()*5)}
  })});
  this.ray=new T.Raycaster();
  this.resize();this.reset()
 }
 loadMap(s){
  if(this.land===s.map)return;
  this.world?.removeFromParent();
  this.land=s.map;this.ground=s.ground;
  let cached=this.maps.get(s.map);
  if(!cached){
   const world=group(this.scene),parts=new Map();
   terrain(world,s);structures(s,world,parts);
   const special=s.ridge?ridgeArt(s,world,parts):null;
   const trees=forest(world,s,this.renderer),grass=undergrowth(world,s);
   const flags=s.points.map(pt=>Array.from({length:s.sides.length+1},(_,i)=>{
    let p=bake(flag(world,i===s.sides.length?6:i,7.32));
    p.position.set(pt.x+(s.ridge&&pt.code==='B'?1.5:0),7.32+s.ground(pt.x,pt.z),pt.z);return p
   }));
   const brush=world.getObjectByName('brambles');
   cached={world,special,forest:trees,grass,flags,brush};this.maps.set(s.map,cached)
  }
  Object.assign(this,cached);this.scene.add(this.world);
  this.sky.material.uniforms.cloud.value=s.ridge?.84:['pass','delta','estuary'].includes(s.map)?.6:s.map==='canal'?.39:0;
  this.sun.intensity=s.ridge?3.29:s.map==='saire'?4.9:3.84;
  this.sun.color.set(s.map==='saire'?0xffd197:['pass','delta','estuary'].includes(s.map)?0xdceafe:s.map==='canal'?0xffca87:s.ridge?0xffe1bd:0xffdea6)
 }
 reset(){
  this.shadowSubject=null;this.shadowAge=1;
  for(let f of this.objects.values()){f.gear?.dispose();f.p.removeFromParent();f.shadow.removeFromParent()}
  this.objects.clear();
  for(let o of this.debris)o.mesh.removeFromParent();for(let m of this.scars)m.removeFromParent();this.debris.length=this.scars.length=0;
  for(let o of this.dust){o.mesh.removeFromParent();o.mesh.material.dispose()}
  this.dust.length=0;this.bits.bits.length=0;
  for(let o of this.beams){o.mesh.removeFromParent();o.mesh.geometry.dispose();o.mesh.material.dispose()}
  this.beams.length=0;this.fxLight.intensity=0;this.nextSmoke=0;
  for(let i=0;i<26;i++){
   for(let k of [-1,1])this.puff(this.land==='ridge'?31*k:-19,this.land==='ridge'?13:1,(this.land==='ridge'?45:133)*k,0x383833,3.6,8,i*.275)
  }
 }
 setGraphics(name){
  if(this.preset===name)return;
  this.preset=name;
  const q=this.quality=presets[name];
  this.fast=name==='low';this.budget=new RenderBudget();
  this.cinema?.dispose();
  this.cinema=q.effects&&this.renderer.extensions.has('EXT_color_buffer_float')?cinema(this):null;
  const shadow=this.sun.shadow,size=Math.min(q.shadow,this.renderer.capabilities.maxTextureSize);
  if(shadow.mapSize.x!==size){
   shadow.mapSize.set(size,size);shadow.map?.dispose();shadow.map=null;
   this.renderer.shadowMap.needsUpdate=true
  }
  this.resolution()
 }
 adapt(elapsed){
  // Measure real frame time even on cinematic presets. Counting 30 FPS as
  // 52 kept the heaviest effects at full resolution during online battles.
  if(this.budget.sample(elapsed))this.resolution()
 }
 resolution(){
  const w=this.width,h=this.height,q=this.quality;
  const ratio=Math.min(devicePixelRatio,1.35,Math.sqrt(q.pixels/(w*h)));
  const scale=q.scale*this.budget.scale;
  this.renderer.setDrawingBufferSize(w,h,ratio*scale);
  this.cinema?.resize()
 }
 resize(){
  let w=this.width=innerWidth,h=this.height=innerHeight;
  this.resolution();
  for(let cam of [this.camera,this.armCam]){cam.aspect=w/h;cam.updateProjectionMatrix()}
 }
 project(x,y,z){
  let a=V(x,y,z).project(this.camera);
  return {x:(a.x+1)*this.width*.5,y:(1-a.y)*this.height*.5,ok:a.z<1&&a.z>0&&Math.abs(a.x)<1.12&&Math.abs(a.y)<1.14}
 }
 pickDefense(x,y,rooms){
  const ground=this.pick(x,y);
  if(!ground)return null;
  const ray=this.ray.ray,hit=V();
  let best=ray.origin.distanceTo(ground),point=ground;
  for(const r of rooms){
   if(r.tower||r.owner?.side)continue;
   const box=new T.Box3(V(r.x-r.w/2,r.base,r.z-r.d/2),V(r.x+r.w/2,r.roof,r.z+r.d/2));
   if(ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<best){
    best=hit.distanceTo(ray.origin);point={x:r.x,z:r.z}
   }
  }
  return point
 }
 pick(x,y){
  this.ray.setFromCamera(new T.Vector2(2*x/this.width-1,1-2*y/this.height),this.camera);
  // Take the first visible slope. Projecting onto successive flat planes
  // oscillates between opposite sides of a steep ridge.
  const ray=this.ray.ray,p=V(),dy=-ray.direction.y;
  if(dy<=0)return null;
  let lo=Math.max(0,(ray.origin.y-55)/dy);
  const end=(ray.origin.y+16)/dy;
  const below=t=>{ray.at(t,p);return p.y<=this.ground(p.x,p.z)};
  for(let hi=lo+1;hi<=end;hi++){
   if(below(hi)){
    for(let n=0;n<10;n++){
     const mid=(hi+lo)/2;
     if(below(mid))hi=mid;else lo=mid
    }
    return ray.at(hi,p)
   }
   lo=hi
  }
  return null
 }
 add(u){
  const uniform=u.side?1:0;
  let key=u.kind+(u.kind==='hq'?u.side:uniform),src=this.assets.get(key);
  if(!src&&u.kind==='hunter'){src=fieldGun(uniform);this.assets.set(key,src)}
  if(!src&&u.kind==='plane'){src=striker(uniform);this.assets.set(key,src)}
  if(!src&&u.kind==='transport'){
   const p=group();lorry(p,{x:0,z:0,w:2.55,h:2.54,d:5.6,transport:true,side:u.side});
   src={p:bake(p)};this.assets.set(key,src)
  }
  if(!src){src=u.building?{p:building(u.kind==='bunker'?{...u,w:spec.bunker.w,d:spec.bunker.d}:u)}:u.kind==='tank'?armor(uniform):soldier(uniform,u.kind);this.assets.set(key,src)}
  let p=src.p.clone(),a={p};p.rotation.y=!u.building&&u.kind!=='tank'?-u.angle:0;
  if(u.kind==='cannon'){
   a.head=p.getObjectByName('traverse');a.tube=p.getObjectByName('barrel');a.head.rotation.y=-u.angle;a.kick=0
  }
  if(u.kind==='bunker')p.rotation.y=-mgAngle(u.facing??u.side*2);
  if(u.kind==='tank'){[a.body,a.turret,a.gun]=p.children}
  else if(u.kind==='hunter'){
   a.crew=[];p.traverse(m=>{if(m.morphTargetInfluences)a.crew.push(m.morphTargetInfluences)});
   a.gun=p.getObjectByName('breech');a.wheels=[-1,1].map(k=>p.getObjectByName('wheel'+k))
  }else if(!u.building&&u.kind!=='transport'&&u.kind!=='plane'){a.figure=p.children[0];a.weapon=p.children[1];a.rig=[];a.figure.traverse(o=>{if(o.morphTargetInfluences)a.rig.push(o)})}
  if(!u.building&&u.kind!=='plane')a.detail=detailLevels(p,u.kind==='tank'||u.kind==='transport');
  if(u.kind==='tank')a.gear=runningGear(a.body,uniform);
  this.scene.add(p);
  let shadow=a.shadow=new T.Mesh(this.shadowGeo,this.shadowMat);shadow.scale.set(u.w?u.w*1.6:u.r*3,1,u.d?u.d*1.6:u.r*4);this.scene.add(shadow);
  this.objects.set(u,a);return a
 }
 puff(x,y,z,tint,r=2,life=2,elapsed=0,glow=false){
  if(this.dust.length>224&&!glow||this.dust.length>268)return;
  const mat=new T.SpriteMaterial({map:this.smokeTex,color:tint,transparent:true,opacity:.54,depthWrite:false,rotation:Math.random()*PI*2,blending:glow?T.AdditiveBlending:T.NormalBlending});
  let mesh=new T.Sprite(mat);mesh.position.set(x+elapsed*.69,y+elapsed*1.64,z+elapsed*.18);this.scene.add(mesh);
  this.dust.push({mesh,r,life,t:elapsed,dx:(Math.random()-.2)*1.27,dz:Math.random()-.55,glow})
 }
 beam(a,b,color,time=.075){
  let mesh=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  this.scene.add(mesh);this.beams.push({mesh,t:time})
 }
 effect(e){
  let {x,z}=e;
  if(e.type==='dead'){
   let obj=this.objects.get(e.u),m=e.u.kind==='plane'?null:e.heavy?(e.u.building?this.rubble:this.wreck).clone():obj?.p.clone();
   if(m){
    m.visible=true;m.position.set(x,this.ground(x,z)+(e.u.deck||0),z);m.rotation.y=e.u.hull||e.u.angle||0;
    if(e.u.building)m.scale.set(e.u.w/7,1,e.u.d/5.6);
    if(!e.heavy){
     m.rotation.order='YXZ';m.rotation.y=-e.u.angle;
     // Project the impact into the soldier's own axes and fold to the ground.
     const a=(e.fall??e.u.angle+PI)-e.u.angle;
     m.userData.collapse={x:-Math.cos(a),z:-Math.sin(a),low:e.u.posture==='prone',
      yaw:-e.u.angle,startY:e.u.lift||0,speed:1.72+(e.u.id%5)*.095}
    }
    this.scene.add(m);this.debris.push({mesh:m,heavy:e.heavy,t:0,y:m.position.y});
    if(this.debris.length>26)this.debris.shift().mesh.removeFromParent()
   }
  }
  if(e.type==='shot'||e.type==='impact'){
   let u=e.from,a=u.angle||0,d=u.kind==='hunter'?3.94:u.kind==='cannon'?4.32:u.kind==='tank'?4.1:.93;
   let start=V(u.x+Math.sin(a)*d,this.ground(u.x,u.z)+(u.deck||0)+eye(u)-.09,u.z-Math.cos(a)*d),end=V(e.to.x,e.to.y,e.to.z);
   if(u.kind==='cannon'){
    const model=this.objects.get(u)||this.objects.get([...this.objects.keys()].find(b=>b.id===u.id));
    if(model)model.kick=.38;
    start.y+=Math.tan(u.pitch||0)*d;
    this.puff(...start.toArray(),0x706b60,1.75,.65)
   }
   if(e.own)start=this.camera.localToWorld(V(.06,-.065,-.93));
   if(!e.flight&&(e.heavy||e.type!=='impact'&&Math.random()<(e.own?.23:.39))){
    const length=start.distanceTo(end);
    if(length>3)this.beam(start.clone().lerp(end,Math.max(.28,1-11/length)),end,e.heavy?0xff9826:0xffd68a,e.heavy?.075:.043)
   }
   if(e.type!=='impact'&&!e.heavy&&(e.own||Math.random()<.6)){
    let cloud=start.clone().lerp(end,Math.min(.3,.55/Math.max(.001,start.distanceTo(end))));
    this.puff(...cloud.toArray(),0xc1bbb1,e.own?.18:.32,.31)
   }
   let terrain=!e.flight&&e.to.y-this.ground(e.to.x,e.to.z)<.28;
   if((e.to.target||terrain)&&!e.heavy){
    let material=e.to.target?.kind,steel=['tank','cannon','rail','truck','freight'].includes(material);
    if(!['assault','rifle','rocket','sniper'].includes(material))this.bits.burst(end,false,steel,['tree','cabin','shed','logs','cargo'].includes(material));
    if(steel)this.puff(...end.toArray(),0xffbe55,.56,.079,0,true)
   }
   if(!e.own&&e.type!=='impact')this.puff(...start.toArray(),0xffc567,e.heavy?2.6:1,.116,0,true);
   const kind=e.to.target?.kind;
   if(kind||terrain){
    const cloth=['rifle','assault','rocket','sniper'].includes(kind);
    const dust=cloth?0x857b68:kind==='wall'?0xbdbbb2:kind==='tree'||kind==='logs'?0xa18051:0xab9273;
    this.puff(...end.toArray(),dust,cloth?.29:.68,cloth?.24:.53)
   }
  }else if(e.type==='blast'||e.type==='dead'&&e.heavy){
   let y=e.y??(this.ground(x,z)+(e.u?.kind==='plane'?e.u.deck+1:.93));
   let scar=new T.Mesh(this.shadowGeo,this.craterMat);scar.position.set(x,this.ground(x,z)+.075,z);
   scar.scale.set(5.6,1,5.6);scar.rotation.y=Math.random()*6.28;this.scene.add(scar);this.scars.push(scar);
   if(this.scars.length>45)this.scars.shift().removeFromParent();
   this.fxLight.position.set(x,y+1,z);this.fxLight.intensity=154;
   this.bits.burst(V(x,y,z),true);
   for(let k=0;k<13;k++){
    let a=k*PI*2/13;
    if(this.dust.length>=224)break;
    this.puff(x,y-.57,z,0x937e65,3.6,1.42);
    let q=this.dust.at(-1);q.dx=Math.cos(a)*5.1;q.dz=Math.sin(a)*5.1;q.rise=.47+Math.random()*.56
   }
   for(let i=0;i<9;i++){
    let dx=(Math.random()-.5)*3,dz=(Math.random()-.5)*3;
    this.puff(x+dx,y+Math.random()*2,z+dz,i%2?0x53483e:0x302e29,3+Math.random()*4,2+Math.random()*3);
    if(i<5)this.puff(x+dx*.53,y+Math.random()*.76,z+dz*.53,i%2?0xff7326:0xffab54,2.9,.16+Math.random()*.105,0,true);
    this.puff(x+dx,y+Math.random()*2,z+dz,0x4b413c,2.4,1.6)
   }
  }
 }
 effects(dt,s,time){
  this.nextSmoke-=dt;this.bits.update(dt,this.ground);
  for(let j=this.debris.length-1;j>=0;j--){
   let a=this.debris[j],m=a.mesh;a.t+=dt;
   if(!a.heavy){
    const fall=m.userData.collapse,q=Math.min(1,a.t*fall.speed);
    const angle=fall.low?0:1.51*q*q-.08*Math.sin(q*PI*2);
    // Rotate around a single horizontal axis to keep diagonal falls grounded.
    if(!fall.low&&a.t<.66){
     m.quaternion.setFromAxisAngle(V(0,1,0),fall.yaw).multiply(new T.Quaternion().setFromAxisAngle(V(fall.x,0,fall.z),angle))
    }
    m.position.y=a.y+fall.startY*(1-q)+(fall.low?0:.19*q*q)-Math.max(0,a.t-5)*.42
   }else{
    m.position.y=a.y-Math.max(0,a.t-18)*.46;
    if(this.nextSmoke<=0&&a.t<11)this.puff(m.position.x,1.28,m.position.z,0x302c29,4,6)
   }
   if(a.t>(a.heavy?23:7)){m.removeFromParent();this.debris.splice(j,1)}
  }
  const fires=this.world.userData.truckFires||[];
  // Share one warm light between distant fires, without changing shader variants.
  let closest=62;
  this.fireLight.intensity=0;
  for(const fire of fires){
   fire.animate(this.camera,time);
   const {o}=fire,z=o.z+o.d*.24,d=Math.hypot(this.camera.position.x-o.x,this.camera.position.z-z);
   if(d>=closest)continue;
   closest=d;
   this.fireLight.position.set(o.x+.23*Math.sin(time*8),this.ground(o.x,o.z)+3.23,z);
   this.fireLight.intensity=(34+6*Math.sin(time*17)+4*Math.sin(time*29))*Math.min(1,(62-d)*.1)
  }
  if(this.nextSmoke<0){
   for(const {o} of fires){
    const z=o.z+o.d*.24;
    this.puff(o.x,this.ground(o.x,o.z)+2.53,z,0x353330,3.2,8);
    this.puff(o.x,this.ground(o.x,o.z)+2.03,z,0xff6112,1.54,.49,0,true)
   }
   for(let k of [-1,1]){
    if(s.ridge){
     this.puff(31*k,13.2,45*k,0x403d39,5.3,9);
     this.puff(-71,3,k*14,0x55483d,5.6,8);
     this.puff(31*k,13.1,45*k,0xff8431,1.6,.6,0,true);continue
    }
    if(s.large)continue;
    this.puff(28,2,k*-13,0x55504c,7.1,11);
    this.puff(-69,2,k<0?-17:56,0x53433a,6.4,9)
   }
   for(let b of s.bases)if(b.hp<b.max*.45&&b.progress===1)this.puff(b.x,3,b.z,0x27261f,5,6);
   this.nextSmoke=.315
  }
  this.fxLight.intensity*=Math.exp(-dt*13);
  for(let arr of [this.dust,this.beams])for(let i=arr.length-1;i>=0;i--){
   let a=arr[i],m=a.mesh;
   if(a.life){
    a.t+=dt;let f=a.t/a.life;
    m.position.x+=dt*a.dx;m.position.z+=dt*a.dz;m.position.y+=dt*(a.rise??1.64);m.scale.setScalar(a.r*(.56+f*1.77));
    m.material.opacity=(1-f)*(a.glow?.82:.58);m.material.rotation+=dt*.25;
    if(f<1)continue
   }else if((a.t-=dt)>0)continue;
   m.removeFromParent();m.material.dispose();if(!a.life)m.geometry.dispose();arr.splice(i,1)
  }
  for(let cloud of this.clouds)cloud.visible=false;
  s.smokes.forEach((g,i)=>{
   let p=this.clouds[i];
   if(!p){
    p=group(this.scene);this.clouds.push(p);
    for(let j=0;j<22;j++){
     let m=new T.Sprite(new T.SpriteMaterial({map:this.smokeTex,color:j%2?0xbebfb7:0x989b91,transparent:true,depthWrite:false,rotation:j*3.21}));
     m.position.set(Math.cos(j*2.4)*Math.sqrt(j),1.4+j%3*.61,Math.sin(j*2.4)*Math.sqrt(j));
     m.scale.setScalar(8+j%5);p.add(m)
    }
   }
   p.visible=true;p.position.set(g.x,this.ground(g.x,g.z),g.z);p.rotation.y=time*.099;
   for(let m of p.children)m.material.opacity=.84*Math.min(1,g.t*.58)
  });
  this.markers.forEach(m=>m.visible=false);
  s.shells.forEach((g,i)=>{
   let m=this.markers[i];if(!m){m=this.arms.grenade.frag.clone();this.scene.add(m);this.markers.push(m)}
   const flight=(1.48-g.left)/g.flight,p=grenadePoint(g,flight);
   m.visible=true;m.position.set(p.x,p.y,p.z);
   m.rotation.set(1.4+Math.min(1,flight)*PI*4,.7+Math.min(1,flight)*PI*2,.49);
  })
 }
 render(s,f,dt){
  let cam=this.camera,fp=!!s.controlled,u=s.controlled,t=f.clock,rts=f.map,title=f.screen==='title';
  if(title&&s.ridge){
   cam.position.set(-106+Math.sin(t*.14),4.65+Math.sin(t*.17)*.26,30);
   cam.lookAt(-111,2.6,2);cam.fov=54
  }else if(title&&['fort','delta','crown','estuary'].includes(s.map)){
   const fort=s.map==='fort',delta=s.map==='delta',port=s.map==='estuary';
   const p=s.major[0],x=fort?12:delta?11:p.x+21,z=fort?35:delta?61:p.z+31;
   cam.position.set(x+Math.sin(t*.15)*1.6,this.ground(x,z)+(delta?9:fort?14:17),z);
   cam.lookAt(fort?-10:delta?-8:p.x-12,fort?6:delta?1:3,fort?0:delta?21:p.z);cam.fov=54
  }else if(title&&s.map==='pass'){
   cam.position.set(123+Math.sin(t*.12)*3,24,133);cam.lookAt(198,18,86);cam.fov=60
  }else if(title&&s.map==='canal'){
   cam.position.set(78+Math.sin(t*.13)*2,16,8);cam.lookAt(43,3,44);cam.fov=58
  }else if(title&&s.large){
   const z=s.ffa?homePoint(0,s.radius).z:s.HQ-11;
   cam.position.set(7.6+Math.sin(t*.14),this.ground(7,z)+2.3,z+4);
   cam.lookAt(-2,this.ground(0,z-10)+1.6,z-10);cam.fov=49
  }else if(title){
   cam.position.set(7.24+Math.sin(t*.123)*.81,2.48+Math.sin(t*.14)*.14,147.34+Math.sin(t*.15)*.62);
   cam.lookAt(-3.45,1.53,137.17);cam.fov=48
  }else if(fp){
   let bob=f.bob,[yaw,pitch]=aimAngles(f,u);
   let f0=u.vault>0?u.vault/.4:0;
   cam.position.set(u.x+((u.jump?.x??u.x)-u.x)*f0,this.ground(u.x,u.z)+(u.deck||0)+eye(u)+bob+((u.jump?.y??this.ground(u.x,u.z))-this.ground(u.x,u.z)-(u.deck||0)-(u.lift||0))*f0+Math.sin(f0*PI)*(u.jump?.window ? .55 : 1.08),u.z+((u.jump?.z??u.z)-u.z)*f0);
   cam.position.x+=f.sideStep*Math.cos(yaw);cam.position.z+=f.sideStep*Math.sin(yaw);
   cam.rotation.set(pitch+f.shake*Math.sin(91*t)*.5,-yaw+f.shake*Math.sin(73*t)*.47,f.tilt+f.roll+f.shake*Math.cos(61*t)*.63,'YXZ');
   cam.fov=(u.kind==='tank'?66:74)-f.ads*(u.kind==='tank'?40:24)+f.sprint*5+f.shock*4-1.4*f.focus;
   if(u.kind==='hunter')cam.fov=70-41*f.ads;
   if(u.kind==='plane')cam.fov=85-f.ads*22;
   if(u.kind==='transport'){
    cam.position.x+=.66*Math.sin(yaw)-.4*Math.cos(yaw);
    cam.position.z-=.66*Math.cos(yaw)+.4*Math.sin(yaw);
    cam.fov=79
   }
   if(u.kind==='sniper'&&!emplaced(s,u)){
    const scope=clamp((f.ads-.43)/.51,0,1);
    cam.fov=74-12*f.ads-(62-scopeFov(f.zoom))*scope*scope*(3-2*scope)+5*f.sprint+4*f.shock
   }
  }else{
   let y=this.ground(rts.x,rts.z);
   cam.position.set(rts.x,rts.zoom+y,rts.z+rts.zoom*.568);cam.lookAt(rts.x,y,rts.z);cam.fov=52
  }
  const marksman=fp&&u.kind==='sniper'&&!emplaced(s,u),scoped=marksman&&f.ads>.43;
  cam.far=scoped?REACH+36:fp||title?176:s.ffa?2200:s.large?1500:900;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();this.sky.position.copy(cam.position);this.sky.scale.setScalar(.71);
  let a=fp?u:title?cam.position:rts;
  this.special?.(s,a,fp||title,t);
  for(const {r,high,roof} of this.world.userData.storeys||[]){
   high.visible=roof.visible=true;
   if(!fp&&!title)for(const m of s.men){
    if(m.side!==(s.post||0)||Math.abs(m.x-r.x)>=r.w/2||Math.abs(m.z-r.z)>=r.d/2)continue;
    roof.visible=false;
    if(!m.deck){high.visible=false;break}
   }
  }
  const extent=fp?24:title?52:clamp(Math.ceil(rts.zoom/12)*12,32,108);
  if(this.sun.shadow.camera.right!==extent){
   Object.assign(this.sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});
   this.sun.shadow.camera.updateProjectionMatrix()
  }
  if(fp){
   const inside=roomAt(s,a)||s.ridge&&(houseAt(a.x,a.z)||Math.abs(Math.abs(a.x)-16)<4&&Math.abs(Math.abs(a.z)-36)<3);
   const trench=s.ridge&&bay(a.x,a.z);
   const light=inside?.35:trench?.73:s.ridge?.91:1;
   ambient.value=damp(ambient.value,light,10,dt);
   this.keyLight.position.set(-53,49,-62).applyQuaternion(cam.quaternion.clone().invert());
   this.keyLight.intensity=ambient.value*3.85;
   this.keyLight.color.set(inside?0xffb05a:s.ridge?0xffddb2:0xffe9cc);
   this.gunSky.intensity=1.24+ambient.value*.72;
   this.edgeLight.position.set(2.6,2.9,-1.6);
   this.edgeLight.intensity=ambient.value*1.82
  }
  this.sky.visible=fp||title;this.scene.background.set(fp||title?0xd8c5aa:0x222a25);
  this.scene.fog.color.set(fp||title?(s.ridge?0xb8c2c7:s.map==='saire'?0xd8c9ae:0xc3ccd1):0x797d72);
  const haze=marksman?.0065:s.map==='pass'?.008:title&&s.large?.0085:s.map==='saire'?.0115:.0144;
  const clear=scoped?clamp((f.ads-.43)/.51,0,1):0;
  this.scene.fog.density=fp||title?haze+(.0019-haze)*clear:.0043*Math.min(1,52/rts.zoom);
  let alt=fp||title?2:rts.zoom;
  const lighter=this.fast||this.budget.level>=2;
  if(this.brush)this.brush.visible=!lighter&&alt<60;
  this.forest(a.x,a.z,alt,lighter,scoped?REACH+12:157);this.grass(a.x,a.z,alt,lighter,scoped);
  for(let [obj,v] of this.objects)if(obj.hp<=0||obj.aboard){v.gear?.dispose();this.scene.remove(v.p,v.shadow);this.objects.delete(obj)}
  for(let o of [...s.bases,...s.men]){
   if(o.hp<=0)continue;
   let v=this.objects.get(o)||this.add(o),p=v.p,h=this.ground(o.x,o.z)+(o.deck||0);
   p.position.set(o.x,h,o.z);p.visible=o!==u;v.shadow.position.set(o.x,h+.057,o.z);
   if(!o.building){
    let far=(o.x-a.x)**2+(o.z-a.z)**2;
    if((alt<9&&far>(scoped?REACH+12:165)**2)||(alt>145&&o.kind!=='tank')){p.visible=false;v.shadow.visible=alt>145;continue}
    const distance=Math.sqrt(far+(!fp&&!title?alt*alt:0));
    v.detail?.(distance,(fp?74/cam.fov:1)*this.quality.detail,lighter);
    v.shadow.visible=o!==u||!fp
   }
   if(o.kind==='cannon'){
    v.head.rotation.y=-o.angle;v.tube.rotation.x=o.pitch;
    v.kick=Math.max(0,v.kick-dt*1.6);v.tube.position.z=v.kick
   }
   if(o.building){p.scale.y=.12+.88*o.progress;continue}
   if(o.kind==='hunter'){
    p.rotation.y=-o.angle;v.gun.rotation.x=o.pitch;
    v.gun.position.z=.29*Math.max(0,1-o.fireAge/.34);
    for(const wheel of v.wheels)wheel.rotation.x=-o.walk/.57;
    const stride=o.moving?Math.sin(o.walk*4):0;
    for(const pose of v.crew){
     pose[0]=Math.max(0,stride);pose[1]=Math.max(0,-stride);
     pose[2]=o.moving?0:.46+.33*Math.sin(PI*reloadPhase(o))
    }
    continue
   }
   if(o.kind==='plane'){
    p.rotation.set(0,-o.hull,-.52*Math.sin(o.angle-o.hull),'YXZ');
    p.children[1].rotation.z=t*64;
    v.shadow.position.y=this.ground(o.x,o.z)+.065;v.shadow.scale.set(9,6,1);
    continue
   }
   if(o.kind==='transport'){
    p.visible=true;p.rotation.y=o===u?-u.angle:-o.hull;v.shadow.rotation.y=p.rotation.y;continue
   }
   if(o.kind==='tank'){
    const close=cam.position.distanceToSquared(p.position)<(lighter?22:49)**2;
    v.gear.update(o,close,dt,this.ground);
    if(o.hp<o.max*.48&&t>=(v.nextFume||0)){
     const z=o.side?3.2:2.1;
     this.puff(o.x-Math.sin(o.hull)*z,h+1.75,o.z+Math.cos(o.hull)*z,0x282625,1.25,2.3);
     v.nextFume=t+(lighter?.42:.19)
    }
    v.body.getObjectByName("skirts").visible=s.sides[o.side].skirts;v.body.rotation.y=-o.hull;v.turret.rotation.y=-o.angle;
    v.gun.rotation.set(o.pitch,-o.angle,0,'YXZ');v.shadow.rotation.y=-o.hull
   }else{
    let d=-o.angle-p.rotation.y;
    p.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*19));
    v.motion=damp(v.motion||0,+o.moving,12,dt);
    let butt=o.swing>0?Math.sin(PI*(1-o.swing/o.swingTime)):0;
    const fade=clamp((1.61-o.height)/.55,0,1),prone=clamp((1.06-o.height)/.57,0,1);
    const cycle=o.walk*2.78,move=v.motion*(1-fade),reload=Math.sin(PI*o.reload/(o.reloadTime||1));
    const kick=Math.max(0,1-o.fireAge/.13),flinch=o.hit/.16;
    const lateral=Math.abs(Math.sin(o.hull-o.angle)),walk=Math.sin(cycle)*move*(1-lateral);
    const lateralStep=Math.sin(cycle)*move*lateral;
    const crawl=.5+.5*Math.sin(o.walk*4.2)*v.motion;
    p.rotation.order='YXZ';
    p.rotation.x=(-.062*move-.18*butt+.085*flinch+.03*kick)*(1-prone);
    p.rotation.z=.028*Math.sin(cycle)*move+.038*flinch*(o.id%2?1:-1)+prone*(crawl-.5)*.08;
    p.position.y+=o.lift+Math.sin(t*2+o.id)*.004-.054*Math.abs(walk)+.075*Math.sin(PI*o.vault/.4);
    const weapon=v.weapon,pack=p.children[2];
    // Gold tabs follow the field harness through crouch and prone poses.
    if(o.pilot&&!v.tabs){
     const tabs=v.tabs=group(pack);
     for(const side of [-1,1]){
      box(tabs,side*.163,1.528,.015,.077,.021,.15,0xffcb49,'cloth');
      box(tabs,side*.153,1.456,-.137,.069,.112,.024,0xffcb49,'cloth',.52)
     }
    }
    if(v.tabs)v.tabs.visible=!!o.pilot;
    weapon.rotation.x=o.pitch+kick*.064-.4*reload-.16*move+.085*butt;
    weapon.rotation.z=(o.kind==='rifle'?-.48:.37)*reload+.037*Math.sin(cycle)*move;
    weapon.position.z=(o.kind==='rocket'?-.109:-.196)+kick*.056-butt*.26+.09*prone+.082*reload;
    weapon.position.y=(o.kind==='rocket'?1.517:1.427)-.55*fade-.48*prone-.078*reload;
    const step=Math.cos(cycle)*move;
    pack.rotation.x=-1.19*prone-.035*move+.019*Math.sin(cycle*2)*move;
    pack.rotation.z=.016*step;
    weapon.position.x=.095+.019*step;
    weapon.rotation.y=.037*step+.065*reload;
    const cp=Math.cos(pack.rotation.x),sp=Math.sin(pack.rotation.x);
    pack.position.set(.031*step,1.24-.55*fade-.22*prone-1.24*cp+.2*sp,.2+.23*prone-1.24*sp-.2*cp);
    for(let m of v.rig){
     const weights=m.morphTargetInfluences;
     weights[7]=Math.max(0,step)*(1-lateral);
     weights[8]=Math.max(0,-step)*(1-lateral);
     weights[0]=Math.max(0,walk);weights[1]=Math.max(0,-walk);
     weights[2]=fade-prone;weights[3]=prone*crawl;weights[4]=prone*(1-crawl);
     weights[5]=Math.max(0,lateralStep);weights[6]=Math.max(0,-lateralStep)
    }
   }
  }
  windTime.value=t;
  this.flags.forEach((list,i)=>list.forEach((m,k)=>{m.visible=k===(s.points[i].owner<0?list.length-1:s.points[i].owner);m.rotation.y=.21+.15*Math.sin(t*2+i)}));
  this.cursor.visible=false;
  if(!fp&&f.place&&spec[f.place]?.building&&f.hover){
   let o=siteSpec(f.place,f.facing),{x,z}=f.hover;this.cursor.visible=true;this.cursor.position.set(x,this.ground(x,z)+o.h/2,z);this.cursor.scale.set(o.w,o.h,o.d);
   this.cursor.material.color.set(canPlace(s,0,f.place,x,z,f.facing)?0xd3523e:0x8adca8)
  }
  this.effects(dt,s,t);
  let renderer=this.renderer;
  // Reuse the last shadow texture between updates. Always refresh on a
  // camera switch or map jump, and draw the actual camera on every frame.
  this.shadowAge+=dt;
  const subject=fp?u:title?'title':rts;
  const continuous=subject===this.shadowSubject;
  if(!continuous||this.shadowAge>=(lighter?.106:this.budget.level?.059:fp?.031:.045)||
    Math.abs(a.x-this.shadowX)>4||Math.abs(a.z-this.shadowZ)>4){
   const focusX=a.x+(fp?Math.sin(u.angle)*8:0),focusZ=a.z-(fp?Math.cos(u.angle)*8:0);
   this.sun.target.position.set(Math.round(focusX),Math.round(this.ground(a.x,a.z)),Math.round(focusZ));
   const direction=s.map==='saire'?V(-26,32,-68):V(-53,49,-62);
   this.sun.position.copy(this.sun.target.position).add(direction);
   this.sky.material.uniforms.sun.value.copy(direction).normalize();
   renderer.shadowMap.needsUpdate=true;
   this.shadowSubject=subject;this.shadowAge=0;this.shadowX=a.x;this.shadowZ=a.z
  }
  const skySun=this.sky.material.uniforms.sun.value;
  if(this.cinema&&this.probeMap!==s.map){
   this.probe?.dispose();
   this.probe=skyProbe(renderer,this.sky);this.probeMap=s.map;
  }
  this.scene.environment=this.cinema?this.probe.texture:null;
  this.scene.environmentIntensity=.32;
  this.world.userData.updateWater?.(cam,skySun,!!this.cinema&&this.preset==='ultra'&&!lighter&&fp&&!scoped,t);
  if(this.cinema)this.cinema.render(this.sky.visible,!fp&&!title,t,s.map,continuous&&fp&&!f.ads&&!lighter?dt:0);
  else{renderer.clear();renderer.render(this.scene,cam)}
  this.cockpit.visible=fp&&u.kind==='plane';
  const gunner=fp&&u.kind==='hunter';
  this.fieldGun.p.visible=gunner;
  if(gunner){
   this.fieldGun.p.position.set(.31,-1.76-.47*f.ads,-1.07);
   this.fieldGun.gun.position.z=.19*Math.max(0,1-u.fireAge/.34)
  }
  if(this.cockpit.visible||gunner){
   this.mounted(f,false);
   for(const part of this.armScene.children)if(part!==this.cockpit&&part!==this.fieldGun.p&&!part.isLight)part.visible=false;
   renderer.clearDepth();renderer.render(this.armScene,this.armCam)
  }else if(fp&&u.kind!=='transport'){
   const active=emplaced(s,u)&&!f.frag;
   this.arms.update(u,f,dt);
   this.mounted(f,active);
   if(active||u.kind==='sniper'&&f.ads>=OPTIC.through)for(let gun of Object.values(this.guns))gun.visible=false;
   renderer.clearDepth();renderer.render(this.armScene,this.armCam)
  }
 }
}
