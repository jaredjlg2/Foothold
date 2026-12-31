import {loadCount,seats} from './transport.js';
const payload=a=>a.kind==='transport'?loadCount(a)+'/'+seats+' aboard':a.ammo+' rounds';
import {army,dist,eye,sight,spec} from './sim.js';
import {feet} from './ridge-physics.js';

export const SWITCH_RANGE=45;
export const inRange=(u,a)=>dist(u,a)<=SWITCH_RANGE;
// Orders still reach distant squadmates. Possession stays local.
export function squadmates(s,u){
 return army(s,u.side).filter(a=>a!==u&&!a.pilot&&(!s.squadIds||s.squadIds.has(a.id))).sort((a,b)=>dist(u,a)-dist(u,b)||a.id-b.id)
}
export function roster(s,u){
 return squadmates(s,u).filter(a=>inRange(u,a))
}
// Stable ID order keeps movement from changing the next unit mid-cycle.
export function nextSquadmate(list,u){
 const sorted=[...list].sort((a,b)=>a.id-b.id);
 return sorted.find(a=>a.id>u.id)||sorted[0]
}
export function nearby(list,u,visited=[]){
 const troops=list.filter(a=>inRange(u,a));
 return troops.find(a=>!visited.includes(a.id))||troops[0]
}
export function target(s,u,v){
 let best=null,score=Infinity;
 for(const a of roster(s,u)){
  const y=feet(s,a),h=eye(a),top=v.project(a.x,y+h,a.z),base=v.project(a.x,y,a.z);
  if(!top.ok&&!base.ok)continue;
  const size=Math.abs(base.y-top.y),r=Math.max(12,size*(a.kind==='tank'?.7:.24));
  const dx=top.x-innerWidth/2,dy=Math.max(0,top.y-innerHeight/2,innerHeight/2-base.y);
  const delta=Math.hypot(dx,dy);
  if(delta<=r&&delta<score&&sight(s,u,a)){
   score=delta;best={a,x:top.x,y:top.y,r,size}
  }
 }
 return best
}
export function page(w){
 const start=Math.floor(Math.max(0,w.index)/8)*8;
 return w.list.slice(start,start+8)
}
const scaleFactor=()=>Math.min(1.25,innerWidth/710,innerHeight/665);
export function scrollRoster(w,delta,now){
 const n=w.list.length;
 w.index=w.index<0?(delta>0?0:n-1):(w.index+Math.sign(delta)+n)%n;
 w.time=now-200;w.x=w.y=0;
}
export function steerRoster(w,dx,dy){
 w.x+=dx;w.y+=dy;
 const len=Math.hypot(w.x,w.y),n=page(w).length;
 if(len>84){w.x*=84/len;w.y*=84/len}
 if(len<16)return;
 w.index=Math.floor(Math.max(0,w.index)/8)*8+(Math.round(Math.atan2(w.x,-w.y)*n/(2*Math.PI))+n)%n
}
const hp=a=>Math.ceil(100*a.hp/a.max)+'%';
export function hint(c,t){
 const {a,x,y,r,size}=t;
 c.save();c.strokeStyle='#81dcff';c.lineWidth=2;
 c.strokeRect(x-r,y-r*.4,r*2,size+r*.5);
 const px=Math.max(116,Math.min(innerWidth-116,x)),py=Math.max(24,y-r*.4-20);
 c.fillStyle='#0c1922ed';c.fillRect(px-112,py-14,224,28);
 c.fillStyle='#a7e6ff';c.font='bold 14px Arial';c.textAlign='center';
 c.fillText('Q   '+spec[a.kind].name+'   '+hp(a)+'   ·   '+payload(a),px,py+5);
 c.restore()
}
export function drawRoster(c,w,u){
 c.save();c.fillStyle='#071214a8';c.fillRect(0,0,innerWidth,innerHeight);
 const visible=page(w),n=visible.length,scale=scaleFactor();
 c.translate(innerWidth/2,innerHeight/2);c.scale(scale,scale);
 c.textAlign='center';c.textBaseline='middle';
 function label(text,y,color,size=14){
  c.font='bold '+size+'px Bahnschrift, Arial';c.fillStyle=color;c.fillText(text,0,y)
 }
 const a=w.list[w.index];
 c.fillStyle='#101c1ef5';c.beginPath();c.arc(0,0,134,0,2*Math.PI);c.fill();
 label((w.squad>=0?'SQUAD '+(w.squad+1)+'   ·   ':'TAKE CONTROL  ')+(Math.floor(Math.max(0,w.index)/8)+1)+' / '+Math.ceil(w.list.length/8),-75,'#e4c382',14);
 label(a?spec[a.kind].name:'Select a unit',-37,'#fff9e7',23);
 label(a?spec[a.kind].gun:'Move mouse or scroll',-9,'#bce4ef');
 label(a?hp(a)+' HP   ·   '+payload(a)+'   ·   '+Math.round(dist(a,u))+' m':'',16,'#e2eadb');
 label(a?'Release Q to switch':'Release Q to cancel',61,'#f4ddaa');
 label('Scroll roster · RMB cancels',84,'#b4c5c5',12);
 for(let i=0;i<n;i++){
  const b=visible[i],angle=i*2*Math.PI/n,sel=b===a;
  c.save();c.rotate(angle);c.beginPath();c.arc(0,0,216,-Math.PI/2-Math.PI/n+.009,-Math.PI/2+Math.PI/n-.009);
  c.strokeStyle=sel?'#e8cb8b':'#17262af5';c.lineWidth=144;c.stroke();
  c.translate(0,-216);c.rotate(-angle);
  const ink=sel?'#172428':'#f8f3de';
  label(spec[b.kind].name,-20,ink,14);
  label('#'+b.id+'   '+Math.round(dist(u,b))+' m',1,sel?ink:'#adccda',12);
  label(hp(b)+'   ·   '+b.ammo,21,sel?ink:'#b3dcbb',12);
  c.restore()
 }
 c.restore()
}
