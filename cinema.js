import {turnBlur} from './lighting.js';
import {aerial} from './commander-aerial.js';
import {RIVER} from './front.js';
import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

export function cinema({renderer,camera,scene,sun,preset}){
 const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:Math.min(preset==='high'?0:4,renderer.capabilities.maxSamples)});
 hdr.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const size=new T.Vector2(),source=new T.Vector3();
 const rays=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const previous=camera.quaternion.clone();
 const uniforms={
  motion:{value:new T.Vector2()},
  inverseProjection:{value:camera.projectionMatrixInverse},cameraWorld:{value:camera.matrixWorld},
  clock:{value:0},riverX:{value:0},
  src:{value:hdr.texture},depthMap:{value:hdr.depthTexture},haze:{value:rays.texture},
  clip:{value:new T.Vector2(camera.near,camera.far)},pixel:{value:new T.Vector2()},sunUV:{value:new T.Vector2()},power:{value:1}
 };
 function pass(code){
  return new FullScreenQuad(new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   varying vec2 v;
   uniform sampler2D src,depthMap,haze;
   uniform vec2 pixel,sunUV,clip;
   float distanceAt(vec2 uv){return clip.x*clip.y/(clip.y-texture2D(depthMap,uv).x*(clip.y-clip.x));}
   uniform float power;
   float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
   `+code}));
 }
 const command=pass(aerial);
 const scatter=pass(`
  void main(){
   vec2 delta=sunUV-v;
   float d=length(delta*vec2(pixel.y/pixel.x,1.));
   float occlusion=0.;
   float jitter=hash(gl_FragCoord.xy);
   for(int i=0;i<36;i++){
    float f=(float(i)+jitter)/36.;
    vec2 coord=v+delta*f*.985;
    float z=texture2D(depthMap,coord).x;
    occlusion+=smoothstep(.99953,.99982,z)*(.32+f);
   }
   vec3 glow=vec3(0.);
   for(int i=0;i<12;i++){
    float a=float(i)*2.4;
    vec2 offset=vec2(cos(a),sin(a))*pixel*float(i)*2.8;
    glow+=max(texture2D(src,v+offset).rgb-vec3(.82),0.);
   }
   gl_FragColor=vec4(glow/12.,power*occlusion/36.*exp(-d*3.6));
  }`);
 const finish=pass(`
  uniform vec2 motion;
  void main(){
   vec3 col=texture2D(src,v).rgb;
   vec2 uv=v-.5;
   vec2 streak=motion*pixel*smoothstep(.12,.54,length(uv));
   if(dot(motion,motion)>.01){
    col=col*.4+.2*(texture2D(src,v+streak*.5).rgb+texture2D(src,v-streak*.5).rgb)
        +.1*(texture2D(src,v+streak).rgb+texture2D(src,v-streak).rgb);
   }
   // Local depth differences darken joints and contacts without outlining the sky.
   float depth=distanceAt(v);
   float occ=0.;
   if(depth<66.){
    float radius=clamp(.37/depth, .002,.018);
    float seed=hash(gl_FragCoord.xy)*6.28;
    for(int i=0;i<10;i++){
     float a=float(i)*2.4+seed;
     vec2 delta=vec2(cos(a)*pixel.x/pixel.y,sin(a))*radius*(.15+.085*float(i));
     float sampleZ=distanceAt(v+delta);
     float dz=(depth-sampleZ)/min(.68,.17*depth);
     occ+=smoothstep(.045,.29,dz)*(1.-smoothstep(.42,1.,dz));
    }
    col*=1.-min(.32,occ*.057);
   }
   vec4 mist=texture2D(haze,v)*.4;
   for(int i=0;i<6;i++){
    float a=float(i)*1.0472;
    mist+=.1*texture2D(haze,v+vec2(cos(a),sin(a))*pixel*6.);
   }
   float air=1.-exp(-depth*.072);
   col+=mist.rgb*.24+vec3(1.,.77,.48)*mist.a*(.08+.56*air);
   col*=1.05-.52*dot(uv,uv);
   col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.89);
   float shade=exp(-3.4*dot(col,vec3(.2126,.7152,.0722)));
   col*=mix(vec3(1.035,1.,.955),vec3(.92,1.,1.09),shade);
   col+=vec3(.002,.005,.009)*shade;
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=vec3((hash(gl_FragCoord.xy)-.5)*.019);
  }`);
 return {
  resize(){
   renderer.getDrawingBufferSize(size);
   hdr.setSize(size.x,size.y);rays.setSize(Math.ceil(size.x/3),Math.ceil(size.y/3));
   uniforms.pixel.value.set(1/size.x,1/size.y);
  },
  dispose(){
   hdr.dispose();rays.dispose();
   for(const pass of [scatter,finish,command]){pass.material.dispose();pass.dispose()}
  },
  render(visible,commander,time,map,dt){
   turnBlur(uniforms.motion.value,previous,camera.quaternion,dt);
   previous.copy(camera.quaternion);
   uniforms.clip.value.set(camera.near,camera.far);
   renderer.setRenderTarget(hdr);renderer.clear();renderer.render(scene,camera);
   if(commander){
    uniforms.clock.value=time;
    uniforms.riverX.value=map==='saire'?RIVER:10000;
    renderer.setRenderTarget(null);renderer.clear();command.render(renderer);
    return
   }
   source.subVectors(sun.position,sun.target.position).add(camera.position).project(camera);
   uniforms.sunUV.value.set(.5+source.x*.5,.5+source.y*.5);
   uniforms.power.value=visible&&source.z<1?1-T.MathUtils.smoothstep(Math.max(Math.abs(source.x),Math.abs(source.y)),.8,1.17):0;
   renderer.setRenderTarget(rays);scatter.render(renderer);
   renderer.setRenderTarget(null);renderer.clear();finish.render(renderer);
  }
 };
}
