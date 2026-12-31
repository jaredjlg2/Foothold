import {paintFields} from './waterways.js';
import {crossings,bridgeHalf} from './theaters.js';
import {colors as team} from './six.js';
import {fieldScale} from './maporders.js';
// The field and command maps use the same world coordinates and cached terrain.
import {ridgeRoads,trenchBays,houses} from './ridge.js';
import {roads,bridges,RIVER,CAP} from './front.js';
import {clamp,dist,heading,sight,spec,REACH} from './sim.js';
const tau=2*Math.PI, navy='#121c1e',gold='#ffce72',aqua='#80ffd1',ivory='#fff7df';
const side=k=>k<0?'#f4e4b8':team[k];
export const ranges=[35,60,100];
const sniperRanges=[60,spec.sniper.range,REACH];
export function relative(p,at,angle,scale=1){
 const x=p.x-at.x,z=p.z-at.z,c=Math.cos(angle),d=Math.sin(angle);
 return {x:(c*x+d*z)*scale,y:(c*z-d*x)*scale}
}
export function bearing(angle){return String((Math.round(angle*360/tau)%360+360)%360).padStart(3,'0')+'°'}
export function contacts(s,u,known,yaw,halfFov,scoped=false){
 const observers=s.men.filter(a=>a!==u&&!a.side&&a.hp>0&&a.aim?.side>0);
 for(let a of s.men){
  if(!a.side)continue;
  if(a.hp<=0){known.delete(a.id);continue}
  let seen=dist(u,a)<=(u.kind==='tank'?90:u.kind==='sniper'?(scoped?REACH:spec.sniper.range):65)&&Math.cos(heading(u,a)-yaw)>=Math.cos(halfFov)&&sight(s,u,a);
  if(seen||observers.some(b=>b.aim===a&&sight(s,b,a)))
   known.set(a.id,{x:a.x,z:a.z,kind:a.kind,side:a.side,id:a.id,time:s.t})
 }
 // Keep a snapshot, never a live reference to an unseen unit.
 for(let [id,p] of known)if(s.t-p.time>=3||!s.men.some(a=>a.id===id&&a.hp>0))known.delete(id)
}
function disc(c,x,y,r,fill,edge,width=1){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function path(c,points,color,w=1,fill=null){
 c.beginPath();for(let p of points)c.lineTo(...p);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
}
function word(c,text,x,y,size,col){
 c.fillStyle=col;c.font='700 '+size+'px Bahnschrift, Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+.5)
}
const charts=new WeakMap();
export function chart(s){
 if(charts.has(s.props))return charts.get(s.props);
 const {X,Z}=s;
 const pixels=s.ffa?2:4;
 const page=document.createElement('canvas');page.width=pixels*2*X;page.height=pixels*2*Z;
 let c=page.getContext('2d');c.scale(pixels,pixels);c.translate(X,Z);
 c.fillStyle='#696851';c.fillRect(-X,-Z,2*X,2*Z);
 c.lineCap='round';c.lineJoin='round';
 paintFields(c,s,true);
 for(let o of s.props)if(o.kind==='tree'){
  disc(c,o.x,o.z,3.9,'#3d5037ac');
  disc(c,o.x+.4,o.z-.5,2.45,'#35462f8a','#b4b98233',.24)
 }
 for(let [w,...p] of (s.roads??(s.ridge?ridgeRoads:roads))){path(c,p,'#423e3599',w+.95);path(c,p,'#b7aa82',w);path(c,p,'#655d465a',.38)}
 if(s.ridge){
  for(let d=0;d<5;d++){
   c.beginPath();c.roundRect(-42-d*7,-54-d*10,84+d*14,108+d*20,12+d*7);
   c.fillStyle='#deb77213';c.fill();c.strokeStyle='#e6c89751';c.lineWidth=.52;c.stroke()
  }
  for(const {x,z} of trenchBays){c.fillStyle='#e1c38e';c.fillRect(x-2.5,z-2.5,5,5)}
  for(const {x,z,ramp,step} of trenchBays){
   c.fillStyle=ramp?(step?'#866a41':'#cbac77'):'#372b20';c.fillRect(x-2,z-2,4.08,4.08)
  }
  for(const h of houses){
   c.fillStyle='#857364';c.fillRect(h.x-6,h.z-6,12,12);
   c.fillStyle='#d2b98b';for(let i=-2;i<3;i++)c.fillRect(h.x+4.5*h.sign-1,h.z+1.25*i,2,.7)
  }
 }else if(s.map==='canal'){
  path(c,[[-X,0],[X,0]],'#354443',23);path(c,[[-X,0],[X,0]],'#55879b',20);
  for(const x of crossings)path(c,[[x,-12],[x,12]],'#d0b68c',2*bridgeHalf(x))
 }else if(!s.large){
 path(c,[[RIVER,-Z],[RIVER,Z]],'#364c4a',12.8);path(c,[[RIVER,-Z],[RIVER,Z]],'#54889b',10.4);
 for(let z of bridges){
  path(c,[[RIVER-7,z],[RIVER+7,z]],'#453b2b',13.9);
  path(c,[[RIVER-7,z],[RIVER+7,z]],'#c5af81',12.2)
 }
 for(let x of [-18,-13]){
  let ends=[[x,-Z],[x,Z]];
  c.setLineDash([.39,1.3]);path(c,ends,'#382f25',3);c.setLineDash([]);
  for(let d of [-.92,.92])path(c,[[x+d,-Z],[x+d,Z]],'#3c382f',.49)
 }
 }
 for(let o of s.props){
  if(o.air||o.routeOnly||o.kind==='revet'||o.kind==='stair'||o.door)continue;
  if(o.kind==='river'||o.kind==='tree')continue;
  let box=[o.x-o.w/2,o.z-o.d/2,o.w,o.d],low=o.h<1.5;
  c.fillStyle=o.kind==='hedge'?'#303f2c':low?'#d3c39a':o.kind==='freight'?'#654330':'#363933';
  c.fillRect(...box);c.strokeStyle=low?'#342f27':'#c5b38a94';c.lineWidth=.4;c.strokeRect(...box)
 }
 if(s.ridge){
  for(const o of s.props)if(o.kind==='roof'){
   c.fillStyle='#25241e';c.fillRect(o.x-4.5,o.z-3.5,9,7);
   c.font='bold 4px Arial';c.textAlign='center';c.fillStyle='#ffd999';c.fillText('MG',o.x,o.z+1.4)
  }
 }
 for(let i=-Math.floor(Z/20)*20;i<=Z;i+=20){
  path(c,[[i,-Z],[i,Z]],'#f5e6c038',.31);path(c,[[-X,i],[X,i]],'#f5e6c038',.31)
 }
 c.strokeStyle='#e2d6b2';c.lineWidth=1.4;c.strokeRect(-X,-Z,2*X,2*Z);
 charts.set(s.props,page);return page
}
function diamond(c,x,y,r,ink,fill=navy,width=1.6){
 path(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],ink,width,fill)
}
function unit(c,p,a,col,k){
 let {x,y}=p,r=3.7*k;
 if(a.kind==='tank'){
  c.fillStyle=col;c.strokeStyle=navy;c.lineWidth=1.5;
  c.fillRect(x-r*1.5,y-r,3*r,2*r);c.strokeRect(x-r*1.5,y-r,3*r,2*r);
  disc(c,x,y,r*.44,navy)
 }else if(a.side)diamond(c,x,y,r*1.33,navy,col,1.25);
 else if(a.kind==='sniper'){disc(c,x,y,r*1.4,navy,col,1.55);disc(c,x,y,r*.48,col)}
 else disc(c,x,y,r,col,navy,1.35)
}
function player(c,x,y,angle,s){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
 path(c,[[0,-11],[8.3,8],[0,4.7],[-8.3,8]],'#111b19',2.25,ivory);c.restore()
}
function compass(c,yaw){
 disc(c,0,0,110,null,'#111b1b',13);
 disc(c,0,0,104,null,'#e8debbab',1.5);
 disc(c,0,0,116,null,'#b9b49b8c',1);
 for(let i=0;i<72;i++){
  let a=i*tau/72-yaw,dx=Math.sin(a),dy=-Math.cos(a);
  if(i%18===0){
   word(c,'NESW'[i/18],110*dx,110*dy,12,i?'#dedcca':'#ffac8a')
  }else path(c,[[dx*105.5,dy*105.5],[dx*(i%3?108:112),dy*(i%3?108:112)]],i%3?'#bfb5a188':'#e3d8bbaa',1.1)
 }
 path(c,[[-4,-119],[4,-119],[0,-114]],null,0,gold)
}
// In a crowded capture zone, put the lettering off to one side and keep a leader line.
export function badgePosition(anchor,r,occupied,wide){
 let fits=p=>(wide||Math.hypot(p.x,p.y)<92)&&occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=r+q.r+1);
 if(fits(anchor))return anchor;
 for(let offset of [16,23,30,38])for(let i=0;i<12;i++){
  let p={x:anchor.x+Math.cos(i*tau/12)*offset,y:anchor.y+Math.sin(i*tau/12)*offset};
  if(fits(p))return p
 }
 return anchor
}
function badge(c,p,b,time){
 let {x,y}=b,r=p.aux?7.5:10,col=side(p.owner);
 if(p.contested)disc(c,x,y,r+3,null,'rgba(255,165,99,'+(.64+.34*Math.sin(time*6))+')',2.4);
 disc(c,x,y,r,'#142022',col,1.5);word(c,p.code,x,y,p.aux?10:13,col)
}
export class FieldMap{
 constructor(el){
  this.el=el;this.canvas=el.querySelector('canvas');this.c=this.canvas.getContext('2d');
  this.reset()
 }
 reset(){
  this.level=1;this.overview=false;this.known=new Map();this.next=0;this.last=-1;this.resize()
 }
 resize(){
  this.el.classList.toggle('expanded',this.overview);
  this.canvas.width=this.overview?600:480;this.canvas.height=this.overview?700:480;
  this.el.dataset.range=this.overview?'all':ranges[this.level];
  this.el.querySelector('.mode').textContent=this.overview?'Local':'Orders';
  this.last=-1
 }
 zoom(direction){
  let prev=this.level;
  this.level=clamp(this.level+Math.sign(direction),0,ranges.length-1);
  if(this.overview||prev!==this.level){this.overview=false;this.resize()}
 }
 toggle(){this.overview=!this.overview;this.resize()}
 paint(s,u,f,yaw,halfFov){
  const {X,Z}=s;
  const wide=this.overview,range=(u.kind==='sniper'?sniperRanges:ranges)[this.level],c=this.c;
  if(this.who!==u){this.next=0;this.last=-1;this.who=u}
  if(s.t>=this.next){contacts(s,u,this.known,yaw,halfFov,f.ads>.9);this.next=s.t+.19}
  if(!this.overview&&s.t-this.last<.032&&Math.abs(yaw-this.yaw)<.009&&this.cmd===s.lead.last&&Math.abs(f.ads-this.ads)<.07)return;
  this.last=s.t;this.yaw=yaw;this.cmd=s.lead.last;this.ads=f.ads;
  const w=wide?300:240,h=wide?350:240,scale=wide?fieldScale(s):104/range,angle=wide?0:yaw,center=wide?{x:0,z:0}:u;
  const pos=p=>relative(p,center,angle,scale),inside=(p,margin=0)=>wide||Math.hypot(p.x,p.y)<104-margin;
  let self=pos(u);
  let readout=this.el.querySelector('.range'),val=wide?'N  ↑':range+' m  ·  '+bearing(yaw);
  if(readout.textContent!==val)readout.textContent=val;
  this.el.classList.toggle('aiming',f.ads>.64);
  c.setTransform(2,0,0,2,w,h);c.clearRect(-w/2,-h/2,w,h);
  c.lineJoin='round';c.lineCap='round';c.save();
  if(!wide){c.beginPath();c.arc(0,0,105,0,tau);c.clip()}
  c.fillStyle='#1b2624';c.fillRect(-w/2,-h/2,w,h);
  c.save();c.rotate(-angle);c.scale(scale,scale);c.translate(-center.x,-center.z);
  c.drawImage(chart(s),-X,-Z,2*X,2*Z);c.restore();
  c.fillStyle='#141e227c';c.fillRect(-w/2,-h/2,w,h);
  if(!wide){
   c.setLineDash([2,4]);disc(c,0,0,52,null,'#fff1ce69',1);c.setLineDash([])
  }
  for(let b of s.bases){
   if(b.hp<=0)continue;
   let p=pos(b);if(!inside(p,-14))continue;
   c.save();c.translate(p.x,p.y);c.rotate(-angle);
   let bw=Math.max(5,b.w*scale),bh=Math.max(4,b.d*scale);
   c.fillStyle=team[b.side]+'88';c.fillRect(-bw/2,-bh/2,bw,bh);
   c.strokeStyle=team[b.side];c.lineWidth=1.25;c.strokeRect(-bw/2,-bh/2,bw,bh);
   c.restore();
   if(b.kind==='hq')word(c,'HQ',p.x,p.y-(wide?12:bh/2+8),12,team[b.side])
  }
  c.save();c.translate(self.x,self.y);c.rotate(yaw-angle);
  let cone=wide?38:99,g=c.createRadialGradient(0,0,0,0,0,cone);
  g.addColorStop(0,'#fff2b579');g.addColorStop(1,'#ffeba610');
  c.beginPath();c.moveTo(0,0);c.arc(0,0,cone,-tau/4-halfFov,-tau/4+halfFov);c.closePath();c.fillStyle=g;c.fill();
  for(let sign of [-1,1])path(c,[[0,0],[cone*sign*Math.sin(halfFov),-cone*Math.cos(halfFov)]],'#f3e3a87d',1);
  c.restore();
  for(let a of s.smokes){let p=pos(a);disc(c,p.x,p.y,a.r*scale,'#d6dddc52','#f0eee49c')}
  for(let g of s.shells){
   let p=pos(g);disc(c,p.x,p.y,Math.max(3.5,6*scale),'#faba4026','#ffbd6a',1.35)
  }
  let last=s.lead.last;
  if(last?.leader===u&&last.id!=='hold'&&last.id!=='follow'){
   let live=last.team.filter(a=>a.hp>0&&a.task?.serial===last.serial&&a.task.role!=='guard');
   for(let a of live){
    if(!a.order||a.order.target)continue;
    let p=pos(a),q=pos(a.order);c.setLineDash([3,3]);path(c,[[p.x,p.y],[q.x,q.y]],'#93edddbf',1.2);c.setLineDash([]);
    diamond(c,q.x,q.y,3.1,aqua,navy,1.2)
   }
   if(live.length&&last.id!=='cover'){
    let mark=live.find(a=>a.task.role==='support')?.task.mark||last.mark;
    let p=pos(mark);diamond(c,p.x,p.y,9,gold,'#ffcb5733',2)
   }
  }
  for(let p of s.points){
   let q=pos(p);
   if(!p.aux&&inside(q,-10))disc(c,q.x,q.y,CAP*scale,side(p.owner)+'21',side(p.owner)+'94',1)
  }
  const size=wide?1.1:1,occupied=[{...self,r:11}];
  if(wide){this.orders.layout(s,u,pos);this.orders.paths(c,pos)}
  for(let a of s.men){
   if(a===u||a.side||a.hp<=0)continue;
   let p=wide?this.orders.symbols.find(o=>o.a===a)?.p||pos(a):pos(a);if(!inside(p))continue;
   let squad=a.task?.leader===u;
   if(!wide&&Math.hypot(p.x,p.y)<13){
    let k=13/Math.max(.001,Math.hypot(p.x,p.y));p.x*=k;p.y*=k
   }
   occupied.push({...p,r:a.kind==='tank'?6:4});
   unit(c,p,a,a.pilot?'#ffcd7b':squad?aqua:team[0],size*(squad?1.19:1));
   if(a.pilot){c.save();c.font='bold 10px Arial';c.fillStyle='#ffe1a2';c.textAlign='center';c.fillText('P'+a.pilot,p.x,p.y-8);c.restore()}
  }
  for(let a of this.known.values()){
   let p=pos(a);if(!inside(p))continue;
   occupied.push({...p,r:5});
   c.globalAlpha=clamp((3-s.t+a.time)/2.35,0,1);
   unit(c,p,a,team[a.side],size);c.globalAlpha=1
  }
  for(const mark of s.intel?.[0]||[]){
   const p=pos(mark),r=Math.hypot(p.x,p.y);
   if(!wide&&r>96){p.x*=96/r;p.y*=96/r}
   const col=mark.shot?'#ff9874':'#ffda88';
   c.globalAlpha=clamp(mark.until-s.t,.2,1);
   diamond(c,p.x,p.y,8,navy,col,1.65);disc(c,p.x,p.y,2.45,col);
   disc(c,p.x,p.y,10+3*Math.sin(s.t*4),null,col,1);
   if(wide){c.font='bold 10px Arial';c.textAlign='center';c.fillStyle=col;c.fillText(mark.shot?'SHOT':'SPOT',p.x,p.y-14)}
   c.globalAlpha=1
  }
  let labels=[];
  for(let a of s.points){
   let p=pos(a),r=Math.hypot(p.x,p.y);
   if(!wide&&r>90){
    if(a.aux)continue;
    let theta=Math.atan2(p.y,p.x);
    for(let i=0;i<4;i++){
     p={x:89*Math.cos(theta),y:89*Math.sin(theta)};
     if(!labels.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<22))break;
     theta+=.26
    }
    c.save();c.translate(p.x,p.y);c.rotate(theta);
    path(c,[[10,-4],[15,0],[10,4]],null,0,side(a.owner));c.restore()
   }else{
    let anchor=p;
    p=badgePosition(p,a.aux?8:10,occupied,wide);
    if(p!==anchor){
     path(c,[[anchor.x,anchor.y],[p.x,p.y]],side(a.owner),1.3);
     disc(c,anchor.x,anchor.y,2.6,side(a.owner),navy)
    }
   }
   if(wide)this.orders.flags.push({p,flag:a});
   occupied.push({...p,r:10});labels.push(p);badge(c,a,p,s.t)
  }
  player(c,self.x,self.y,yaw-angle,wide?.92:1);
  if(wide)this.orders.highlight(c,pos);
  c.restore();
  if(!wide)compass(c,yaw)
 }
}
