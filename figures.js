import * as T from 'three';
import {group,box,bar,ell,cyl,bake,V,PI,metal,iron} from './mesh.js';
import {uniformFinish,kitFinish} from './finish.js';
import {clamp} from './sim.js';
const sides=[-1,1];
// Adjust the existing arm vertices before generating the seven movement poses.
// Hands and sleeves move as one. The head and the chest keep their original axes.
export function setGrip(mesh){
 const attr=mesh.geometry.attributes.position;
 const name=mesh.material.name;
 if(!['Skin','Cloth','TanPlastic'].includes(name))return;
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
  if(y>=1.47||y<1.15||z>-.09)continue;
  const support=z<-.345||x<0;
  if(!support&&x<.091)continue;
  let reach=clamp((-z-(support?.192:.109))/(support?.237:.17),0,1);
  if(name==='Cloth'&&!support)reach*=clamp((x-.21)/.11,0,1);
  if(support)attr.setXYZ(i,x+reach*.126,y+reach*.039,z-reach*.144);
  else attr.setXYZ(i,x-reach*.067,y+reach*.051,z-reach*.056)
 }
 attr.needsUpdate=true
}
const bodies=[];
export function infantryBody(art,side){
 if(!bodies[side]){
  // Both armies use the detailed textured faces, boots and cloth normals.
  const body=bodies[side]=art.ranger.clone();
  body.traverse(m=>{if(m.isMesh)uniformFinish(m,side)})
 }
 return bodies[side].clone()
}
export function fieldKit(root,side,kind){
 const p=group(root),strap=side?0x493c2b:0x72654a,cloth=side?0x565b58:0x72694a,flap=side?0x696e65:0x887c56;
 // Shoulder yoke and the chest harness.
 for(let k of sides){
  let last=V(k*.142,1.095,.17);
  for(let [x,y,z] of [[.164,1.43,.121],[.162,1.521,.032],[.157,1.506,-.091],[.137,1.385,-.162],[.106,1.13,-.199]]){
   const end=V(x*k,y,z),d=end.clone().sub(last),middle=end.clone().lerp(last,.5);
   const band=box(p,...middle.toArray(),.046,d.length()+.017,.018,strap,'cloth');
   band.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());last=end
  }
  box(p,k*.126,1.294,-.186,.053,.034,.014,0x827659,'steel');
  box(p,k*.126,1.295,-.197,.038,.019,.008,strap,'cloth');
  const bags=group(p,k*.114,1.106,-.179);bags.rotation.y=-k*.37;
  for(let n of [-1,0,1]){
   const x=n*.063;
   box(bags,x,0,0,.059,.126,.063,cloth,'cloth');
   box(bags,x,.039,-.024,.061,.058,.035,flap,'cloth',.078);
   cyl(bags,x,.025,-.044,.006,.007,0x938058,'steel',7,1,PI/2)
  }
 }
 // Soft knapsack, bedroll, compression straps, buckles and canteen.
 box(p,0,1.267,.205,.316,.302,.147,cloth,'cloth');
 ell(p,0,1.271,.211,.371,.363,.209,cloth,'cloth');
 ell(p,0,1.363,.24,.389,.18,.191,flap,'cloth');
 box(p,0,1.355,.29,.33,.091,.068,flap,'cloth');
 for(const k of sides){
  box(p,k*.101,1.257,.312,.028,.246,.018,0x463625,'cloth');
  box(p,k*.101,1.353,.325,.028,.135,.019,0x503e2d,'cloth',-.07);
  box(p,k*.101,1.293,.341,.038,.037,.009,0xaa9771,'steel');
  box(p,k*.101,1.294,.347,.024,.022,.007,0x43341f,'cloth');
  box(p,k*.101,1.23,.33,.025,.078,.009,0x654932,'cloth',.135)
 }
 cyl(p,0,1.069,.231,.063,.387,0x6b644e,'cloth',16,1,0,PI/2);
 for(const k of sides){
  cyl(p,k*.124,1.069,.231,.067,.032,0x473525,'cloth',12,1,0,PI/2);
  for(let j=0;j<3;j++)cyl(p,k*(.194+j*.002),1.069,.231,.054-.015*j,.005,j===1?0x877658:0x4a4432,'cloth',12,1,0,PI/2)
 }
 ell(p,-.199,1.011,.092,.099,.18,.142,0x646045,'cloth',-.18);
 cyl(p,-.199,1.111,.077,.028,.03,iron,'steel',10);
 // Field equipment follows the pack and folds with the torso.
 if(kind==='engineer'){
  box(p,0,1.28,.355,.41,.35,.15,0x805e39,'wood');
  for(const k of [-1,1])box(p,k*.14,1.28,.438,.038,.36,.02,iron,'steel');
  box(p,.05,1.31,.473,.044,.67,.04,0x8c6538,'wood',0,0,-.62);
  box(p,.23,1.55,.47,.25,.09,.08,iron,'steel',0,0,-.62)
 }else if(kind==='mg'){
  box(p,0,1.24,.36,.41,.37,.16,0x494f32,'steel');
  for(let i=-4;i<=4;i++)cyl(p,i*.04,1.29,.46,.017,.14,0xb38b47,'steel',7)
 }else if(kind==='assault'){
  box(p,0,1.265,.36,.28,.32,.09,0x454b36,'steel');
  cyl(p,-.09,1.63,.36,.006,.47,0x302f27,'steel',5);
  for(let i=0;i<5;i++)box(p,0,1.29+i*.019,.411,.19,.01,.012,0x24251c)
 }else if(kind==='sniper'){
  cyl(p,.19,1.27,.286,.051,.51,0x564838,'cloth',10);
  for(const y of [1.12,1.41])cyl(p,.19,y,.286,.055,.037,iron,'steel',10)
 }else if(kind==='rifle'){
  box(p,0,1.246,.356,.048,.41,.043,0x85643f,'wood',0,0,.39);
  box(p,.07,1.398,.357,.148,.165,.032,0x4b5140,'steel',0,0,-.39)
 }
 if(kind==='rocket')for(let k of sides)cyl(p,k*.13,1.22,.363,.046,.63,0x65674d,'steel',10);
 bake(p);for(let m of p.children)if(!m.material.metalness)kitFinish(m);
 return p
}

// At the distance where a vertex cluster is smaller than a pixel, reuse the
// attribute buffers with a cheaper index buffer. Pose deltas stay synchronized.
const shared=new WeakMap();
function reduced(g,step){
 if(!g.index||g.index.count<900)return g;
 if(shared.has(g))return shared.get(g);
 const a=g.attributes.position,v=g.index.array,cells=new Map(),map=new Uint32Array(a.count),idx=[];
 for(let i=0;i<a.count;i++){
  const key=Math.round(a.getX(i)/step)+2048*(Math.round(a.getY(i)/step)+2048*Math.round(a.getZ(i)/step));
  if(!cells.has(key))cells.set(key,i);
  map[i]=cells.get(key)
 }
 for(let i=0;i<v.length;i+=3){
  const x=map[v[i]],y=map[v[i+1]],z=map[v[i+2]];
  if(x!==y&&x!==z&&y!==z)idx.push(x,y,z)
 }
 if(idx.length<12)return g;
 const out=new T.BufferGeometry();
 for(const name in g.attributes)out.setAttribute(name,g.attributes[name]);
 out.morphAttributes=g.morphAttributes;out.morphTargetsRelative=g.morphTargetsRelative;out.setIndex(idx);
 if(!g.boundingSphere)g.computeBoundingSphere();out.boundingSphere=g.boundingSphere;
 shared.set(g,out);return out
}
export function detailLevels(p,tank){
 const levels=[];
 for(const [j,part] of p.children.entries()){
  part.traverse(m=>{
   if(!m.isMesh)return;
   const full=m.geometry,small=reduced(full,tank?.064:j===0?.027:.013);
   if(full!==small)levels.push({m,full,small})
  })
 }
 let last=false;
 return (distance,zoom,light)=>{
  const limit=(tank?54:26)*(light?.81:1)*zoom;
  const low=distance>limit+(last?-2:2);
  if(last===low)return;
  for(const {m,full,small} of levels)m.geometry=low?small:full;
  last=low
 }
}
