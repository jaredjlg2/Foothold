import {trace,clamp,obscured,ZERO,REACH} from './sim.js';
import {aimAngles} from './combat.js';
import {OPTIC} from './marksman.js';
const tau=2*Math.PI;
function arc(c,x,y,r,col,width,a=0,b=tau){
 c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
const brass='#e5c78d';
export function glass(c,s,f,u,w,h){
 if(f.ads<.62)return;
 const t=clamp((f.ads-OPTIC.through)/(.915-OPTIC.through),0,1),open=t*t*(3-2*t);
 // Match the projected radius of the actual ocular at eye relief (60° arms camera).
 const x=w/2,y=h/2,entry=y*Math.sqrt(3)*OPTIC.radius/OPTIC.relief;
 // Dim the periphery as the eye meets the eyepiece. The 3D rifle and
 // optical reticle are never visible on top of one another.
 if(f.ads<OPTIC.through){
  const a=(f.ads-.62)/(OPTIC.through-.62);
  const edge=c.createRadialGradient(x,y,entry*.91,x,y,entry*(2.6-1.42*a));
  edge.addColorStop(0,'#090a0900');edge.addColorStop(1,'#090a09');
  c.save();c.globalAlpha=a*a;c.fillStyle=edge;c.fillRect(0,0,w,h);c.restore();
  return
 }
 const r=entry+(.875*Math.min(x,y)-entry)*open,scale=r/326;
 if(!f.scopeRead||(f.boltAge>.45&&f.scopeRead.until<f.clock)){
  const hit=trace(s,u,...aimAngles(f,u),REACH);
  f.scopeRead={until:f.clock+.095,d:obscured(s,u,hit)?'—':hit.d>=REACH?REACH+'+':Math.round(hit.d)}
 }
 c.save();c.translate(x,y);
 // Darkened exit pupil, lens coating, blued steel and knurling surround a
 // single world render. Keep the optic axis on the ballistic sight line.
 c.fillStyle='#090a09';c.beginPath();c.rect(-x,-y,w,h);c.moveTo(r,0);c.arc(0,0,r,0,tau);c.fill('evenodd');
 const metal=c.createLinearGradient(-r,-r,r,r);
 for(const [p,v] of [[0,'#15191c'],[.18,'#88857b'],[.27,'#363632'],[.48,'#17191a'],[.83,'#403e39'],[1,'#171917']])metal.addColorStop(p,v);
 arc(c,0,0,r+9*scale,metal,18*scale);
 c.setLineDash([1.1,2.6]);arc(c,0,0,r+18*scale,'#171816',5*scale);c.setLineDash([]);
 arc(c,0,0,r+7*scale,'#111314',6*scale);
 arc(c,0,0,r+3*scale,'#b2a88e',.8*scale,.73,2.5);
 arc(c,0,0,r+4*scale,'#d5d2be',1*scale,3.42,4.51);
 arc(c,0,0,r+1,'#080909',4);
 c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip();
 const dark=c.createRadialGradient(0,0,r*.52,clamp(f.swayX*500,-14,14),-r*.012,r);
 dark.addColorStop(0,'#00000000');dark.addColorStop(.60,'#0d140c0b');dark.addColorStop(.89,'#1c22195c');dark.addColorStop(.977,'#0c120eb0');dark.addColorStop(1,'#030709ef');
 c.fillStyle=dark;c.fillRect(-r,-r,2*r,2*r);
 if(t<.42){
  c.fillStyle='rgba(14,24,29,'+(.63*(1-t/.42))+')';c.fillRect(-r,-r,2*r,2*r)
 }
 arc(c,0,0,r-3*scale,'#c1ecdd45',1.5*scale,3.22,4.64);
 c.globalAlpha=clamp(open*2.7,0,1);
 const ink='#10120f',hair=Math.max(.93,scale*1.04);
 c.fillStyle=ink;
 const rect=(a,b,w,h)=>c.fillRect(a,b,w,h);
 rect(-r,-hair*.5,2*r,hair);rect(-hair*.5,-r,hair,2*r);
 const tick=r*.058;
 for(let i=1;i<=8;i++){
  const len=(i%2===0?4.3:2.35)*scale;
  for(let k of [-1,1])rect(tick*i*k-hair*.5,-len,hair,len*2);
  rect(-len,tick*i-hair*.5,2*len,hair)
 }
 for(const k of [-1,1]){
  c.beginPath();c.moveTo(k*r*.495,0);c.lineTo(k*r*.546,-scale*3.2);c.lineTo(k*r,-scale*3.2);
  c.lineTo(k*r,scale*3.2);c.lineTo(k*r*.546,scale*3.2);c.closePath();c.fill()
 }
 rect(-3*scale,r*.535,6*scale,r*.5);
 // Sight settings and the remaining breath sit on the inner lip.
 c.restore();
 c.globalAlpha=open;
 const a=clamp(u.air??1,0,1);
 arc(c,0,0,r+7*scale,'#242521',3.1,1.23,1.912);
 if(a>0)arc(c,0,0,r+7*scale,u.recover>0?'#d58d64':f.steady?'#c1d7b8':brass,3.1,1.571-.341*a,1.571+.341*a);
 const side=Math.min(x-76,r+Math.max(80,(x-r)*.42)),sz=clamp(scale*13,11,15);
 c.textAlign='center';c.textBaseline='middle';
 const text=(t,y,col,size,bold)=>{c.fillStyle=col;c.font=(bold?'600 ':'')+size+'px Bahnschrift, Arial';c.fillText(t,side,y)};
 if(x-r>164){
  text('WHEEL   /   −  +',-81,brass,sz,true);
  text(f.zoom+'×   /   '+ZERO+' M ZERO',-49,'#b5b1a2',sz,true);
  text(f.scopeRead.d+' m',-19,'#ece4ce',sz*1.8,true);
  text(u.recover>0?'RECOVERING':f.steady?'BREATH HELD':u.moving?'STOP TO STEADY':'SHIFT   STEADY',22,f.steady?'#c1d7b8':brass,sz,true);
  text(u.radioAt>s.t?'RADIO   '+Math.ceil(u.radioAt-s.t)+' s':'V   SPOT',45,'#bab8ae',sz,true)
 }else{
  c.fillStyle=brass;c.font='bold '+sz+'px Arial';
  c.fillText(f.zoom+'×  ·  '+f.scopeRead.d+' m',0,-r-32*scale)
 }
 c.restore()
}
export function markers(c,s,v,u,scoped){
 for(const mark of s.intel[0]){
  const remain=mark.until-s.t;
  if(remain<=0||scoped&&mark.shot)continue;
  const p=v.project(mark.x,mark.y+.49,mark.z);
  if(!p.ok)continue;
  if(scoped&&Math.hypot(p.x-innerWidth/2,p.y-innerHeight/2)>innerHeight*.4)continue;
  if(u&&Math.hypot(u.x-mark.x,u.z-mark.z)<3)continue;
  const color=mark.shot?'#ff9a79':brass;
  c.save();c.translate(p.x,p.y-(u?14:37));c.globalAlpha=Math.min(1,remain);
  c.shadowColor='black';c.shadowBlur=3;c.lineWidth=1.8;c.strokeStyle=color;
  c.beginPath();c.moveTo(-6,-6);c.lineTo(0,0);c.lineTo(6,-6);c.stroke();
  c.fillStyle=color;c.font='bold 11px Bahnschrift, Arial';c.textAlign='center';
  c.fillText((mark.shot?'SNIPER FIRE':mark.kind==='tank'?'ARMOR':mark.kind==='sniper'?'SNIPER':'CONTACT')+'  '+Math.ceil(remain)+'s',0,-11);
  c.restore()
 }
}
