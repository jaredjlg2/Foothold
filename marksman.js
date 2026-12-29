// Original M43 sporting a slender fixed-power glass and a turned bolt.
import * as T from 'three';
import {canvas,group,box,ell,bar,cyl,bake,V,PI,mats} from './mesh.js';
import {marksmanFinish} from './finish.js';

const gunmetal=0x303337,edge=0x585b58,ebony=0x191c1e,brass=0x937548,walnut=0x854526;
// Shared coordinates for the mesh, shoulder pose and optical transition.
export const OPTIC={height:.069,z:-.1155,radius:.01565,relief:.065,aligned:.69,through:.745};
let detailed,standard;
function stock(p){
 const sections=[
 [.115,-.097,.026,.056],[.08,-.096,.028,.059],[.012,-.077,.026,.051],
 [-.05,-.064,.025,.045],[-.098,-.036,.021,.036],[-.135,-.027,.023,.041],
 [-.174,-.023,.021,.032],[-.208,-.017,.025,.036],[-.261,-.016,.026,.037],
 [-.341,-.012,.024,.033],[-.422,-.006,.022,.028],[-.53,-.005,.021,.025],
 [-.612,-.004,.02,.023],[-.68,-.002,.019,.021],[-.762,0,.018,.02],[-.797,0,.017,.019]
 ];
 const v=[],uv=[],index=[],n=20;
 for(const [j,[z,y,w,h]] of sections.entries()){
  for(let i=0;i<n;i++){
   const a=2*PI*i/n,b=Math.cos(a),d=Math.sin(a);
   v.push(Math.sign(b)*Math.pow(Math.abs(b),.76)*w,y+h*Math.sign(d)*Math.pow(Math.abs(d),.74),z);
   uv.push(-z*2,i/n*.17);
   if(j){
    const k=(j-1)*n+i,m=(j-1)*n+(i+1)%n;
    index.push(k,k+n,m,m,k+n,m+n)
   }
  }
 }
 const end=(sections.length-1)*n;
 for(let i=1;i<n-1;i++)index.push(0,i,i+1,end,end+i+1,end+i);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 const piece=new T.Mesh(g,mats.wood);piece.userData={kind:'wood',tint:walnut};p.add(piece)
}
function build(close){
 const p=group(),tube=(z,y,r,l,c=gunmetal,n=close?48:12)=>cyl(p,0,y,z,r,l,c,'steel',n,1,PI/2);
 stock(p);
 tube(-.682,.026,.011,.819);tube(-.447,.024,.016,.23);
 // Rounded upper handguard. The glove sits on the wood below the sight line.
 cyl(p,0,.019,-.599,.0176,.278,walnut,'wood',close?28:10,1.16,PI/2);
 tube(-.46,.02,.0216,.017,gunmetal);tube(-.734,.019,.0187,.012,gunmetal);
 for(const k of [-1,1]){
  bar(p,V(.0177*k,.013,-.728),V(.0206*k,.013,-.47),.001,0x452512,'wood',6)
 }
 tube(-1.082,.026,.012,.034);tube(-1.099,.026,.006,.001,0x080808);
 tube(-.255,.026,.021,.214);tube(-.153,.026,.016,.055,gunmetal);
 tube(-.347,.026,.023,.042);
 for(let z of [-.772,-.454]){
  box(p,0,.005,z,.041,.053,.018,gunmetal,'steel');
  tube(z,.025,.0165,.019);
  cyl(p,0,-.012,z,.004,.047,edge,'steel',10,1,0,PI/2)
 }
 box(p,0,.045,-1.036,.005,.023,.012,ebony,'steel');
 const hood=new T.Mesh(new T.TorusGeometry(.014,.0018,6,close?28:12),mats.steel);
 hood.position.set(0,.047,-1.036);hood.userData={kind:'steel',tint:gunmetal};p.add(hood)
 box(p,0,-.052,-.277,.043,.015,.108,gunmetal,'steel');
 for(const side of [-1,1]){
  box(p,.02*side,-.015,-.348,.007,.009,.092,0x62321c,'wood');
  for(const z of [-.335,-.207])cyl(p,.025*side,-.017,z,.004,.003,edge,'steel',10,1,0,PI/2)
 }
 bar(p,V(0,-.047,-.208),V(0,-.086,-.219),.004,gunmetal,'steel');
 bar(p,V(0,-.086,-.219),V(0,-.08,-.151),.004,gunmetal,'steel');
 bar(p,V(0,-.08,-.151),V(0,-.05,-.145),.004,gunmetal,'steel');
 bar(p,V(0,-.045,-.184),V(0,-.073,-.178),.003,edge,'steel');
 // Two low saddles lock to the receiver. Both rings wrap the same tube.
 const h=OPTIC.height;
 for(const z of [-.219,-.348]){
  box(p,0,.041,z,.036,.012,.036,gunmetal,'steel');
  box(p,0,.047,z,.04,.005,.032,edge,'steel');
  box(p,0,.052,z,.029,.01,.022,ebony,'steel');
  tube(z,h,.0175,.019,ebony);
  if(close){
   for(const k of [-1,1]){
    tube(z+k*.009,h,.0179,.0012,edge);
    box(p,k*.016,h,z,.01,.006,.016,gunmetal,'steel');
    cyl(p,k*.018,h+.003,z,.0029,.0024,edge,'steel',12);
    box(p,k*.018,h+.00423,z,.004,.0003,.00074,ebony,'steel',0,.34);
    cyl(p,-.019,.044,z+.01*k,.0032,.0022,ebony,'steel',12,1,0,PI/2);
    cyl(p,-.0202,.044,z+.01*k,.0023,.0008,edge,'steel',10,1,0,PI/2)
   }
   box(p,-.021,h,z,.001,.001,.016,ebony,'steel')
  }
 }
 // The side of the action meets the stock directly, even with the bolt drawn back.
 box(p,0,.01,-.224,.04,.033,.146,gunmetal,'steel');
 box(p,0,.002,-.148,.028,.021,.055,gunmetal,'steel',.13);
 if(close){
  box(p,0,.003,-.122,.015,.008,.047,gunmetal,'steel',.32);
  cyl(p,0,.004,-.106,.004,.002,edge,'steel',14,1,.32);
  box(p,0,.005,-.106,.006,.001,.001,ebony,'steel',.32,.33)
 }
 box(p,-.018,.021,-.259,.009,.023,.176,gunmetal,'steel');
 if(close){
  box(p,-.022,.021,-.259,.003,.011,.132,ebony,'steel');
  box(p,-.023,.025,-.264,.002,.002,.135,edge,'steel');
  box(p,-.019,.012,-.182,.011,.014,.051,gunmetal,'steel');
  cyl(p,-.025,.013,-.202,.004,.003,edge,'steel',14,1,0,PI/2)
 }
 // A single-piece, 26 mm tube. The ocular ends over the wrist of the stock.
 const tubeAt=(z,r,l,tone=gunmetal)=>tube(z,h,r,l,tone);
 const flare=(z,r1,r2,l)=>cyl(p,0,h,z,r1,l,gunmetal,'steel',close?48:12,r2/r1,PI/2);
 tubeAt(-.291,.013,.202);
 flare(-.399,.0195,.013,.041);
 tubeAt(-.433,.0195,.028);
 tubeAt(-.445,.0206,.006,ebony);
 flare(-.186,.013,.018,.02);
 tubeAt(-.149,.018,.055);
 tubeAt(-.138,.0197,.019,ebony);
 tubeAt(-.124,.02,.011,ebony);
 tubeAt(-.118,.0187,.002,edge);
 tubeAt(-.1166,.0178,.0017,ebony);
 if(close){
  for(const [z,r] of [[-.439,.02],[-.422,.02],[-.177,.0184],[-.172,.0184],[-.15,.0191],[-.13,.02],[-.123,.0204]])
   tubeAt(z,r,.0015,edge);
  for(let i=0;i<52;i++){
   const a=2*PI*i/52;
   box(p,Math.cos(a)*.01965,h+.01965*Math.sin(a),-.139,.00097,.00112,.015,i%2?0x262625:0x404241,'steel',0,0,a)
  }
 }
 // Elevation drum and windage screw.
 tubeAt(-.287,.0156,.032);
 cyl(p,0,h+.015,-.287,.013,.012,gunmetal,'steel',24);
 cyl(p,0,h+.022,-.287,.014,.008,ebony,'steel',24);
 cyl(p,0,h+.026,-.287,.0144,.002,edge,'steel',24);
 cyl(p,.016,h,-.287,.011,.017,gunmetal,'steel',18,1,0,PI/2);
 if(close)for(let j=0;j<24;j++){
  const a=j*PI/12;
  box(p,Math.sin(a)*.014,h+.021,-.287+Math.cos(a)*.014,.0008,j%4?.0023:.006,.001,j%4?edge:0xb4a786,'steel',0,a)
 }
 box(p,0,-.08,.018,.054,.074,.105,0x543520,'cloth',-.27);
 for(const z of [-.018,.057])box(p,0,-.079+(z-.018)*.27,z,.056,.079,.014,0x372619,'cloth',-.27);
 bake(p,!close);
 for(const m of p.children)if(m.material!==mats.cloth)marksmanFinish(m,m.material===mats.wood,close);
 if(close){
  const lens=canvas(256,256,(c,w,h)=>{
   const sky=c.createLinearGradient(0,0,w*.38,h);
   for(const [t,col] of [[0,'#090e12'],[.32,'#233437'],[.45,'#404f54'],[.53,'#1a2228'],[.62,'#0e1617'],[1,'#06080a']])sky.addColorStop(t,col);
   c.fillStyle=sky;c.fillRect(0,0,w,h);
   const glass=c.createRadialGradient(127,132,26,128,128,129);
   for(const [t,col] of [[0,'#120b0922'],[.66,'#1119238e'],[.86,'#4d575595'],[1,'#070809']])glass.addColorStop(t,col);
   c.fillStyle=glass;c.fillRect(0,0,w,h);
   for(let i=0;i<3;i++){
    c.beginPath();c.arc(122,125,95+i*4,3.57+.16*i,4.91-.1*i);
    c.strokeStyle=['#b8d5d58e','#bfdad93c','#dbc89458'][i];c.lineWidth=i?1.8:4;c.stroke()
   }
  });
  const glass=new T.Mesh(new T.CircleGeometry(OPTIC.radius,48),new T.MeshBasicMaterial({map:lens,toneMapped:false}));
  glass.position.set(0,h,OPTIC.z);p.add(glass)
 }
 return p
}
export const BOLT_KNOB=V(.052,-.039,.012);
export function sniperBolt(){
 const p=group();
 cyl(p,0,0,-.039,.013,.131,0x898884,'steel',24,1,PI/2);
 cyl(p,0,0,.023,.015,.015,gunmetal,'steel',24,1,PI/2);
 cyl(p,0,0,.032,.013,.004,edge,'steel',24,1,PI/2);
 cyl(p,0,0,.039,.011,.011,gunmetal,'steel',20,.82,PI/2);
 cyl(p,0,0,.045,.005,.003,ebony,'steel',16,1,PI/2);
 box(p,-.006,.002,.032,.022,.006,.007,ebony,'steel',0,0,.42);
 bar(p,V(.011,0,0),V(.043,-.007,.002),.006,edge,'steel',12);
 bar(p,V(.043,-.007,.002),BOLT_KNOB,.005,gunmetal,'steel',12);
 ell(p,BOLT_KNOB.x,BOLT_KNOB.y,BOLT_KNOB.z,.026,.027,.026,0x434445,'steel');
 bake(p,false);p.position.set(0,.025,-.158);return p
}
export function marksman(close=false){
 if(close){detailed??=build(true);return detailed.clone()}
 if(!standard){standard=build(false);standard.add(sniperBolt())}
 return standard.clone()
}
