import * as T from 'three';
import {rng,ground,clamp} from './sim.js';
import {windTime,canvas,group,V,PI,col,bar,bake} from './mesh.js';
function leaves(thin=false){
 let r=rng(187);
 return canvas(256,256,c=>{
  for(let i=0;i<175;i++){
   let a=r()*6.283,l=Math.sqrt(r()),x=128+Math.cos(a)*l*106,y=128+Math.sin(a)*l*102;
   let v=thin?115:clamp(185-(y-140)*.41+r()*28,95,232);
   for(let j=0;j<27;j++){
    let s=v+r()*42-28;
    c.fillStyle='rgb('+s+','+s+','+s+')';
    c.beginPath();c.ellipse(x+(r()-.5)*38,y+(r()-.5)*40,2+r()*5,1.3+r()*3,r()*6.28,0,PI*2);c.fill()
   }
  }
 })
}
export function landscape(parent,s){
 const r=rng(405),leavesMap=leaves(),fol=new T.MeshLambertMaterial({map:leavesMap,alphaTest:.49,side:T.DoubleSide,vertexColors:true});
 let branches=group(parent),pos=[],uv=[],colors=[],pollen=[],gpos=[],gc=[];
 function card(x,y,z,w,h,a,tilt,tint){
  let base=V(x,y,z),d=V(Math.cos(a),0,Math.sin(a)).multiplyScalar(w/2),up=V(-Math.sin(a)*Math.sin(tilt),Math.cos(tilt),Math.cos(a)*Math.sin(tilt)).multiplyScalar(h/2);
  let c=col(tint).multiplyScalar(.78+r()*.37);
  for(let [l,k] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pos.push(...base.clone().addScaledVector(d,l).addScaledVector(up,k).toArray());uv.push(l/2+.5,k/2+.5);colors.push(c.r,c.g,c.b)
  }
 }
 const green=[0x5f682c,0x7c8234,0x686e27,0x92883f,0x989246,0x596431];
 for(let o of s.props){
  if(o.kind!=='tree'&&o.kind!=='hedge')continue;
  let {x,z,height:h,poplar:n}=o,y=ground(x,z),tint=green[Math.floor(r()*green.length)];
  if(o.kind==='hedge'){
   for(let i=0;i<o.w*o.d*.94;i++){
    let a=x+(r()-.5)*o.w,b=z+(r()-.5)*o.d;
    card(a,1+y,b,2.4,2+r(),r()*PI,r()*.36,tint);card(a,1.53+y,b,2.55,2.4,r()*PI,PI*.43,tint);
   }
   continue
  }
  bar(branches,V(x,y-.1,z),V(x+.12,y+h*.82,z-.14),h*.034,0x51422c,'wood',7,.28);
  for(let j=0;j<(n?9:12);j++){
   let a=j*2.399,ratio=j/12,l=(.19+r()*.16)*h*(1-ratio*.72)*(n?.4:1),q=h*(n?.19:.41)+ratio*h*.53;
   let bx=x+Math.cos(a)*l,bz=z+Math.sin(a)*l;
   bar(branches,V(x,q*.68+y,z),V(bx,q+y,bz),h*.012,0x493a27,'wood',5,.16);
   let w=h*(n?.235:.454)*(.68+r()*.57),ht=h*(n?.56:.38);
   for(let i=0;i<3;i++)card(bx,q+h*.1+y,bz,w,ht,a+i*PI/3,i===2?1.12:r()*.31,tint)
  }
  for(let i=0;i<4;i++)card(x,y+h*.91,z,h*(n?.18:.37),h*.32,i*PI*.25,r()-.5,tint)
 }
 for(let j=0;j<395;j++){
  let a=j*2.39,x=Math.cos(a)*(68+r()*31),z=Math.sin(a)*(88+r()*21),h=4+r()*13;
  for(let i=0;i<2;i++)card(x,h*.41,z,h*.78,h*1.25,a+i*1.57,0,0x536042)
 }
 for(let i=0;i<675;i++){
  let x=r()*110-55,z=r()*140-70;
  if(Math.abs(x)<6||Math.abs(z)<5||r()<.53&&Math.abs(z)>34&&Math.abs(x)<21)continue;
  let w=.29+r()*1.5;for(let j=0;j<2;j++)card(x,ground(x,z)+w*.21,z,w*1.23,w*.69,r()*PI,.35,green[i%6]);
 }
 bake(branches);
 function mesh(v,colors,uv,m,shadow){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  let o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=shadow;parent.add(o)
 }
 mesh(pos,colors,uv,fol,true);
 for(let j=0;j<26200;j++){
  let x=r()*113-56.5,z=r()*146-73;
  if(Math.abs(z)<3.15||Math.abs(x)<4.1||Math.abs(z)>36&&Math.abs(x)<18&&r()<.89)continue;
  let wheat=Math.abs(x)>32&&Math.abs(z)>33&&x*z>0;
  let y=ground(x,z)-.052,h=wheat?.46+r()*.38:.12+r()*.38,w=.032+r()*.073;
  let c=col(wheat?0xc1a352:green[j%6]).multiplyScalar(.42+r()*.7);
  for(let k=-1;k<=1;k++){
   let l=x+k*.083;
   gpos.push(l-w,y,z-.026,l+w*.5,y,z+.045,l+.155*k+.06,y+h*(1-.13*Math.abs(k)),z+.006);
   gc.push(c.r*.48,c.g*.48,c.b*.37,c.r*.54,c.g*.54,c.b*.44,c.r*1.45,c.g*1.31,c.b*1.47)
  }
 }
 mesh(gpos,gc,null,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false)
}
export function sky(scene,cloudbank){
 let mesh=new T.Mesh(new T.SphereGeometry(227,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{cloudbank:{value:cloudbank},drift:windTime,cloud:{value:0},sun:{value:V(-.51,.49,-.7).normalize()}},
  vertexShader:'varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:[
  'varying vec3 v;uniform vec3 sun;uniform float cloud,drift;uniform sampler2D cloudbank;',
  'float h(vec2 p){return fract(42.12*fract(dot(p,vec2(.318,.115)))*fract(dot(p,vec2(.123,.563))));}',
  'float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}',
  'void main(){vec3 d=normalize(v);float a=max(0.,dot(d,sun));float y=max(d.y,0.);',
  'vec3 sky=mix(vec3(.86,.778,.627),vec3(.115,.252,.40),pow(y,.42));',
  'vec2 p=d.xz/(y+.105)*2.46+vec2(drift*.009,drift*.002); float f=0.;float s=.52;for(int i=0;i<6;i++){f+=n(p)*s;p=mat2(1.72,-1.11,1.11,1.72)*p;s*=.49;}',
  'sky=mix(sky,mix(vec3(.96,.885,.75),vec3(.36,.4,.412),smoothstep(.44,.85,f)),smoothstep(.33,.57,f)*smoothstep(.0,.23,y)*.82);',
  // The photographed sun is at (0.26, 0.43) in bottom-origin UVs.
  // Wrap once, blending the outer 10% of the image across the join.
  'float lon=atan(d.z,d.x)-atan(sun.z,sun.x);',
  'float u=fract(.16/.9+lon/6.2831853+.105*sin(lon))*.9;',
  'float t=clamp(.43+(y-sun.y)*.86,.005,.995);',
  // Use continuous gradients across both the atan cut and the wrap.
  'vec2 tangent=vec2(-d.z,d.x)*(.9/6.2831853+.0945*cos(lon))/max(dot(d.xz,d.xz),.001);',
  'vec2 dx=vec2(dot(tangent,dFdx(d.xz)),dFdx(t)),dy=vec2(dot(tangent,dFdy(d.xz)),dFdy(t));',
  'vec3 bank=textureGrad(cloudbank,vec2(u+.1,t),dx,dy).rgb;',
  'if(u>.8)bank=mix(bank,textureGrad(cloudbank,vec2(u-.8,t),dx,dy).rgb,smoothstep(.8,.9,u));',
  'sky=mix(sky,bank*1.34,smoothstep(.015,.16,y)*(1.-smoothstep(.54,.84,y))*.87);',
  'sky+=vec3(1.,.73,.39)*pow(a,18.)*.49;',
  'sky+=vec3(1.,.78,.46)*(pow(a,10.)*.38+pow(a,240.)*.99+pow(a,2100.)*7.);',
  'float layer=smoothstep(.28,.74,f);',
  'vec3 storm=mix(vec3(.61,.592,.53),vec3(.178,.247,.346),smoothstep(0.,.53,y))*(1.57-1.24*layer);',
  'storm+=vec3(.28,.269,.23)*pow(a,9.)*(1.-layer*.69);',
  'sky=mix(sky,storm+sky*.107,cloud);',
  'sky=mix(mix(vec3(.69,.67,.57),vec3(.58,.575,.54),cloud),sky,smoothstep(.0,.145,y));',
  'gl_FragColor=vec4(sky,1.);',
  '#include <tonemapping_fragment>',
  '#include <colorspace_fragment>',
  '}'].join('\n')
 }));
 mesh.renderOrder=-5;scene.add(mesh);return mesh
}
