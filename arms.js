import {sniperBolt,OPTIC,BOLT_KNOB} from './marksman.js';
import * as T from 'three';
import {kitFinish} from './finish.js';
import {canvas as textureCanvas,group,ell,box,cyl,bar,bake,PI,V,mats} from './mesh.js';
import {clamp,reloadPhase} from './sim.js';
const ease=(a,b,v)=>{let x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)};
const envelope=(p,a,b,c,d)=>ease(a,b,p)*(1-ease(c,d,p));
const skin=0x67432e,leather=0x382419,edge=0x916a4c,canvas=0x645f47;
const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
// Continuous gathered wool with a bound cuff and a stitched placket.
function sleeve(g,a,b,fit=1){
 const dir=b.clone().sub(a).normalize(),right=V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right);
 const at=(t,angle,extra=0)=>{
  let q=t+.023*Math.sin(angle*2+t*16)+.022*Math.sin(angle+t*22);
  const cuff=1-ease(.08,.18,t),bunch=Math.exp(-Math.pow((t-.21)*5,2));
  const folds=.0068*Math.sin(q*66)+.0045*Math.sin(q*103)+.0039*Math.cos(angle*5+t*5);
  let radius=.056+.064*t+.009*bunch+(1-cuff)*folds*(.53+bunch*.64)+extra;
  radius=radius*(fit+(1-fit)*ease(.06,.72,t));
  return a.clone().lerp(b,t).addScaledVector(right,Math.cos(angle)*radius).addScaledVector(up,Math.sin(angle)*radius*.96)
 };
 const xyz=[],uv=[],idx=[],rings=76,sides=32;
 for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
  let n=j*(sides+1)+i,t=j/rings;
  xyz.push(...at(t,i*2*PI/sides).toArray());uv.push(i/sides,t*1.6);
  if(j<rings&&i<sides)idx.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const cloth=new T.Mesh(geo,mats.cloth);cloth.userData={tint:canvas,kind:'cloth'};g.add(cloth);
 for(let [t,r,h,clr] of [[-.015,.057,.124,0x575439],[0,.059,.013,0x8d8060],[.094,.064,.016,0x413d2a],[.088,.064,.006,0x827655]])
  bar(g,a.clone().lerp(b,t),a.clone().lerp(b,t+h),r*fit,clr,'cloth',36,1+h*.79);
 const angle=a.x<0?2.52:1.12;
 for(let i=0;i<32;i++){
  let t=(i+10)/rings;
  bar(g,at(t,angle,.0005),at(t+1/rings,angle,.0005),.00122,0x544e3b,'cloth',6);
  bar(g,at(t,angle+.045,.0009),at(t+.006,angle+.045,.0011),.00055,0xb4a480,'cloth',5)
 }
 for(let i=0;i<58;i++){
  const t=i*PI/29;
  bar(g,at(.067,t,.0048),at(.067,t+.056,.0048),.00068,0xc4b895,'cloth',4)
 }
 const btn=at(.047,angle,.005);
 bar(g,btn,btn.clone().addScaledVector(up,.004),.0102,0x3a3526,'steel',16);
 for(let k of [-1,1])bar(g,btn.clone().addScaledVector(up,.0043).addScaledVector(right,k*.003),btn.clone().addScaledVector(up,.0045),.00083,0xb19f74,'cloth',6)
}
function finishHand(p){
 bake(p,false);for(const m of p.children)if(m.material===mats.cloth)kitFinish(m,true);
 return p
}
function finger(g,points,r){
 for(let i=1;i<points.length;i++){
  let p=points[i-1],q=points[i];
  bar(g,p,q,r,i===1?skin:0x63452e,'cloth',12,.93);
  ell(g,q.x,q.y,q.z,1.94*r,1.94*r,2.1*r,skin,'cloth');
  if(i<3)bar(g,p.clone().lerp(q,.78),p.clone().lerp(q,.85),r*.997,leather,'cloth',12)
 }
}
function loft(p,points,clr,detail=14){
 const spline=new T.CatmullRomCurve3(points.map(a=>V(...a)),false,'catmullrom',.44);
 const verts=[],tris=[],uv=[],n=(points.length-1)*5;
 const guide=V(1,0,0);
 for(let i=0;i<=n;i++){
  const t=i/n,axis=spline.getTangent(t),base=spline.getPoint(t);
  if(i===0&&Math.abs(axis.x)>.86)guide.set(0,0,1);
  const up=axis.clone().cross(guide).normalize();guide.copy(up).cross(axis).normalize();
  const j=Math.min(points.length-2,Math.floor(i/5)),k=i/5-j;
  const dim=h=>points[j][h]*(1-k)+points[j+1][h]*k;
  for(let a=0;a<detail;a++){
   const ang=2*PI*a/detail;
   const joint=detail===18?Math.exp(-Math.pow((t-.48)*13,2)):.42;
   const w=1+.024*Math.cos(ang*3+4*t)+(.007+.055*joint)*Math.sin(t*74+1.37*Math.cos(ang*2));
   const q=base.clone().addScaledVector(guide,Math.cos(ang)*dim(3)*w).addScaledVector(up,Math.sin(ang)*dim(4)*w);
   verts.push(q.x,q.y,q.z);uv.push(t,a/detail);
   const b=i*detail+a,c=i*detail+(a+1)%detail;
   if(i<n)tris.push(b,c,b+detail,c,c+detail,b+detail)
  }
 }
 const g=new T.BufferGeometry();g.setIndex(tris);
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const m=new T.Mesh(g,mats.cloth);m.userData={kind:'cloth',tint:clr};p.add(m);
 if(detail>=18){
  // Stitch into the surface itself so the raised seam follows each crease.
  const at=(i,a,e)=>{
   const ix=(i*detail+(a+detail)%detail)*3;
   const base=spline.getPoint(i/n),v=V().fromArray(verts,ix);
   return v.addScaledVector(v.clone().sub(base).normalize(),e)
  };
  for(const j of (detail===18?[1,6,11]:[3,8,14,18])){
   for(let i=4;i<n-3;i++){
    const p1=at(i,j,.00038),p2=at(i+1,j,.00038);
    bar(p,p1,p2,.00078,0x442e1c,'cloth',6);
    const offset=at(i,j,.0012);
    bar(p,offset,offset.clone().lerp(at(i+1,j,.0012),.55),.00034,0xb29069,'cloth',5)
   }
  }
  if(detail===18)for(let i of [19,21]){
   for(let j=0;j<detail;j++)bar(p,at(i,j,.0005),at(i,j+1,.0005),.00047,0x50321d,'cloth',5)
  }
 }
}
// A lofted leather glove. Dimensions refer to the fore-end, with the palm
// cupping the stock and the thumb pointing toward the muzzle.
function grip(){
 const p=group();
 sleeve(p,V(-.113,-.076,.105),V(-.423,-.28,.543),.88);
 // Start in the cuff. Rotate the palm under the stock, widening into
 // the knuckles before it tapers away below the index finger.
 loft(p,[[-.123,-.082,.116,.027,.026],[-.092,-.068,.082,.044,.036],[-.061,-.051,.054,.046,.04],
  [-.038,-.047,.024,.051,.039],[-.022,-.049,-.007,.051,.034],[-.014,-.046,-.035,.039,.026],
  [-.008,-.04,-.053,.022,.018],[-.004,-.04,-.059,.001,.001]],0x583924,22);
 // The thumb bends across the side of the fore-end. A rounded pad presses
 // inward, just under the upper handguard, instead of pointing up.
 loft(p,[[-.1,-.067,.084,.028,.025],[-.077,-.036,.048,.033,.029],
  [-.064,-.009,.025,.024,.023],[-.051,.009,.009,.0185,.018],
  [-.039,.015,-.008,.016,.015],[-.033,.021,-.027,.0155,.0145],
  [-.030,.023,-.04,.0135,.012],[-.029,.022,-.046,.009,.008],
  [-.029,.021,-.049,.0003,.0003]],0x6d4931,18);
 // A sliding arc under the stock on the near side, tighter on the far side.
 for(let j=0;j<4;j++){
  const z=-.044+.025*j,r=[.0128,.0132,.0126,.0114][j],tip=[.036,.038,.03,.016][j];
  loft(p,[[-.027,-.045,z,r,r],[.003,-.041,z,r,r],[.021,-.032,z,r,r],
   [.031,-.016,z-.001,r,r],[.032,.003,z-.002,r,r],[.03,tip-.007,z-.003,r*.95,r*.94],
   [.025,tip,z-.004,r*.8,r*.78],[.02,tip+.004,z-.005,.001,.001]],j===0?0x745237:0x674532)
 }
 return finishHand(p)
}
function stripper(){
 const p=group();
 box(p,0,-.034,.026,.014,.069,.004,0x616058,'steel');
 for(let i=0;i<5;i++){
  cyl(p,0,-.009-i*.012,0,.0057,.052,0xbb9550,'steel',14,1,PI/2);
  cyl(p,0,-.009-i*.012,-.033,.0047,.016,0xb67542,'steel',12,.11,-PI/2)
 }
 return bake(p,false)
}
function supportHand(){
 let p=group();
 sleeve(p,V(-.081,-.092,.07),V(-.34,-.31,.55));
 ell(p,-.035,-.059,.012,.137,.099,.157,skin,'cloth',-.36,.24,.3);
 ell(p,-.055,-.033,.028,.066,.094,.106,0x62432d,'cloth',0,-.16,-.25);
 finger(p,[V(-.061,-.031,.06),V(-.056,.006,.025),V(-.046,.021,-.023),V(-.039,.024,-.053)],.018);
 for(let j=0;j<4;j++){
  let z=-.05+.029*j;
  finger(p,[V(-.018,-.067,z),V(.022,-.053,z),V(.042,-.022,z),V(.035,.005-j*.004,z-.002)],.0147)
 }
 const rim=[V(-.071,-.043,.057),V(-.074,-.015,.024),V(-.065,.011,-.014),V(-.053,.027,-.038),V(-.046,.031,-.058)];
 for(let i=1;i<rim.length;i++){
  const a=rim[i-1],b=rim[i];
  bar(p,a,b,.0028,leather,'cloth');
  for(let j=0;j<6;j++)bar(p,a.clone().lerp(b,j/6).add(V(-.001,.002,0)),a.clone().lerp(b,(j+.58)/6).add(V(-.001,.002,0)),.00061,0xbb9674,'cloth',5)
 }
 return finishHand(p)
}
function rightHand(){
 const p=group();
 sleeve(p,V(.117,.042,.047),V(.32,-.18,.39));
 ell(p,.074,.054,.017,.139,.08,.129,skin,'cloth',.12,.18,-.23);
 ell(p,.048,.039,.03,.085,.07,.115,leather,'cloth');
 for(let i=0;i<4;i++){
  let z=-.044+i*.03;
  finger(p,[V(.096,.063,z),V(.055,.085,z),V(.022,.066,z),V(.021,.038,z)],.016)
 }
 finger(p,[V(.084,.024,.052),V(.057,.01,.054),V(.016,.012,.04),V(-.008,.01,.023)],.021);
 return finishHand(p)
}
// Origin is the centre of the bolt knob. The fingers cup it from above
// while the thumb hooks underneath and the wrist rolls with the lift.
function boltHand(){
 const p=group();
 sleeve(p,V(.089,-.024,.068),V(.255,-.16,.402),.9);
 loft(p,[[.108,-.037,.083,.023,.023],[.082,-.019,.057,.043,.036],
  [.064,.002,.032,.047,.035],[.053,.011,.009,.043,.034],
  [.048,.018,-.017,.035,.028],[.047,.015,-.034,.018,.02],
  [.045,.016,-.044,.002,.002]],0x51341e,22);
 for(let j=0;j<4;j++){
  const z=-.028+j*.023,r=[.0124,.0127,.0117,.0109][j],k=[-.004,0,.004,.012][j];
  loft(p,[[.066,.015,z,r,r],[.043,.03,z,r,r],[.023,.032,z,r,r],
   [.004+k,.024,z-.001,r,r],[k-.006,.013,z-.002,r,r],
   [k-.007,.003,z-.002,r*.89,r*.92],[k-.003,-.002,z-.002,.006,.005],
   [k+.001,-.005,z-.002,.001,.001]],0x69472e,14)
 }
 loft(p,[[.078,-.012,.055,.02,.02],[.056,-.02,.042,.024,.022],
  [.031,-.025,.025,.019,.018],[.013,-.023,.013,.016,.015],
  [.001,-.019,.004,.014,.014],[-.007,-.015,-.003,.01,.01],
  [-.01,-.014,-.006,.001,.001]],0x60412a,18);
 return finishHand(p)
}
function knife(){
 const p=group(),grip=group(p);
 sleeve(grip,V(.059,-.039,.063),V(.242,-.19,.46));
 ell(grip,.022,-.017,.014,.138,.13,.147,leather,'cloth',-.53,.2,.03);
 for(let j=0;j<4;j++){
  let z=-.054+.033*j;
  finger(grip,[V(.049,.002,z),V(.02,.04,z),V(-.023,.033,z),V(-.042,-.002,z),V(-.02,-.027,z)],.018)
 }
 finger(grip,[V(.04,.018,.072),V(.007,.056,.022),V(-.01,.055,-.027),V(-.025,.034,-.063)],.023);
 cyl(grip,0,0,0,.022,.184,0x2f251e,'wood',16,1,PI/2);
 for(let i=0;i<9;i++)cyl(grip,0,0,.077-i*.019,.023,.006,leather,'cloth',16,1,PI/2);
 cyl(grip,0,0,.086,.025,.016,0x454344,'steel',16,1,PI/2);
 box(grip,0,0,-.091,.027,.109,.012,0x51534e,'steel');
 cyl(grip,0,.048,-.09,.015,.014,0x474c4b,'steel',16,1,PI/2);
 bake(grip,false);
 const vertices=[];
 for(let sign of [-1,1])for(let edge of [-1,1]){
  let a=[0,edge*.019,-.097],b=[sign*.0046,.004,-.097],c=[0,edge*.017,-.241],d=[sign*.0036,.004,-.241],tip=[0,.011,-.325];
  vertices.push(...a,...b,...c,...b,...d,...c,...c,...d,...tip)
 }
 let shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shape.computeVertexNormals();
 p.add(new T.Mesh(shape,material(0xb2b6b9,.53,.29)));return p
}
function clip(){
 let p=group();
 for(let x of [-1,1])for(let j=0;j<4;j++){
  const y=-.054+j*.013+(x>0?.006:0);
  cyl(p,x*.0063,y,0,.0066,.056,0xa68138,'steel',14,.93,PI/2);
  cyl(p,x*.0063,y,.027,.0069,.003,0xb38949,'steel',14,1,PI/2);
  cyl(p,x*.0063,y,.0286,.0032,.00055,0x684625,'steel',12,1,PI/2);
  cyl(p,x*.0063,y,.029,.00241,.00053,0xe6cc8d,'steel',12,1,PI/2);
  cyl(p,x*.0063,y,-.035,.0049,.017,0xbb6b35,'steel',12,.14,-PI/2)
 }
 box(p,0,-.063,.006,.031,.003,.042,0x303438,'steel');
 for(let x of [-1,1])box(p,x*.014,-.039,.006,.003,.045,.042,0x3b3d40,'steel');return bake(p,false)
}
function separateMag(gun){
 const mesh=gun.children[0],g=mesh.geometry,pos=g.attributes.position,idx=g.index.array;
 const body=[],mag=[];
 for(let i=0;i<idx.length;i+=3){
  let a=idx[i],b=idx[i+1],c=idx[i+2];
  let z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
  let detached=z<-.382&&z>-.495&&Math.min(pos.getY(a),pos.getY(b),pos.getY(c))<-.052;
  (detached?mag:body).push(a,b,c)
 }
 let m=mesh.clone();m.geometry=g.clone().setIndex(mag);mesh.geometry=g.clone().setIndex(body);return m
}
function payload(){
 let p=group();
 cyl(p,0,0,0,.036,.32,0x57573a,'steel',20,.91,PI/2);
 cyl(p,0,0,-.204,.036,.109,0x938260,'steel',20,.07,-PI/2);
 for(let i=0;i<3;i++)cyl(p,0,0,-.113+.014*i,.037,.005,0xae8e42,'body',16,1,PI/2);
 return bake(p,false)
}
function casing(){
 let p=group();
 cyl(p,0,0,0,.0074,.047,0xb58f46,'steel',12);
 cyl(p,0,-.022,0,.008,.004,0xcca75b,'steel',12);
 cyl(p,0,-.0241,0,.0031,.00065,0x886937,'steel',12);
 cyl(p,0,-.0245,0,.0023,.00053,0xd2b479,'steel',12);
 cyl(p,0,.023,0,.005,.003,0x473627,'body',12);return bake(p,false)
}
function grenadeHand(){
 const p=group(),fist=group(p);
 sleeve(fist,V(.046,-.11,.055),V(.24,-.29,.43));
 ell(fist,.029,-.063,.014,.116,.145,.142,leather,'cloth',-.24,.29,-.36);
 for(let i=0;i<4;i++){
  let y=-.036-i*.024;
  finger(fist,[V(.046,y,.054),V(.032,y,.081),V(-.023,y,.082),V(-.054,y,.056),V(-.056,y,.033)],.014)
 }
 finger(fist,[V(.068,-.048,.025),V(.056,-.011,.004),V(.045,.007,.01),V(.021,.009,.038)],.018);
 bake(fist,false);
 const frag=group(p);
 for(let i=0;i<7;i++){
  const r=.046*Math.sqrt(1-((i-3)/4.3)**2);
  cyl(frag,0,-.091+i*.016,0,r,.015,0x495234,'steel',12)
 }
 cyl(frag,0,.016,0,.03,.009,0xb9a253,'steel',12);
 cyl(frag,0,.035,0,.018,.03,0x66624a,'steel',10);
 box(frag,0,.054,0,.046,.014,.02,0x999685,'steel');
 bar(frag,V(-.019,.055,0),V(-.048,.006,0),.006,0x757469,'steel');
 box(frag,-.05,-.032,0,.008,.086,.017,0x77756b,'steel');
 let ring=new T.Mesh(new T.TorusGeometry(.022,.002,6,18),material(0xacab9d,.65,.35));
 ring.position.set(-.016,.023,.017);frag.add(ring);
 bake(frag,false);
 return {p,frag}
}
function muzzle(scene){
 const tex=textureCanvas(128,128,c=>{
  c.translate(64,64);
  const g=c.createRadialGradient(0,0,0,0,0,63);
  g.addColorStop(0,'#fffce8');g.addColorStop(.16,'#ffec9ff5');g.addColorStop(.36,'#ffac43ad');g.addColorStop(1,'#ff561000');
  c.fillStyle=g;c.fillRect(-64,-64,128,128);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<19;i++){
   c.rotate(2.4);c.beginPath();c.moveTo(1,-5);c.quadraticCurveTo(20,-7,32+28*Math.sin(i*7),i%5);
   c.lineTo(7,6);c.fill()
  }
 });
 const glow=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 glow.visible=false;scene.add(glow);return glow
}
export class Arms{
 constructor(scene,guns){
  this.scene=scene;this.guns=guns;
  this.grenade=grenadeHand();scene.add(this.grenade.p);
  this.glow=muzzle(scene);
  this.knife=knife();scene.add(this.knife);
  this.flash=new T.PointLight(0xffa142,0,1.55);scene.add(this.flash);
  this.hands={};
  const cradle=grip(),cycling=rightHand(),wrap=supportHand();
  for(let [id,g] of Object.entries(guns)){
   if(id==='tank')continue;
   let left=(id==='rifle'||id==='sniper'?cradle:wrap).clone(),right=id==='sniper'?boltHand():cycling.clone(),ammo=id==='sniper'?stripper():id==='rifle'?clip():(id==='assault'||id==='mg')?separateMag(g.children[0]):payload();
   let bolt=group();
   box(bolt,.028,.013,-.235,.015,.017,.034,0x474949,'steel');
   cyl(bolt,.039,.014,-.24,.009,.023,0x595c5d,'steel',12,1,0,PI/2);
   if(id==='sniper')bolt=sniperBolt();else bake(bolt,false);
   g.add(left,right,ammo,bolt);
   this.hands[id]={left,right,ammo,bolt}
  }
  let brass=casing();
  this.shells=Array.from({length:9},()=>{let m=brass.clone();scene.add(m);m.visible=false;return m});
  this.slot=0;this.user=null
 }
 eject(u,g){
  let shell=this.shells[this.slot++%this.shells.length];shell.visible=true;
  shell.position.set(.033,.038,u.kind==='sniper'?-.21:u.kind==='rifle'?-.222:-.302).applyEuler(g.rotation).add(g.position);
  shell.userData={t:0,v:V(1.47+Math.random()*.83,1.03+Math.random()*.77,-.35+Math.random()*.33)};
  shell.scale.y=u.kind==='assault'?.62:1
 }
 update(u,f,dt){
  const id=u.kind==='engineer'?'rifle':u.kind,g=this.guns[id],ads=f.ads,hip=1-ads,t=f.clock,run=f.sprint,cycle=f.step;
  let p=reloadPhase(u),lower=envelope(p,0,.2,.78,1),cut=u.knife&&u.swing>0?1-u.swing/u.swingTime:0;
  let lunge=envelope(cut,.045,.295,.37,.89),draw=envelope(cut,0,.14,.46,1),toss=envelope(1-f.throwTime/.5,0,.24,.56,1);
  if(u.vault>0)toss=Math.sin(PI*u.vault/.4);
  const progress=1-f.throwTime/.5,releasing=f.tossedFrag&&f.throwTime>0;
  const reach=releasing?envelope(progress,0,.31,.4,.92):0;
  const ready=Math.max(f.grenadeRaise,releasing?1-ease(.39,.93,progress):0);
  const hand=this.grenade.p;
  hand.visible=ready>.025&&id!=='tank'&&!cut;
  this.grenade.frag.visible=!releasing||progress<.13;
  hand.position.set(.173-.088*reach,-.44+.322*ready+.115*reach,-.355-.262*reach);
  hand.rotation.set(.18-.96*reach,.08+.41*reach,-.27+.27*reach,'YXZ');
  if(ready>0)toss=Math.max(toss,.95*ready);
  if(u!==this.user){for(let m of this.shells)m.visible=false;this.user=u}
  for(let m of Object.values(this.guns))m.visible=m===g;
  this.knife.visible=!!cut;
  if(cut){
   this.knife.position.set(.402-.28*lunge,-.57+.371*draw+.132*lunge,-.24-.351*lunge);
   this.knife.rotation.set(.72-.51*lunge,.16+.54*draw-.18*lunge,-.63+.56*lunge,'YXZ')
  }
  if(id==='tank')g.position.set(.02,-.57-ads*.51,f.kick*.169);
  else{
   const sniper=id==='sniper',rifle=id==='rifle'||sniper,smg=id==='assault'||id==='mg',rocket=id==='rocket';
   const [ix,iy,iz]=sniper?[0,-OPTIC.height,-OPTIC.z-OPTIC.relief]:rifle?[-.0009,-.06165,-.018]:smg?[.00012,-.0637,.044]:[-.019,.01,0];
   const stride=f.pace*hip,bob=Math.sin(cycle)*stride,rise=Math.sin(2*cycle)*stride;
   const crawl=u.posture==='prone'?stride:0;
   const swing=(.012+.022*run)*bob,transition=ads*(1-ads);
   const settle=Math.sin(PI*u.landing/.24);
   const strideLift=(Math.abs(bob)-.42*stride)*run;
   const load=lower*(1-draw),busy=Math.min(1,draw+toss+f.draw);
   const insert=envelope(p,.47,.565,.615,.7),rack=envelope(p,.685,.78,.795,.836);
   g.position.set((sniper?.143:.159)*hip+ads*ix+swing+hip*(f.swayX*.85+Math.sin(t*1.9)*.003)-run*.074-load*.115+busy*.06+.035*transition-.007*f.strafe*hip,
    -(sniper?.169:.155)*hip+ads*iy+hip*(rise*.012+f.swayY*.68+Math.sin(t*2.4)*.0035)-f.kick*(.009-.006*ads)-run*.069-load*(rifle?.014:.005)-busy*.35-insert*.013-crawl*.042-f.bob*.32-.036*transition-f.heave*.5+strideLift*.027,
    (sniper?-.174:rifle?-.114:smg?-.044:.005)*hip+ads*iz+Math.min(.041,f.kick*.054)-load*.149+run*.015-.039*Math.sin(cycle)*crawl+f.surge*hip+.019*settle);
   g.rotation.set((sniper?.072:.081)*hip+f.kick*(.073-.033*ads)-run*.28-load*(rifle?.215:.12)-busy*.63+.018*rise+hip*(f.surge*1.9-f.brake*.052+settle*.061)+insert*.048+.042*strideLift,
    .143*hip+run*.57-load*.225-busy*.17+swing*.5+f.swayX*hip,
    -.065*hip-.32*run+(rifle?-.64:.76)*load-.41*busy+hip*(-f.strafe*.075+f.swayX+.047*bob)-f.kick*.029-.31*transition+.046*run*bob,'YXZ');
   const {left,right,ammo,bolt}=this.hands[id];
   let mag=envelope(p,.225,.397,.445,.56);
   left.position.set(rocket?.083:rifle?0:.012,rocket?-.087:smg?.004:sniper?-.001:.007,smg?-.559:rocket?-.505:sniper?-.554:-.499);
   // Keep the supporting elbow low as the rifle rolls during reload.
   left.rotation.set(0,0,rifle?.43*load:0);right.visible=p>.06&&p<.92;
   right.position.set(.38*(1-load),-.23*(1-load),-.21);right.rotation.set(0,0,0);
   ammo.visible=smg||p>.23&&p<.602;
   bolt.visible=rifle||smg;bolt.position.z=.084*rack+.061*Math.max(0,1-u.fireAge/.075,f.flash/.054);
   if(sniper){
    const q=f.boltAge;
    const grip=envelope(q,.24,.386,.995,1.13),lift=envelope(q,.39,.51,.86,.99),pull=envelope(q,.49,.63,.72,.88);
    const opening=p?envelope(p,.04,.16,.74,.89):lift,back=p?envelope(p,.09,.21,.7,.83):pull;
    bolt.rotation.z=opening*1.07;bolt.position.z=-.158+.079*back;
    g.rotation.z+=.125*grip;g.rotation.y-=.06*grip;
    // Seat the rifle at the eye before the glass opens. Recoil and movement
    // are already carried by the world camera at this point.
    const seat=ease(.18,OPTIC.aligned,ads);
    if(seat){
     g.position.x*=1-seat;g.position.y+=(iy-g.position.y)*seat;
     g.position.z+=(iz-g.position.z)*ease(.39,OPTIC.through,ads);
     g.rotation.set(g.rotation.x*(1-seat),g.rotation.y*(1-seat),g.rotation.z*(1-seat),'YXZ')
    }
    const hold=p?envelope(p,0,.047,.89,.99):grip;
    right.visible=hold>.02;
    right.position.copy(BOLT_KNOB).applyQuaternion(bolt.quaternion).add(bolt.position);
    right.position.x+=.19*(1-hold);
    right.position.y-=.1*(1-hold);
    right.rotation.z=.35*opening-.34;
    ammo.visible=p>.22&&p<.7;
    if(p){
     // Approach the exposed side of the action to clear the low optic.
     const guide=envelope(p,.22,.39,.61,.71),press=ease(.42,.61,p);
     const reach=envelope(p,.18,.25,.675,.748);
     ammo.rotation.z=-1.05;
     ammo.position.set(.17*(1-guide)+.079-.052*press,.165-.098*guide-.03*press,-.266);
     right.position.lerp(ammo.position,reach);
     right.rotation.z-=.53*reach
    }
   }else if(rifle){
    let clipRise=envelope(p,.2,.4,.44,.596);
    ammo.position.set(.227*(1-clipRise)*(1-insert),.059+.144*clipRise-.062*insert,-.222);
    right.position.set(.29*(1-load)+.062*load-.053*insert,.035+.12*clipRise+.031*load-.045*insert,-.235+rack*.084);
    if(p>=.23&&p<.6){right.position.x=ammo.position.x+.005;right.position.y=ammo.position.y+.006}
   }else if(smg){
    ammo.position.set(-.031*mag,-.315*mag,.06*mag);
    let grab=envelope(p,.066,.217,.58,.79);
    left.position.lerp(V(-.007,-.086,-.441).add(ammo.position),grab);
    right.position.set(.064+.27*(1-rack),.013,-.285+.09*rack);right.visible=p>.67&&p<.837
   }else{
    let feed=ease(.245,.4,p);
    ammo.position.set(.41-.304*feed+.06*insert,.079+.062*feed-.14*insert,-.31+.27*insert);
    ammo.rotation.set(.24,.32,0);right.position.copy(ammo.position).add(V(.01,-.033,-.055));right.visible=ammo.visible
   }
   if((rifle||smg)&&f.eject)this.eject(u,g);
   f.eject=false
  }
  const pulse=clamp(f.flash/.054,0,1);
  this.glow.visible=pulse>0;
  if(pulse>0){
   const barrel=id==='mg'?[0,0,-1.16]:id==='tank'?[0,.12,-3.56]:id==='rocket'?[.077,-.04,-1.12]:[0,0,id==='sniper'?-1.103:id==='rifle'?-1.035:-.868];
   this.glow.position.set(...barrel).applyEuler(g.rotation).add(g.position);
   const radius=(id==='tank'?2.2:id==='rocket'?.77:id==='rifle'?.34:.245)*(.45+pulse*.6);
   this.glow.scale.set(radius,radius*.91,1);
   this.glow.material.rotation=f.clock*37;this.glow.material.opacity=pulse*(1-ads*.35);
   this.flash.position.copy(this.glow.position);this.flash.position.y+=.09
  }
  this.flash.intensity=5.2*pulse;
  for(let m of this.shells)if(m.visible){
   let o=m.userData;let step=o.t===0?Math.min(.022,dt):dt;o.t+=step;m.position.addScaledVector(o.v,step);o.v.y-=dt*9.81;
   m.rotation.x+=dt*31;m.rotation.z-=dt*19;if(o.t>.54)m.visible=false
  }
 }
}
