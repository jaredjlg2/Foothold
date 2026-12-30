import * as T from 'three';
import {group,box,cyl,bake,PI} from './mesh.js';

// Distance along the lower run, rear sprocket, upper run, then front idler.
export function treadPose(distance,span,r,pose){
 const half=Math.PI*r,loop=2*(span+half);
 let t=((distance%loop)+loop)%loop;
 const angle=t<span?0:t<span+half?(t-span)/r:t<2*span+half?PI:PI+(t-2*span-half)/r;
 pose.rotation.set(-angle,0,0);
 pose.position.z=t<span?t-span/2:t<span+half?span/2+r*Math.sin(angle):
  t<2*span+half?span*1.5+half-t:-span/2+r*Math.sin(angle);
 pose.position.y=.045+r*(1-Math.cos(angle));
 return pose
}
const link=new T.BoxGeometry(.5,.085,.134);
const steel=new T.MeshStandardMaterial({color:0x49463c,roughness:.74,metalness:.46});
const scarModels=[];
export function runningGear(body,axis){
 const span=axis?4.43:4.85,r=.5,loop=2*(span+PI*r),count=Math.round(loop/.18);
 const pads=new T.InstancedMesh(link,steel,count*2),pose=new T.Object3D();
 pads.frustumCulled=false;pads.receiveShadow=true;body.add(pads);
 const center=axis?1.35:-.17;
 let scars=scarModels[axis];
 if(!scars){
  scars=group();
  for(const k of [-1,1]){
   for(let i=0;i<4;i++){
    const z=center-1.6+i*.94;
    cyl(scars,k*1.48,1.28+.12*Math.sin(i*3.7),z,.15,.084,0x29251f,'steel',9,1,0,PI/2);
    cyl(scars,k*1.525,1.28+.12*Math.sin(i*3.7),z,.078,.024,0x15130f,'steel',9,1,0,PI/2)
   }
   box(scars,k*.73,1.62,center+2.05,.65,.12,.87,0x282623,'steel',.13)
  }
  scarModels[axis]=bake(scars);
 }
 scars=scars.clone();body.add(scars);
 let prevX,prevZ,prevHeading,travel=0,turn=0,bounce=0,dirty=true,lastTurn=0;
 function update(o,near,dt,ground){
  const a=o.hull,dx=o.x-prevX,dz=o.z-prevZ;
  if(prevX!==undefined&&Math.hypot(dx,dz)<3){
   travel+=dx*Math.sin(a)-dz*Math.cos(a);
   turn+=Math.atan2(Math.sin(a-prevHeading),Math.cos(a-prevHeading))*1.23
  }
  prevX=o.x;prevZ=o.z;prevHeading=a;
  scars.visible=o.hp<o.max*.55;
  pads.visible=near;
  if(!near){body.rotation.x=body.rotation.z=0;dirty=true;return}
  const sx=Math.sin(a),cz=Math.cos(a);
  const slope=(ground(o.x+sx*2,o.z-cz*2)-ground(o.x-sx*2,o.z+cz*2))*.25;
  bounce+=(Math.min(1,Math.hypot(dx||0,dz||0)/Math.max(.001,dt)*.26)-bounce)*(1-Math.exp(-dt*10));
  body.rotation.order='YXZ';
  body.rotation.x=T.MathUtils.clamp(slope,-.09,.09)+.013*bounce*Math.sin(travel*4)-.03*Math.max(0,1-(o.fireAge??1)/.32);
  body.rotation.z=.009*bounce*Math.sin(travel*2.8);
  if(!dirty&&bounce<.01&&Math.abs(turn-lastTurn)<.001)return;
  for(let side=0;side<2;side++){
   const k=side*2-1;
   for(let i=0;i<count;i++){
    treadPose(i*loop/count+travel-k*turn,span,r,pose);
    pose.position.x=k*1.24;pose.position.z+=center;
    pose.updateMatrix();pads.setMatrixAt(side*count+i,pose.matrix)
   }
  }
  lastTurn=turn;dirty=false;pads.instanceMatrix.needsUpdate=true
 }
 return {update,dispose:()=>pads.dispose()}
}
