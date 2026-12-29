import * as T from 'three';
import {ground} from './front.js';
import {V,PI,col} from './mesh.js';

// Reuse two batches for dirt, wood splinters, metal impacts and short-lived hot fragments.
export class Fragments{
 constructor(scene){
  const capacity=480;
  this.debris=new T.InstancedMesh(new T.IcosahedronGeometry(.72,0),new T.MeshLambertMaterial(),capacity);
  this.embers=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffc374,toneMapped:false,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),capacity);
  for(let batch of [this.debris,this.embers]){batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch)}
  this.bits=[];this.dummy=new T.Object3D();this.up=V(0,1,0)
 }
 burst(origin,big=false,steel=false,wood=false){
  for(let j=0;j<(big?83:steel?15:8);j++){
   let angle=2*PI*Math.random(),hot=steel||j%4===0&&big;
   let speed=(.38+.62*Math.random())*(big?13:steel?9:3.6);
   let vy=speed*(.19+Math.random()*(big?1.33:1.05));
   let v=V(speed*Math.sin(angle),vy,speed*Math.cos(angle));
   let p=origin.clone().addScaledVector(v,big?.086:.01);
   let size=(big?.093:.032)*(.32+Math.random());
   this.bits.push({p,v,hot,size,wood,color:col(wood?0x987656:Math.random()>.49?0x44352b:0x66584b).multiplyScalar(.59+Math.random()*.96),t:0,life:hot?.09+Math.random()*(big?.56:.18):big?1.78:.63})
  }
  if(this.bits.length>480)this.bits.splice(0,this.bits.length-480)
 }
 update(dt,surface=ground){
  let d=this.dummy;this.debris.count=this.embers.count=0;
  for(let i=this.bits.length-1;i>=0;i--){
   let a=this.bits[i],{v,p,size,hot}=a;
   let h=a.t===0?Math.min(.024,dt):dt;
   a.t+=h;p.addScaledVector(v,h);v.y-=h*10.8;v.multiplyScalar(Math.exp(-h*(hot?1.85:.7)));
   if(a.t>a.life||p.y<surface(p.x,p.z)){this.bits.splice(i,1);continue}
   d.position.copy(p);
   if(hot){
    d.scale.set(.016,v.length()*.033*(1-a.t/a.life),.016);
    d.quaternion.setFromUnitVectors(this.up,v.clone().normalize())
   }else{
    d.scale.set(size*(a.wood?3:1.3),size*.61,size);d.rotation.set(7*a.t,a.t*13+i,a.t*8)
   }
   d.updateMatrix();let b=hot?this.embers:this.debris;
   if(!hot)b.setColorAt(b.count,a.color);
   b.setMatrixAt(b.count++,d.matrix)
  }
  for(let b of [this.debris,this.embers])if(b.count){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}
 }
}
