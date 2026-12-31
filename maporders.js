import {defendRoom} from './interiors.js';
import {vehicle} from './transport.js';
import {colors} from './six.js';
// The north-up command sheet shares the minimap projection and the RTS order system.
import {MAX_STOPS,X,Z,CAP,clamp,dist,army,spec,command,order,hq} from './sim.js';
import {dismiss} from './squad.js';
import {planningSpeed} from './difficulty.js';

export const boardScale=284/(2*X);
export const fieldScale=s=>Math.min(142/s.X,166/s.Z);
export function worldPoint(p,s={X,Z}){
 const scale=fieldScale(s);
 return {x:clamp(p.x/scale,-s.X,s.X),z:clamp(p.y/scale,-s.Z,s.Z)}
}
export const laneOf=a=>a.x<-53?0:a.x>53?2:1;
const names=['West','Center','East'];
const gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const text=(el,val)=>{if(el.textContent!==val)el.textContent=val};
const box=(p,q,a)=>(a.x-p.x)*(a.x-q.x)<=0&&(a.y-p.y)*(a.y-q.y)<=0;

export function selectable(s,side=0){return army(s,side).filter(a=>!a.pilot&&a!==s.controlled)}
export function mergeSelection(list,items,shift,single){
 if(!shift)return items;
 if(single&&items[0]&&list.includes(items[0]))return list.filter(a=>a!==items[0]);
 return [...new Set([...list,...items])]
}
// Fan out overlapping symbols with short lines back to their exact positions.
export function mapSymbols(list,self,pos){
 let taken=[{...pos(self),r:12}],out=[];
 for(let a of list){
  let home=pos(a),p=home,r=a.kind==='tank'?6.4:5;
  let free=q=>Math.abs(q.x)<=143&&Math.abs(q.y)<=169&&taken.every(b=>gap(q,b)>b.r+r+1.25);
  if(!free(home)){
   outer:for(let d=8;d<80;d+=4)for(let j=0;j<16;j++){
    let q={x:home.x+d*Math.cos(j*Math.PI/8),y:home.y+d*Math.sin(j*Math.PI/8)};
    if(free(q)){p=q;break outer}
   }
  }
  taken.push({...p,r});out.push({a,p,home,r})
 }
 return out
}
export function groupAt(symbols,p,q){
 if(gap(p,q)<3.8){
  let nearest=symbols.filter(m=>gap(m.p,q)<=10).sort((a,b)=>gap(a.p,q)-gap(b.p,q))[0];
  return nearest?[nearest.a]:[]
 }
 return symbols.filter(m=>box(p,q,m.p)||box(p,q,m.home)).map(m=>m.a)
}
export function sendTeam(s,chosen,p,{fast=false,target=null,contact=null,halt=false,append=false,side=0,mission=null,escort=null}={}){
 let troops=selectable(s,side).filter(a=>chosen.includes(a));
 if(mission==='retreat'){
  const base=hq(s,side);
  if(!base?.hp)return 0;
  const scale=1-10/Math.max(10,Math.hypot(base.x,base.z));
  p={x:base.x*scale,z:base.z*scale};fast=true
 }
 if(mission==='escort'){
  if(!escort||escort.side!==side||escort.hp<=0)return 0;
  troops=troops.filter(a=>a!==escort);p=escort
 }
 if(!troops.length)return 0;
 if(append&&!halt&&troops.some(a=>a.order?.next?.length>=MAX_STOPS-1))return -1;
 if(fast)target=contact=null;
 const here=mission==='defend'&&!p;
 if(s.request){
  s.request('order',{...(here?{here:true}:{}),ids:troops.map(a=>a.id),x:p?.x,z:p?.z,fast,target:target?.id,contact:contact?.id,halt,append,mission,escort:escort?.id});
  return troops.length
 }
 if(s.leads)for(let a of troops){a.bot=0;a.humanOrder=true}
 if(halt){
  for(let a of troops){dismiss(a);a.order=null;a.path=[];a.aim=null;a.scan=0;a.guardHere={x:a.x,z:a.z}}
 }else if(here){
  // Use each soldier's authoritative position, without formation offsets.
  for(const u of troops){
   const at=append?(u.order?.next?.at(-1)||u.order||u):u;
   const leg=order(s,u,at.x,at.z,null,false,append);
   leg.mission='defend';leg.byMap=true;leg.here=at===u
  }
 }else{
  const room=mission==='defend'&&defendRoom(s,p,side);
  if(room){
   for(const u of troops)if(!vehicle(u)){
    const leg=order(s,u,room.x,room.z,null,false,append);
    leg.mission='defend';leg.byMap=leg.indoor=true
   }
  }
  // Enemy infantry orders use the last reported position. Only acquire a live target in sight.
  const flag=!mission&&!fast&&!contact&&!target&&s.points.reduce((best,a)=>
   dist(a,p)<(best?dist(best,p):4)?a:best,null);
  for(const leg of command(s,room?troops.filter(vehicle):troops,p.x,p.z,target,fast,append)){
   if(!leg)continue;
   leg.byMap=true;
   if(mission)leg.mission=mission;
   if(escort)leg.escort=escort;
   if(flag)leg.capture=flag;
   if(contact&&!fast)leg.focusId=contact.id
  }
 }
 return troops.length
}
export class MapOrders{
 constructor(map,icon,sound){
  this.map=map;map.orders=this;this.icon=icon;this.sound=sound;
  this.root=map.el;this.canvas=map.canvas;
  this.ui=id=>this.root.querySelector('#'+id);
  this.chosen=[];this.symbols=[];this.flags=[];this.fast=false;
  this.canvas.onpointerdown=e=>{
   if(!this.enabled||![0,2].includes(e.button))return;
   e.preventDefault();
   let p=this.point(e);this.pointer=p;
   if(e.button===2){this.drag=null;this.destination(p,e.shiftKey,e.ctrlKey);return}
   this.canvas.setPointerCapture(e.pointerId);
   this.drag={...p,ctrl:e.ctrlKey}
  };
  this.canvas.onpointermove=e=>{if(this.enabled)this.pointer=this.point(e)};
  this.canvas.onpointerleave=()=>{if(!this.drag)this.pointer=null};
  this.canvas.onpointerup=e=>{
   if(!this.drag||!this.enabled||e.button!==0)return;
   const p=this.drag,q=this.point(e);this.drag=null;
   const group=groupAt(this.symbols,p,q),single=gap(p,q)<3.8;
   if(single&&!group.length&&(p.ctrl||e.ctrlKey)&&this.chosen.length)return this.destination(p,e.shiftKey,true);
   this.pick(group,e.shiftKey,single)
  };
  this.canvas.onpointercancel=()=>this.cancel();
  this.root.addEventListener('click',e=>{
   if(!this.enabled)return;
   let b=e.target.closest('button');if(!b)return;
   b.blur();
   if(b.dataset.soldier)this.pick(this.roster.filter(a=>a.id===Number(b.dataset.soldier)),e.shiftKey,true);
   else if(b.dataset.action)this.act(b.dataset.action,e.shiftKey)
  });
  this.ui('mapRoster').onmouseover=e=>this.hoverId=Number(e.target.closest('button')?.dataset.soldier)||0;
  this.ui('mapRoster').onmouseleave=()=>this.hoverId=0
 }
 get enabled(){return this.map.overview&&this.s?.controlled&&this.s.controlled.hp>0&&!this.s.over}
 get roster(){return selectable(this.s)}
 point(e){
  let r=this.canvas.getBoundingClientRect();
  return {x:((e.clientX-r.left)/r.width-.5)*300,y:((e.clientY-r.top)/r.height-.5)*350}
 }
 cancel(){this.drag=this.pointer=null;this.hoverId=0}
 open(s){
  this.cancel();
  if(this.s!==s)this.chosen=[];
  this.s=s;this.ping=null;this.symbols=[];this.flags=[];
  this.map.toggle();document.body.classList.add('planning');
  this.update();
  text(this.ui('mapSpeed'),s.rules.name+'   /   '+(s.online?(s.versus?'Live versus':'Live co-op'):planningSpeed(s.level)?'20% speed':'Battle paused'));
  this.report(this.chosen.length?'Right-click a destination':'Select troops on the map or below')
 }
 close(){
  this.cancel();this.ping=null;
  document.body.classList.remove('planning');
  if(this.map.overview)this.map.toggle()
 }
 pick(list,shift=false,single=false){
  this.chosen=mergeSelection(this.chosen,list,shift,single);
  this.ping=null;this.report(this.chosen.length?'Right-click terrain or a flag':'Select troops to give an order');
  this.sound.click();this.update()
 }
 report(msg){text(this.ui('mapReport'),msg)}
 act(id,shift=false){
  if(id==='close'){this.back();return}
  if(id==='all'||id==='none'){this.pick(id==='all'?this.roster:[]);return}
  if(['4','5','6'].includes(id)){this.pick(this.roster.filter(a=>laneOf(a)===+id-4),shift);return}
  if(['1','2','3'].includes(id)){
   let flag=this.s.major[+id-1];this.dispatch(flag,(this.fast?'Moving to ':'Attacking ')+flag.name,{fast:this.fast,append:shift});return
  }
  if(id==='stop')this.dispatch(null,'Holding position',{halt:true});
  if(id==='home')this.dispatch(hq(this.s,0),'Retreat to HQ to heal',{mission:'retreat',append:shift});
  if(id==='here')this.dispatch(this.s.controlled,'Moving to you',{fast:true,append:shift})
 }
 key(e){
  let id={Space:'all',KeyX:'stop',KeyR:'home',KeyH:'here',Digit1:'1',Digit2:'2',Digit3:'3',Digit4:'4',Digit5:'5',Digit6:'6'}[e.code];
  if(id)this.act(id,e.shiftKey)
 }
 destination(p,append,defend=false){
  if(defend)return this.dispatch(worldPoint(p,this.s),'Move and defend',{mission:'defend',append});
  const fast=this.fast;
  let s=this.s,point=worldPoint(p,s),flag=this.flags.find(a=>gap(p,a.p)<=(a.flag.aux?9:12))?.flag;
  if(!flag)flag=s.points.find(a=>dist(a,point)<=CAP*.76);
  let structure=s.bases.filter(a=>a.hp>0&&a.side>0&&dist(point,a)<Math.max(7,a.w*.7)).sort((a,b)=>dist(point,a)-dist(point,b))[0];
  let contact=[...this.map.known.values()].filter(a=>dist(a,point)<7.4).sort((a,b)=>dist(a,point)-dist(b,point))[0];
  if(flag)return this.dispatch(flag,(fast?'Moving to ':'Taking ')+flag.name,{fast,append});
  if(structure&&!fast)return this.dispatch(structure,'Attacking '+spec[structure.kind].name,{target:structure,append});
  if(contact&&!fast)return this.dispatch(contact,'Engaging last known position',{contact,append});
  this.dispatch(point,fast?'Moving directly':'Attack-move',{fast,append})
 }
 dispatch(point,verb,opts={}){
  let n=sendTeam(this.s,this.chosen,point,opts);
  if(n<0){this.report('Route full · 12 orders');return}
  if(!n){this.report('Select friendly troops first');return}
  this.ping=point?{x:point.x,z:point.z,attack:!!(opts.target||opts.contact),t:performance.now()}:null;
  this.sound.click();this.report((opts.append?'Queued · ':'')+verb+'  ·  '+n+(n===1?' unit':' units'))
 }
 update(){
  let list=this.roster;
  this.chosen=this.chosen.filter(a=>list.includes(a));
  let n=this.chosen.length;
  text(this.ui('mapCount'),n===1?spec[this.chosen[0].kind].name+' selected':n+' selected');
  for(let i=0;i<3;i++){
   let group=list.filter(a=>laneOf(a)===i),b=this.ui('mapLane'+i);
   b.disabled=!group.length;b.classList.toggle('picked',group.length>0&&group.every(a=>this.chosen.includes(a)));
   text(b.querySelector('span'),names[i]+' '+group.length)
  }
  for(let btn of this.root.querySelectorAll('.mapactions button, .mapsectors button'))btn.disabled=!n;
  this.root.querySelectorAll('.mapsectors button').forEach((b,i)=>{
   let flag=this.s.major[i],color=flag.contested?'#ffad73':flag.owner===0?'#90d4f9':flag.owner>0?colors[flag.owner]:'#e6ce96';
   text(b.querySelector('em'),flag.contested?'Contested':flag.owner===0?'Allied':flag.owner>0?'Enemy':'Neutral');
   b.style.setProperty('--flag',color)
  });
  let roster=this.ui('mapRoster'),key=list.map(a=>a.id).join();
  if(this.rosterKey!==key){
   this.rosterKey=key;
   roster.innerHTML=list.map(a=>'<button data-soldier="'+a.id+'" aria-label="'+spec[a.kind].name+' '+a.id+'">'+this.icon(a.kind)+'<i></i></button>').join('')
  }
  list.forEach((a,i)=>{
   let b=roster.children[i],hp=Math.ceil(100*a.hp/a.max);
   b.classList.toggle('picked',this.chosen.includes(a));
   b.classList.toggle('marked',this.hover===a);
   b.title=names[laneOf(a)]+' · '+spec[a.kind].name+' '+a.id+' · '+hp+'%';
   b.lastChild.style.width=hp+'%';b.lastChild.style.background=hp<30?'#ff8b71':'#9ed8b9'
  })
 }
 layout(s,u,pos){
  this.symbols=mapSymbols(this.roster,u,pos);
  this.flags=[];
  this.hover=this.hoverId?this.roster.find(a=>a.id===this.hoverId):this.pointer?groupAt(this.symbols,this.pointer,this.pointer)[0]:null;
  this.preview=this.drag&&this.pointer?groupAt(this.symbols,this.drag,this.pointer):[];
  this.canvas.style.cursor=this.hover?'pointer':'crosshair';
  this.update()
 }
 paths(c,pos){
  c.save();c.lineWidth=1.25;
  for(let {a,p,home} of this.symbols){
   if(p!==home){
    c.strokeStyle='#cce9ef88';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(home.x,home.y);c.stroke()
   }
   if(!a.order||!this.chosen.includes(a)&&!a.order.byMap)continue;
   c.globalAlpha=this.chosen.includes(a)?1:.43;
   let from=p;
   for(const leg of [a.order,...(a.order.next||[])]){
    const dest=pos(leg);
    c.strokeStyle=leg.move?'#80e4ff':'#ffb06e';
    c.beginPath();c.moveTo(from.x,from.y);c.lineTo(dest.x,dest.y);
    c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(dest.x,dest.y,3,0,Math.PI*2);c.stroke();from=dest
   }
   c.globalAlpha=1
  }
  c.restore()
 }
 highlight(c,pos){
  c.save();
  for(let {a,p,r} of this.symbols){
   if(this.hover!==a&&!this.chosen.includes(a)&&!this.preview.includes(a))continue;
   c.strokeStyle=this.hover===a||this.preview.includes(a)?'#fffce9':'#ffcf6a';
   c.lineWidth=1.65;c.beginPath();c.arc(p.x,p.y,r+1.3,0,Math.PI*2);c.stroke()
  }
  if(this.ping){
   let p=pos(this.ping),t=performance.now()-this.ping.t;
   c.lineWidth=1.7;c.strokeStyle=this.ping.attack?'#ff8f72':'#ffd078';
   c.beginPath();c.arc(p.x,p.y,12+Math.sin(Math.min(1,t/1800)*Math.PI*4)*2,0,Math.PI*2);c.stroke()
  }
  if(this.drag&&this.pointer){
   let a=this.drag,b=this.pointer;
   c.strokeStyle='#d4f1fc';c.lineWidth=1.1;c.fillStyle='#88d7fa38';
   c.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)
  }else if(this.hover){
   let a=this.hover,p=this.symbols.find(m=>m.a===a).p;
   let x=clamp(p.x,-94,94),y=p.y<-149?p.y+17:p.y-17;
   c.font='bold 10px Bahnschrift, Arial';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle='#0c1517f2';c.fillRect(x-53,y-8,106,16);
   c.fillStyle='#fff1d4';c.fillText(spec[a.kind].name+' · '+Math.ceil(a.hp)+' HP',x,y,100)
  }
  c.restore()
 }
}
