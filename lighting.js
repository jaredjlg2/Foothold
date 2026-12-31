import * as T from 'three';
import {Water} from 'three/addons/objects/Water.js';

// Capture the same HDR sun and cloud bank the player sees. Prefilter once
// per weather change so rough stone and polished metal sample different skies.
export function skyProbe(renderer,sky){
 const scene=new T.Scene(),dome=sky.clone();
 dome.position.set(0,0,0);
 scene.add(dome);
 const generator=new T.PMREMGenerator(renderer);
 try{return generator.fromScene(scene,0,.1,300,{size:128})}
 finally{generator.dispose()}
}

// A single flat reach can use a mirrored camera. Sloping streams retain
// their own channel shader. Allocate the extra target only on first use.
export function flatWater(parent,base,canal,normals){
 let mirror;
 parent.userData.updateWater=(camera,sun,enabled,time)=>{
  const p=camera.position;
  const distance=canal?Math.abs(p.z):Math.abs(p.x-base.position.x);
  const show=enabled&&p.y>base.position.y+.08&&p.y<18&&distance<(canal?32:25);
  base.visible=!show;
  if(show&&!mirror){
   const {width,height}=base.geometry.parameters;
   mirror=new Water(new T.PlaneGeometry(width,height),{
    waterNormals:normals,textureWidth:384,textureHeight:256,
    waterColor:canal?0x355054:0x304c49,sunColor:0xffdda9,
    sunDirection:sun,distortionScale:.48,fog:true
   });
   mirror.rotation.x=-Math.PI/2;
   mirror.position.copy(base.position);
   mirror.material.uniforms.size.value=12;
   mirror.receiveShadow=true;
   parent.add(mirror)
  }
  if(mirror){
   mirror.visible=show;
   mirror.material.uniforms.time.value=time*.52
  }
 }
}

// Angular displacement in camera space. Ignore cuts and long frame gaps.
export function turnBlur(out,previous,current,dt){
 out.set(0,0);
 if(!dt||dt<0||dt>.085||previous.angleTo(current)>.32)return out;
 out.set(2*(previous.w*current.y-previous.y*current.w-previous.z*current.x+previous.x*current.z),
         -2*(previous.w*current.x-previous.x*current.w-previous.y*current.z+previous.z*current.y));
 const speed=out.length()/dt;
 return out.setLength(Math.min(4,Math.max(0,speed-1.2)*1.1))
}
