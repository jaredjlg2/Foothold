import * as T from 'three';
import {rng,ground,clamp} from './sim.js';
export const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),col=c=>new T.Color(c);
export function group(parent,x=0,y=0,z=0){let o=new T.Group();parent?.add(o);o.position.set(x,y,z);return o}
export function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function noise(n,r){
 let a=Float32Array.from({length:n*n},()=>r()-.5);
 return (x,y)=>{
  let i=Math.floor(x*n),j=Math.floor(y*n),u=x*n-i,v=y*n-j;
  i=(i+n)%n;j=(j+n)%n;let ii=(i+1)%n,jj=(j+1)%n;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (1-v)*((1-u)*a[j*n+i]+u*a[j*n+ii])+v*((1-u)*a[jj*n+i]+u*a[jj*n+ii])
 }
}
export function texture(kind){
 let r=rng(48),t=canvas(384,384,(c,w,h)=>{
  let n=[4,8,16,32,64,128].map(k=>noise(k,r)),data=c.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let u=x/w,v=y/h,i=(x+w*y)*4;
   let f=n[0](u,v)*25+n[1](u,v)*23+n[2](u,v)*26+n[3](u,v)*22+n[4](u,v)*20+n[5](u,v)*27+(r()-.5)*60;
   if(kind==='wood')f=f*.55+n[4](u*.13+.1,v)*45+Math.sin(v*480+3*n[0](u,v))*9;
   if(kind==='steel')f=f*.46+12;
   if(kind==='cloth')f=f*.44+((x+y)%2)*11;
   let l=(kind==='steel'?224:211)+f;data.data[i]=data.data[i+1]=data.data[i+2]=l;data.data[i+3]=255
  }
  c.putImageData(data,0,0);
  if(kind==='brick'||kind==='tile'){
   let roof=kind==='tile',dy=roof?24:32,dx=roof?32:64;
   for(let y=0;y<h;y+=dy)for(let x=-(y/dy%2)*dx/2;x<w;x+=dx){
    c.fillStyle='rgba(30,28,22,'+r()*.28+')';c.fillRect(x,y,dx,dy);
    c.fillStyle='rgba(30,23,16,.52)';c.fillRect(x,y,roof?2:3,dy);c.fillRect(x,y,dx,3);
    c.fillStyle='rgba(255,245,221,.24)';c.fillRect(x+3,y+3,dx-4,2)
   }
  }else if(kind==='wood'){
   for(let i=0;i<320;i++){c.fillStyle='rgba(56,31,13,'+(r()*.22)+')';c.fillRect(w*r(),h*r(),w*r()*.43,r()*2.7)}
  }else for(let i=0;i<1800;i++){
   c.fillStyle=r()>.2?'rgba(18,18,12,.23)':'rgba(250,250,245,.38)';c.fillRect(r()*w,r()*h,r()*2.4,r()*3.3)
  }
 });
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export const mats={};
export function makeMats(){
 for(let kind of ['stone','wood','tile','brick','steel','cloth','body','plain','lamp']){
  let t=['body','plain','lamp'].includes(kind)?null:texture(kind);
  mats[kind]=kind==='lamp'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,map:t,roughness:kind==='steel'?.53:.93,metalness:kind==='steel'?.54:0,side:T.DoubleSide});
 }
}
const cubes=new T.BoxGeometry(),geos={};
function primitive(parent,g,x,y,z,w,h,d,color,m='body',rx=0,ry=0,rz=0){
 let a=new T.Mesh(g,mats[m]);a.userData.tint=color;a.userData.kind=m;
 a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz,'YXZ');parent.add(a);return a
}
export function box(p,x,y,z,w,h,d,c,m,rx,ry,rz){return primitive(p,cubes,x,y,z,w,h,d,c,m,rx,ry,rz)}
export function ell(p,x,y,z,w,h,d,c,m,rx,ry,rz){
 geos.ball??=new T.SphereGeometry(.5,10,7);
 return primitive(p,geos.ball,x,y,z,w,h,d,c,m,rx,ry,rz)
}
export function sack(p,x,y,z,w,h,d,c,m,rx,ry,rz){
 if(!geos.sand){
  const g=geos.sand=new T.SphereGeometry(.5,16,10),pos=g.attributes.position;
  const pinch=t=>.494*Math.sign(t)*Math.pow(Math.abs(2*t),.57);
  for(let i=0;i<pos.count;i++){
   const a=pos.getX(i),b=pos.getY(i),v=pos.getZ(i);
   const fold=Math.sin(a*34+v*27)*.026+.023*Math.sin(44*v+13*b);
   pos.setXYZ(i,pinch(a),pinch(b)*(.90-1.1*a*a)+fold,pinch(v)*(.93+.06*Math.cos(a*5)))
  }
  g.computeVertexNormals()
 }
 return primitive(p,geos.sand,x,y,z,w,h,d,c,'sack',rx,ry,rz)
}
export function rock(p,x,y,z,w,h,d,c,m,rx,ry,rz){
 geos.rock??=new T.IcosahedronGeometry(.57);
 return primitive(p,geos.rock,x,y,z,w,h,d,c,m,rx,ry,rz)
}
export function cyl(p,x,y,z,r,h,c,m='body',n=12,rt=1,rx=0,rz=0){
 let k=n+','+rt;geos[k]??=new T.CylinderGeometry(rt,1,1,n);
 return primitive(p,geos[k],x,y,z,r,h,r,c,m,rx,0,rz)
}
export function bar(p,a,b,r,c,m='body',n=7,rt=1){
 let d=b.clone().sub(a),o=cyl(p,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,d.length(),c,m,n,rt);
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
export function path(p,points,r,c,m='body',n=7){
 for(let i=1;i<points.length;i++)bar(p,V(...points[i-1]),V(...points[i]),r,c,m,n)
}
export function tri(p,pos,c,m){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.7,.85,1.4,0],2));g.computeVertexNormals();
 return primitive(p,g,0,0,0,1,1,1,c,m)
}
// Write each static material once. Keep the original vertex indices, hard
// edges and UV seams, including on rounded equipment and sandbags.
export function bake(p,cast=true){
 p.updateWorldMatrix(true,true);
 const inv=p.matrixWorld.clone().invert(),batches={};
 p.traverse(o=>{
  if(!o.isMesh||o.userData.tint===undefined)return;
  const g=o.geometry,kind=o.userData.kind;
  const b=batches[kind]??={list:[],vertices:0,count:0};
  b.vertices+=g.attributes.position.count;
  b.count+=g.index?.count??g.attributes.position.count;
  b.list.push(o)
 });
 const local=new T.Matrix4(),rotate=new T.Matrix3(),point=V(),normal=V();
 for(const [kind,b] of Object.entries(batches)){
  const n=b.vertices,geo=new T.BufferGeometry();
  const xyz=new Float32Array(n*3),colors=new Uint16Array(n*3),normals=new Int16Array(n*3),coords=new Float32Array(n*2);
  const idx=n>65534?new Uint32Array(b.count):new Uint16Array(b.count);
  let at=0,start=0;
  const factor=kind==='brick'?.56:kind==='tile'?.34:kind==='wood'?.7:.48;
  for(const o of b.list){
   const g=o.geometry,{position:a,normal:na,uv}=g.attributes,tint=col(o.userData.tint);
   local.multiplyMatrices(inv,o.matrixWorld);rotate.getNormalMatrix(local);
   for(let i=0;i<a.count;i++){
    const j=start+i,k=3*j;
    point.fromBufferAttribute(a,i).applyMatrix4(local).toArray(xyz,k);
    normal.fromBufferAttribute(na,i).applyNormalMatrix(rotate);
    normals[k]=Math.round(normal.x*32767);normals[k+1]=Math.round(normal.y*32767);normals[k+2]=Math.round(normal.z*32767);
    const t=65535*(!cast||kind==='lamp'?1:Math.min(1,.63+Math.max(0,point.y)*.38));
    colors[k]=Math.round(t*tint.r);colors[k+1]=Math.round(t*tint.g);colors[k+2]=Math.round(t*tint.b);
    let x=uv.getX(i),y=uv.getY(i);
    if(g===cubes&&mats[kind].map){
     const side=Math.floor(i/8);
     x*=Math.max(.13,(side===0?o.scale.z:o.scale.x)*factor);
     y*=Math.max(.13,(side===1?o.scale.z:o.scale.y)*factor)
    }else if(kind==='brick'&&a.count===3){x=point.x*factor;y=point.y*factor}
    coords[2*j]=x;coords[2*j+1]=y
   }
   if(g.index){
    const index=g.index.array;
    for(let i=0;i<index.length;i++)idx[at++]=start+index[i]
   }else for(let i=0;i<a.count;i++)idx[at++]=start+i;
   start+=a.count
  }
  geo.setIndex(new T.BufferAttribute(idx,1));
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  geo.setAttribute('uv',new T.BufferAttribute(coords,2));
  geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
  b.mesh=new T.Mesh(geo,mats[kind]);b.mesh.castShadow=cast&&kind!=='lamp';b.mesh.receiveShadow=true
 }
 p.clear();
 for(const b of Object.values(batches))p.add(b.mesh);
 return p
}
export function dispose(p){p.traverse(o=>{if(o.isMesh&&!o.userData.shared)o.geometry.dispose()});p.removeFromParent()}
export const blue=0x8ecaf0,rust=0xb64e37,olive=0x6b704f,metal=0x484943,iron=0x303336,coal=0x191c1c,wood=0x735039,canvasTan=0x8e8668,cloth=0x686344;
export const windTime={value:0};
export function flag(p,side,height=6){
 const g=group(p,0,height,0),kind='flag'+side;
 if(!mats[kind]){
  const map=canvas(256,128,c=>{
   c.fillStyle=['#436f99','#b63d2b','#d6a12b','#904cbc','#2e946c','#bf447e','#c1ad82'][side];c.fillRect(0,0,256,128);
   c.fillStyle='#eee1c3';c.fillRect(4,0,16,128);
   if(side<6){c.fillRect(99,54,82,20);c.fillRect(130,23,20,82)}
   c.strokeStyle='#432d234f';c.lineWidth=3;c.strokeRect(3,4,250,120)
  });
  const mat=mats[kind]=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  mat.onBeforeCompile=sh=>{
   sh.uniforms.windTime=windTime;
   sh.vertexShader='uniform float windTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>','float u=position.x*.5,t=windTime*4.+modelMatrix[3].x;',
    'float wave=sin(u*8.7-t+position.y*.65);',
    'transformed.z+=u*(.27*wave+.068*sin(21.*u-t*1.82));',
    'transformed.y+=u*(.075*wave-.19+.071*sin(u*5.+t*.53));'
   ].join('\n'))
  }
 }
 const geo=new T.PlaneGeometry(2,1.1,24,5).translate(1,-.55,0),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setZ(i,.053*Math.sin(pos.getX(i)*8+pos.getY(i))*pos.getX(i));
 geo.computeVertexNormals();primitive(g,geo,0,0,0,1,1,1,0xffffff,kind);
 return g
}
export function drum(p,x,y,z,c=0x525548){
 cyl(p,x,y+.47,z,.313,.94,c,'steel',12);
 for(let h of [.025,.31,.65,.92])cyl(p,x,y+h,z,.328,.034,iron,'steel');
 cyl(p,x+.14,y+.947,z,.046,.033,metal)
}
export function crate(p,x,y,z,l=1){
 box(p,x,y+.37*l,z,1.04*l,.74*l,.9*l,0x927957,'wood');
 for(let s of [-1,1]){
  box(p,x+s*.38*l,y+.37*l,z,.085*l,.77*l,.939*l,0x5d573c,'wood');
  box(p,x,y+.37*l,z+s*.46*l,1.07*l,.094*l,.045*l,0x54422e,'wood',0,0,.52)
 }
}
