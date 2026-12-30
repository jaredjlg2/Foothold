// Close-up surface detail shared by both fronts. Procedural, tileable, built once.
import * as T from 'three';
import {noise} from './mesh.js';
import {rng} from './sim.js';
let packed;
export function detailMap(){
 if(packed)return packed;
 const size=512,r=rng(348),out=new Uint8ClampedArray(size*size*4);
 const [a,b,c,d]=[5,16,47,128].map(n=>noise(n,r)),turn=2*Math.PI;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i/size,y=j/size,t=(i+size*j)*4;
  const big=a(x,y),med=b(x,y),fine=c(x,y),pore=d(x,y),speck=r()-.5;
  // Walnut growth rings, rubbed steel, alternating twill and patchy dirt.
  const g=y+.041*big+.006*med+.006*Math.sin(turn*(x*2+y));
  out[t]=128+Math.sin(turn*47*g)*33+Math.sin(turn*107*g)*18+77*d(x,g)+55*speck+65*big;
  out[t+1]=111+110*speck+70*pore+58*med+46*fine;
  out[t+2]=120+Math.cos((i+j)*Math.PI*.5)*38+Math.sin((i-j)*Math.PI/4)*23+49*speck+37*fine;
  out[t+3]=127+118*big+90*med+64*fine+46*pore+32*speck
 }
 for(let i=0;i<2100;i++){
  let x=r()*size,y=r()*size,a=r()<.66?r()*.17:r()*6.28;
  const l=3+r()**4*58;
  for(let n=0;n<l;n++){
   let t=4*((Math.floor(y)&511)*size+(Math.floor(x)&511));
   out[t+1]=Math.max(out[t+1],158+Math.sin(n*Math.PI/l)*97);
   if(i<540)out[t]=Math.min(245,out[t]+58);
   x+=Math.cos(a);y+=Math.sin(a)
  }
 }
 const m=packed=new T.DataTexture(new Uint8Array(out.buffer),size,size);
 m.wrapS=m.wrapT=T.RepeatWrapping;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;
 m.generateMipmaps=true;m.anisotropy=4;m.needsUpdate=true;return m
}
export const ambient={value:1};
function coat(mat,key,albedo,normal='',shine=''){
 mat.customProgramCacheKey=()=>key;
 mat.onBeforeCompile=sh=>{
  sh.uniforms.detailTex={value:detailMap()};sh.uniforms.lightFactor=ambient;
  const declaration='varying vec3 finishPoint;\n';
  sh.vertexShader=declaration+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfinishPoint=position;');
  sh.fragmentShader=declaration+'uniform sampler2D detailTex; uniform float lightFactor;\n'+sh.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\n'+albedo)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal)
   .replace('#include <opaque_fragment>',shine+'\n#include <opaque_fragment>')
 }
 return mat
}
// Local occlusion from the palm, thumb and far knuckles. The grip is fixed
// to the handguard, so this doesn't require shadow draws in the arms scene.
function gripShadow(z){
 return `
  vec3 grasp=finishPoint-vec3(0.,.006,${z});
  float thumb=length((grasp-vec3(-.022,.013,-.026))/vec3(.034,.029,.049));
  float hand=length((grasp-vec3(.009,-.018,0.))/vec3(.049,.04,.077));
  diffuseColor.rgb*=.51+.49*smoothstep(.18,1.22,min(thumb,hand));
 `
}
export function gunFinish(mesh,type,close=false){
 const mat=mesh.material=mesh.material.clone();
 mat.color.setScalar(1);
 if(mat.normalScale)mat.normalScale.setScalar(.93);
 mat.roughness=.93;mat.metalness=.8;
 const walnut=type==='rifle'||type==='assault';
 coat(mat,'armament'+type+close,[
  'vec3 q=finishPoint, base=diffuseColor.rgb;',
  'vec4 grit=texture2D(detailTex,vec2(-q.z*5.1+q.y*1.5,(q.x+q.y)*6.4));',
  'vec4 streak=texture2D(detailTex,vec2(q.z*1.76,(q.y-q.x*.67)*4.86));',
  walnut?'float timber=smoothstep(1.19,1.62,(base.r+.006)/(base.g+.006))*(1.-smoothstep(.31,.59,base.g));':'float timber=0.;',
  'float scratch=smoothstep(.79,.98,grit.g);',
  'vec3 grain=vec3(.139,.051,.018)*(.46+streak.r*.82+grit.r*.26)*(1.0+.26*(streak.a-.5));',
  'vec3 stock=mix(base*vec3(1.07,1.67,1.47),grain,.44)*( .66+.74*streak.r+.075*(grit.g-.5));',
  'vec3 steel=base*vec3(.84,.935,1.04)*(.80+.31*grit.a)+vec3(.013,.017,.021);',
  'diffuseColor.rgb=mix(steel,stock,timber)+scratch*.63*mix(vec3(.115),vec3(.07,.043,.025),timber);',
  close&&type==='rifle'?gripShadow(-.499):''
 ].join('\n'),[
  'roughnessFactor=clamp(mix(roughnessFactor*.74+.065,.435,timber)+.21*(grit.a-.5)-scratch*.13,.205,.79);',
  'metalnessFactor=mix(max(.41,metalnessFactor),.026,timber);',
  'normal=normalize(normal+vec3(grit.g-.46,streak.r-.5,grit.b-.5)*mix(.044,.085,timber));'
 ].join('\n'),[
  // Analytic sky and ground reflection keeps polished surfaces readable in shade.
  'vec3 mir=reflect(-normalize(vViewPosition),normal);',
  'float edge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);',
  'float horizon=smoothstep(-.25,.32,mir.y);',
  'float highlight=pow(max(dot(mir,normalize(vec3(-.32,.78,-.45))),0.),18.);',
  'float strip=exp(-abs(mir.y+.15*mir.x-.54)*23.);',
  'float patina=smoothstep(.35,.92,grit.a+.24*streak.g);',
  'outgoingLight+=lightFactor*vec3(.34,.39,.45)*strip*(.45+.55*patina)*(.52-.41*timber);',
  'vec3 skyColor=mix(vec3(.048,.034,.02),vec3(.28,.35,.43),horizon)+highlight*vec3(.4,.37,.30);',
  'outgoingLight+=skyColor*(.04+.10*edge+(.12+.29*edge)*(1.-timber))*(1.24-roughnessFactor)*lightFactor;'
 ].join('\n'))
}
export function kitFinish(m,leather=false){
 let mat=m.material=m.material.clone();
 mat.roughness=leather?.59:.89;
 coat(mat,leather?'glove':'fatigues',[
  'vec3 q=finishPoint;',
  'vec4 weave=texture2D(detailTex,vec2(q.z+q.y*.37,q.x-q.y*.81)*4.8);',
  'vec4 dirt=texture2D(detailTex,vec2(q.z-q.x*.41,q.x+q.y)*2.17);',
  'diffuseColor.rgb*=.47+.57*weave.b+.37*dirt.a+.19*weave.a;',
  'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.077,.055,.033),smoothstep(.66,.94,dirt.a)*.6);'
 ].join('\n'),
 'normal=normalize(normal+vec3(weave.b-.46,weave.g-.48,weave.r-.5)*.235);roughnessFactor=clamp(roughnessFactor+.22*(dirt.a-.52),.34,.97);',
 'outgoingLight+=vec3(.042,.04,.037)*lightFactor*pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);')
}
// Model-space, millimetre-scale detail follows the face through every morph pose.
// Keep fine lines out of distant silhouettes and soften the edge of the helmet shadow.
const features=`
if(q.y>1.55 && q.x<.09 && q.x>-.09 && q.z<-.023){
 float x=abs(q.x)*1000., y=q.y*1000.;
 float front=smoothstep(.046,.106,-q.z);
 float close=1.-smoothstep(2.,9.,length(vViewPosition));
 vec3 skin=diffuseColor.rgb*(.85+.31*dust.a);
 float beard=(1.-smoothstep(1600.,1631.+x*.34,y))*(1.-smoothstep(15.,29.,x)*(1.-smoothstep(1584.,1613.,y))*.2);
 skin=mix(skin,vec3(.052,.043,.034),beard*(.31+.5*dust.b));
 skin*=1.-.54*smoothstep(.65,.93,dust.a);
 skin*=1.-.49*smoothstep(1669.,1718.,y);
 vec2 eye=vec2(x-32.1,y-1684.7);
 eye.y-=eye.x*.07;
 float socket=length(eye/vec2(23.,14.));
 skin*=1.-.51*(1.-smoothstep(.45,1.23,socket));
 if(close>.001){
  vec3 face=skin;
  float brow=abs(eye.y-12.4+.0065*eye.x*eye.x-.11*eye.x-2.7*(dust.b-.48));
  face*=1.-(.55+.22*dust.g)*(1.-smoothstep(1.1,4.25,brow))*(1.-smoothstep(14.,24.,abs(eye.x-1.)));
  float lid=length(vec2(eye.x/13.4,(eye.y+.6)/3.79));
  face*=1.-.57*(1.-smoothstep(.74,1.49,lid));
  vec3 white=vec3(.165,.147,.119)*(.92-.36*smoothstep(-.5,3.,eye.y));
  vec2 iris=vec2(q.x*1000.-sign(q.x)*31.65,y-1685.1);
  float r=length(iris);
  vec3 hue=mix(vec3(.006,.004,.002),vec3(.039,.028,.015),smoothstep(1.82,2.63,r));
  hue*=1.-.72*smoothstep(3.71,5.24,r);
  white=mix(hue,white,smoothstep(4.8,5.85,r));
  white+=.55*(1.-smoothstep(.27,1.08,length(iris-vec2(1.65,1.08))));
  face=mix(face,white,1.-smoothstep(.65,1.09,lid));
  float line=y-(1616.-.0026*x*x-.52*cos(x*.35));
  face=mix(face,face*vec3(1.08,.69,.63),.82*(1.-smoothstep(2.,8.,abs(line)))*(1.-smoothstep(13.,24.,x)));
  face*=1.-.58*(1.-smoothstep(.31,1.78,abs(line)))*(1.-smoothstep(15.,27.,x));
  face*=1.-.62*(1.-smoothstep(.23,1.05,length(vec2((x-9.4)/4.5,(y-1640.-.28*(x-9.))/2.1))));
  skin=mix(skin,face,close*front);
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,skin,smoothstep(1550.,1570.,y));
}
`;
export function uniformFinish(mesh,side){
 const m=mesh.material=mesh.material.clone(),name=m.name;
 const cloth=name==='Cloth',face=name==='Skin',helm=name==='Helmet';
 const shade=cloth?(side?'vec3(.676,.825,.874)':'vec3(.96,.93,.64)'):helm?(side?'vec3(.48,.6,.68)':'vec3(.72,.74,.49)'):'vec3(1.)';
 const pigment=cloth||helm?[
  'float lum=dot(diffuseColor.rgb,vec3(.23,.68,.09));',
  'vec3 dyed=('+shade+')*(lum*1.72+'+(cloth?'.048':'.066')+');',
  'diffuseColor.rgb=mix(diffuseColor.rgb,dyed,'+(helm?'.94':'.78')+');'
 ].join('\n'):face?[
  'diffuseColor.rgb*=vec3(.94,.84,.74)*mix(.63,1.,smoothstep(1.24,1.53,q.y));',
  'if(q.y<1.51)diffuseColor.rgb=mix(vec3(.084,.041,.022),diffuseColor.rgb,.14)*(.69+.57*dust.g);',
  features
 ].join('\n'):'diffuseColor.rgb*=1.21;';
 if(helm){m.metalness=.26;m.roughness=.63}
 coat(m,'uniform'+side+name,[
  'vec3 q=finishPoint;',
  'vec4 dust=texture2D(detailTex,(q.xy+q.zy*vec2(.74,.21))*2.87);',
  pigment,
  cloth?'float weave=sin(q.y*680.)*sin((q.x+q.z)*610.);diffuseColor.rgb*=1.+.088*weave*(1.-smoothstep(.001,.004,fwidth(q.y)));':'',
  helm?'vec2 net=fract(vec2(atan(q.x,q.z)*3.82,q.y*28.));diffuseColor.rgb*=.72+.28*smoothstep(.04,.14,min(net.x,net.y));':'',
  helm?'if(q.y>1.704&&q.y<1.729)diffuseColor.rgb*=.43;':'',
  helm?'if(q.z>.058&&abs(q.x)<.034&&q.y>1.686&&q.y<1.719)diffuseColor.rgb='+(side?'vec3(.34,.055,.029);':'vec3(.49,.45,.31);'):'',
  cloth&&side?'if(abs(q.x)>.213&&q.y>1.322&&q.y<1.416&&q.z>-.16)diffuseColor.rgb=vec3(.28,.028,.015);':'',
  'diffuseColor.rgb*=.68+.44*dust.a+.24*dust.b;',
  'float mud=(1.-smoothstep(.065,.74,q.y))*(.22+dust.a*.65);',
  'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.050,.032),mud);'
 ].join('\n'),'normal=normalize(normal+vec3(dust.rg-.5,0.)*.108);')
}
export function marksmanFinish(mesh,wood,close=false){
 const mat=mesh.material=mesh.material.clone();
 mat.roughness=wood?.57:.34;mat.metalness=wood?.035:.65;
 coat(mat,'marksman'+wood+close,[
  'vec3 p=finishPoint;',
  'vec4 cut=texture2D(detailTex,vec2(p.z*1.73+p.y,(p.x*.78+p.y)*6.3));',
  'vec4 dust=texture2D(detailTex,p.zy*5.46);',
  wood?'diffuseColor.rgb*=.32+cut.r*1.25+.18*dust.a;':'diffuseColor.rgb*=.62+.69*dust.a; diffuseColor.rgb+=.065*smoothstep(.76,.9,cut.g);',
  close&&wood?gripShadow(-.554):''
 ].join('\n'),'normal=normalize(normal+vec3(dust.rg-.5,cut.b-.51)*.065);',[
  'vec3 r=reflect(-normalize(vViewPosition),normal);',
  'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);',
  'outgoingLight+=mix(vec3(.024,.017,.012),vec3(.106,.129,.16),smoothstep(-.24,.31,r.y))*lightFactor*'+(wood?'(.11+.23*rim);':'(.26+.69*rim);')
 ].join('\n'))
}
