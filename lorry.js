import * as T from 'three';
import {V,PI,group,bar,box,cyl,ell,rock} from './mesh.js';

const steel='steel',soot=0x201e1c,rubber=0x191917,ash=0x50473b,rust=0x824626,edge=0x8d8068;
export function lorry(p,o){
 const paint=[0x586048,0x70664c,0x605840][Math.abs(Math.round(o.x+o.z))%3];
 p.scale.set(o.w/2.55,o.h/2.54,o.d/5.6);
 const rod=(a,b,r,c)=>bar(p,V(...a),V(...b),r,c,steel);
 const plate=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>box(p,x,y,z,w,h,d,c,steel,rx,ry,rz);
 // Ladder chassis, differential housings and a twin rear axle.
 for(const z of [-1.93,1.02,2.05]){
  cyl(p,0,.56,z,.104,2.12,soot,steel,8,1,0,PI/2);
  ell(p,0,.57,z,.48,.39,.4,ash,steel)
 }
 for(const k of [-1,1]){
  plate(.52*k,.77,0,.14,.24,5.27,soot);
  for(const z of [-1.93,1.02,2.05]){
   const y=.57,r=z<0?.55:.506;
   cyl(p,k*.966,y,z,r,.405,rubber,'body',20,1,0,PI/2);
   for(let i=0;i<16;i++){
    const a=i*PI/8;
    box(p,k*.966,y+r*Math.cos(a),z+r*Math.sin(a),.42,.046,.119,i%3?0x25241f:0x302e29,'body',a,.09*k)
   }
   for(const [x,r,c] of [[1.177,.333,ash],[1.193,.282,soot],[1.207,.221,paint],[1.24,.104,rust]])
    cyl(p,k*x,y,z,r,.04,c,steel,14,1,0,PI/2);
   for(let i=0;i<6;i++)cyl(p,k*1.24,y+.164*Math.sin(i*PI/3),z+.164*Math.cos(i*PI/3),.025,.036,edge,steel,6,1,0,PI/2)
  }
  // Rolled front mudguards, step and cylindrical fuel tank.
  for(let j=-4;j<=4;j++){
   const a=j*.301;
   plate(k*.946,.61+.667*Math.cos(a),-1.93+.667*Math.sin(a),.60,.066,.224,j===-2?rust:paint,a)
  }
  plate(k*1.02,.737,-.655,.439,.082,1.29,ash);
  cyl(p,k*.835,.69,.284,.246,.546,0x494537,steel,12,1,PI/2);
  for(const z of [.095,.46])cyl(p,k*.835,.69,z,.256,.043,soot,steel,12,1,PI/2);
  plate(k*.972,1.174,1.57,.503,.058,2.13,ash);
  plate(k*.955,.766,2.598,.464,.776,.05,rubber,.12)
 }
 // Tapered bonnet with a ridged hood, cooling vents and recessed radiator.
 plate(0,1.226,-1.94,1.21,.68,1.315,paint);
 for(const k of [-1,1]){
  plate(k*.307,1.598,-1.945,.645,.089,1.344,paint,-.055,0,-k*.113);
  for(let i=0;i<9;i++)plate(k*.614,1.384,-1.53-.091*i,.026,.245,.041,soot,-.16);
  for(const [z,r,c] of [[-2.42,.166,paint],[-2.507,.137,soot],[-2.527,.09,k>0?0x938769:0x3b322a]])
   cyl(p,k*.83,1.259,z,r,z===-2.42?.185:.032,c,steel,12,1,PI/2);
  rod([k*.624,1.05,-2.45],[k*.88,1.194,-2.45],.042,ash);
  plate(k*.6,1.21,-2.616,.083,.797,.088,edge);
  plate(k*1.037,.735,-2.684,.408,.184,.135,ash,0,k*.24,k*.098)
 }
 plate(0,1.196,-2.613,1.19,.821,.058,soot);
 for(let i=-7;i<=7;i++)plate(i*.074,1.21,-2.659,.031,.754,.041,i%3?ash:edge,0,0,i===3?.073:0);
 plate(0,1.604,-2.627,1.25,.072,.11,paint);
 plate(0,.754,-2.702,1.77,.203,.146,0x554e40,0,0,.023);
 plate(0,1.546,-2.695,.222,.087,.031,edge);
 // Empty window frames, split windshield, rusted seats and steering wheel.
 plate(0,.978,-.665,1.96,.15,1.375,ash);
 plate(0,1.377,-1.276,1.94,.788,.142,paint);
 plate(0,1.704,-.015,1.95,1.44,.094,soot);
 plate(0,1.695,-1.115,1.86,.17,.298,ash);
 for(const k of [-1,1]){
  plate(k*.966,1.371,-.65,.097,.749,1.257,paint);
  plate(k*.968,2.065,-.105,.114,.727,.216,ash);
  plate(k*.97,2.069,-1.171,.083,.793,.093,paint,.232);
  plate(k*.977,2.039,-.812,.055,.706,.036,ash);
  // Faded door stencil and chipped paint along the lower seam.
  for(const a of [.785,2.356])box(p,k*1.022,1.36,-.724,.013,.264,.055,0xaba690,'body',a);
  for(let i=0;i<7;i++)plate(k*1.021,1.088+.05*Math.sin(i*21),-1.16+i*.154,.021,.025+i%3*.023,.06+i%4*.017,i%2?rust:ash);
  plate(k*1.025,1.572,-.301,.048,.04,.191,edge);
  plate(k*1.023,1.034,-.668,.041,.069,1.262,rust);
  rod([k*.99,1.82,-1.258],[k*1.217,2.067,-1.43],.02,ash);
  ell(p,k*1.209,2.073,-1.425,.15,.213,.053,ash,steel);
  box(p,k*.478,1.453,-.362,.661,.72,.189,0x30291f,'cloth',.156);
  plate(k*.51,1.793,-1.338,.487,.02,.022,soot,0,0,-.23)
 }
 plate(0,2.048,-1.192,.052,.793,.063,ash,.23);
 plate(0,2.424,-.625,2.129,.089,1.479,paint,.024,0,.018);
 ell(p,0,2.452,-.625,2.083,.19,1.436,paint,steel);
 rod([-.48,1.454,-1.184],[-.48,1.778,-.865],.043,soot);
 for(let i=0;i<12;i++){
  const point=a=>[-.48+.205*Math.cos(a),1.78+.134*Math.sin(a),-.865-.15*Math.sin(a)];
  rod(point(i*PI/6),point((i+1)*PI/6),.021,soot)
 }
 if(o.transport){
  const cloth=o.side?0x826958:0x64704e;
  plate(0,1.16,1.4,2.21,.19,2.67,paint);
  box(p,0,1.95,1.41,2.19,1.34,2.63,cloth,'cloth');
  for(const k of [-1,1]){
   box(p,k*.55,2.77,1.41,1.16,.13,2.72,cloth,'cloth',0,0,-k*.28);
   for(let i=0;i<3;i++)box(p,k*1.1,1.4+i*.19,1.41,.08,.16,2.66,paint,'wood');
   for(const z of [.18,1.44,2.65]){
    plate(k*1.12,1.98,z,.05,1.3,.072,soot);
    box(p,k*.55,2.84,z,1.15,.043,.071,soot,'body',0,0,-k*.28)
   }
   for(const z of [.08,2.74])box(p,k*.49,2.68,z,1,.38,.045,cloth,'cloth');
   plate(k*.84,1.04,2.75,.19,.12,.06,0xe75432);
   plate(k*.86,1.61,-2.54,.2,.17,.04,0xffecad)
  }
  plate(0,2.03,2.755,1.58,1.09,.05,soot);
  for(let i=0;i<3;i++)box(p,0,1.33+i*.17,2.79,2.18,.15,.09,paint,'wood');
  return
 }
 // Split slats, scorched cargo and twisted canvas hoops.
 plate(0,1.184,1.419,2.206,.158,2.656,soot);
 for(let i=-4;i<=4;i++)box(p,i*.233,1.286,1.431,.224,.067,2.593,i%3?0x3a2c22:ash,'wood');
 for(const k of [-1,1]){
  for(let j=0;j<4;j++){
   const z=.177+j*.834;
   plate(k*1.091,1.647,z,.072,.93,.081,j===2?rust:ash,0,0,j===2?k*.12:0);
   for(let i=0;i<3;i++)cyl(p,k*1.138,1.42+.228*i,z,.026,.023,edge,steel,6,1,0,PI/2)
  }
  for(let i=0;i<3;i++){
   const len=i===0?2.62:i===1?1.54:.79;
   box(p,k*1.044,1.421+.226*i,.12+len/2,.087,.197,len,i?0x513626:0x745039,'wood',-.033*i);
   if(i)box(p,k*1.045,1.38+.23*i,2.42,.09,.18,.61,0x3a2b23,'wood',i===2?.21:-.07);
   box(p,0,1.405+.214*i,k>0?2.703:.125,2.087,.18,.083,i===2?ash:0x533a29,'wood',0,0,i===2?.043:0)
  }
  for(const z of [.27,2.566]){
   const y=z<1?2.29:2.045;
   rod([k,1.73,z],[k*.968,y,z],.032,ash);
   rod([k*.968,y,z],[k*.65,y+.176,z],.032,rust);
   rod([k*.65,y+.176,z],[0,y+.224,z+.08],.032,soot)
  }
  plate(k*.86,1.037,2.717,.208,.136,.056,0x762e1f)
 }
 for(let i=0;i<16;i++)rock(p,.63*Math.sin(i*2.41),1.42+i%4*.083,.49+(i%6)*.332,.62,.44,.68,i%3?soot:ash,'body',i,.3*i,.7);
 for(let i=0;i<5;i++)box(p,.58*Math.sin(i*3.8),1.794,1.36,.141,.13,1.84,0x31241c,'wood',i*.105,i*.63,0)
}

// A single camera-facing sheet per fire, with rising turbulence in two scales.
export function truckFire(parent,o,ground){
 const fire=group(parent,o.x,ground(o.x,o.z)+1.55,o.z+o.d*.24);
 const clock={value:0};
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock},
  vertexShader:`
   varying vec2 coord;
   void main(){
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   uniform float clock;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise2(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec2 p=coord;
    float y=p.y,x=p.x-.5-y*y*.163;
    vec2 q=vec2(x*7.,y*3.-clock*2.9);
    float n=noise2(q)*.56+noise2(q*2.4+3.1)*.29+noise2(q*5.1)*.15;
    float heat=1.-y*1.22-abs(x)*1.83+(n-.53)*1.38;
    float alpha=smoothstep(.09,.36,heat)*smoothstep(.0,.13,y)*(1.-smoothstep(.34,.49,abs(p.x-.5)));
    vec3 c=mix(vec3(1.,.048,.003),vec3(1.,.49,.018),smoothstep(.14,.61,heat));
    c=mix(c,vec3(1.,.94,.52),smoothstep(.63,1.,heat));
    gl_FragColor=vec4(c,alpha);
    #include <colorspace_fragment>
   }`
 });
 const sheet=new T.Mesh(new T.PlaneGeometry(3.1,2.91),mat);
 sheet.position.y=1.12;fire.add(sheet);
 const sparks=new T.BufferGeometry(),pts=new Float32Array(3*17);
 sparks.setAttribute('position',new T.BufferAttribute(pts,3));
 const embers=new T.Points(sparks,new T.PointsMaterial({color:0xffab40,size:.045,transparent:true,depthWrite:false}));
 embers.frustumCulled=false;fire.add(embers);
 return (cam,t)=>{
  const d=cam.position.distanceTo(fire.position);
  fire.visible=d<145;
  if(!fire.visible)return;
  clock.value=t+o.z;sheet.quaternion.copy(cam.quaternion);
  embers.visible=d<58;
  if(!embers.visible)return;
  for(let i=0;i<17;i++){
   const f=(t*(.61+.034*i)+i*.733)%1;
   pts[3*i]=.7*Math.sin(i*2.6)+f*(.53+.32*Math.cos(6*f+i));
   pts[3*i+1]=.21+f*(1.7+i%4*.5);
   pts[3*i+2]=.67*Math.cos(i*2.7+f)
  }
  sparks.attributes.position.needsUpdate=true
 }
}
