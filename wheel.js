import {roleOrders} from './commander-orders.js';
import {squad,orders,ranks,byId,radius,inAura} from './squad.js';
import {dist,ground,spec,cover} from './sim.js';
const tau=2*Math.PI;
const paths={
 follow:'M4 12 16 4 28 12 M4 21 16 13 28 21 M10 26 16 22 22 26',
 move:'M16 29V4 M5 15 16 4 27 15 M5 24V29H10 M22 29H27V24',
 right:'M4 29V17Q4 11 10 11H28 M21 4 28 11 21 18 M16 29V23',
 left:'M28 29V17Q28 11 22 11H4 M11 4 4 11 11 18 M16 29V23',
 hold:'M5 8 12 3H21L28 10V22L21 29H11L4 22V10Z M13 10V22 M19 10V22',
 focus:'M16 6A10 10 0 1 1 15.99 6 M16 1V10 M16 22V31 M1 16H10 M22 16H31 M16 16h.1',
 suppress:'M3 11H12 M2 16H17 M3 21H12 M14 7H21L30 16 21 25H14 M27 6L30 3 M27 26L30 29',
 cover:'M2 28V19H15V28 M17 28V19H30V28 M6 18V13H26V18 M10 10A6 6 0 0 1 22 10 M8 10H24'
};
const symbols=Object.fromEntries(Object.entries(paths).map(([k,d])=>[k,new Path2D(d)]));
Object.assign(symbols,{
 hunt:symbols.focus,armor:new Path2D('M3 18H28L31 22L27 27H6L1 22Z M8 18L11 10H20L24 18 M21 13H31'),
 infantry:new Path2D('M16 4A5 5 0 1 1 15.99 4 M5 28Q5 17 16 17T27 28Z'),
 capture:new Path2D('M7 29V3L26 8L7 15'),defend:symbols.hold,escort:symbols.follow,
 retreat:new Path2D('M4 17L16 6L28 17 M4 26L16 15L28 26')
});
export const active=w=>w&&performance.now()-w.time>180;
export function steer(w,x,y){
 w.x+=x;w.y+=y;
 let length=Math.hypot(w.x,w.y);
 if(length>84){w.x*=84/length;w.y*=84/length}
 let i=(Math.round(Math.atan2(w.x,-w.y)*8/tau)+8)%8;
 w.picked=length>16?(w.roles?roleOrders:orders)[i]:null
}
const wheelScale=()=>Math.min(1.16,innerHeight/654,innerWidth/648);
export function selectOrder(w,index){
 const n=roleOrders.length;
 w.index=(index+n)%n;w.picked=roleOrders[w.index];
 const angle=w.index*tau/n;
 w.x=Math.sin(angle)*84;w.y=-Math.cos(angle)*84
}
export function pointOrder(w,x,y){
 const dx=x-innerWidth/2,dy=y-innerHeight/2,r=Math.hypot(dx,dy)/wheelScale();
 if(r<84||r>210)return;
 selectOrder(w,Math.round(Math.atan2(dx,-dy)*roleOrders.length/tau))
}
export function radial(c,s,u,w){
 let a=w.roles?w.team:squad(s),n=a.length,m=w.mark,sel=w.picked;
 const scale=wheelScale();
 c.save();c.fillStyle='#0a1114a3';c.fillRect(0,0,innerWidth,innerHeight);
 c.translate(innerWidth/2,innerHeight/2);c.scale(scale,scale);
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
 function title(str,y,color,size=14,weight=600){
  c.font=weight+' '+size+'px Bahnschrift, Arial';c.fillStyle=color;c.fillText(str,0,y)
 }
 const ivory='#eee9d9',gold='#f4cb81',blue='#a6d7ed',dark='#18201f';
 let target=m.target?.hp>0?spec[m.target.kind].name.toUpperCase():m.prop==='bags'?'SANDBAGS':m.prop==='wall'?'WALL':'MARK';
 title(w.roles?'TACTICAL ORDERS   /   '+w.label:'S Q U A D   O R D E R S',-256,gold,14);
 title(n+(w.roles?' TROOPS':' INFANTRY')+'     /     '+target+'   '+Math.round(dist(u,m))+' m',-233,ivory,13);
 for(let [i,o] of (w.roles?roleOrders:orders).entries()){
  let mid=i*tau/8-Math.PI/2,delta=tau/16-.012,picked=o===sel;
  let start=mid-delta,end=mid+delta,outer=picked?210:203;
  c.beginPath();c.arc(0,0,outer,start,end);c.arc(0,0,84,end,start,true);c.closePath();
  c.fillStyle=picked?'#ecc47f':'#111b1aef';c.fill();
  c.lineWidth=1.2;c.strokeStyle=picked?'#ffe5a8':'#dad9bf63';c.stroke();
  c.beginPath();c.arc(0,0,outer-4,start+.02,end-.02);c.strokeStyle=picked?'#fff2cc':'#a5c4bc57';c.lineWidth=picked?3:1.2;c.stroke();
  c.save();c.translate(Math.cos(mid)*146,Math.sin(mid)*146);
  c.save();c.translate(-14,-28);c.scale(.88,.88);c.strokeStyle=picked?dark:blue;c.lineWidth=2.6;c.stroke(symbols[o.id]);c.restore();
  title(o.name.toUpperCase(),11,picked?dark:ivory,14,700);
  title(''+o.key,32,picked?'#704917':gold,12,700);c.restore()
 }
 c.beginPath();c.arc(0,0,78,0,tau);c.fillStyle='#121c1beb';c.fill();c.strokeStyle='#d6bc836b';c.stroke();
 title(w.scrollOrders?'LMB   ISSUE':sel?'RELEASE   F':'MOVE MOUSE',-17,gold,12);
 title(sel?sel.name:'Pick order',5,ivory,17,700);
 title('RMB   CANCEL',29,'#bac6bc',11);
 if(sel){
  let angle=Math.atan2(w.y,w.x);c.save();c.rotate(angle);
  c.beginPath();c.moveTo(98,0);c.lineTo(77,-9);c.lineTo(77,9);c.closePath();c.fillStyle='#fff7db';c.fill();c.restore()
 }
 let warn=!n?'No available troops':sel?.id==='focus'&&!m.target?.hp?'Aim at a visible enemy before opening orders':null;
 let solo=n===1&&['right','left'].includes(sel?.id);
 title(warn||(solo?'One soldier will flank without covering fire':sel?.hint)||'Point to an order, then release F',236,warn?'#ffb79e':ivory,17);
 title(w.scrollOrders?'SCROLL ↕   BROWSE     /     CLICK OR PRESS 1–8   ISSUE':'SCROLL   '+(w.roles?'SQUAD':'TACTICAL')+' ORDERS     /     1 – 8   QUICK ORDERS',263,gold,12);
 c.restore()
}
export function description(s,u){
 let l=s.lead,team=squad(s),last=l.last?.leader===u?l.last:null;
 let assigned=team.filter(a=>a.task&&a.task.serial===last?.serial);
 let live=assigned.filter(a=>a.task.role!=='guard');
 let order='Ready',more='';
 if(assigned.length){
  let id=last.id;
  order=byId[id].name;
  let fire=live.filter(a=>a.task.role==='support').length;
  if(id==='follow')order='Following';
  else if(id==='cover'){let protectedCount=assigned.filter(a=>cover(s,a)).length;order=live.length?'Taking cover':protectedCount?'In cover':'Kneeling';more=protectedCount+'/'+assigned.length+' sheltered'}
  else if(!live.length)order='Holding';
  else if(id==='suppress'){order='Suppressing';more=Math.max(0,Math.ceil(10-(s.t-last.at)))+'s'}
  else if(id==='left'||id==='right')more=(live.length-fire)+' moving · '+fire+' covering';
  else if(id==='focus')more=spec[last.mark.target.kind].name;
  else if(id==='move')more=Math.round(dist(u,last.mark))+' m'
 }
 let foes=last?s.men.filter(a=>a.side&&a.hp>0&&a.pinnedBy===last.serial&&a.suppressed>0).length:0;
 let n=team.length,led=s.men.filter(a=>inAura(s,a)).length;
 let inspired=Math.max(0,...team.map(a=>a.inspired||0));
 let pinned=team.filter(a=>a.suppressed>0).length;
 let status=l.shock?'Disrupted · '+Math.ceil(l.shock)+'s':inspired?'Inspired · '+Math.ceil(inspired)+'s':'Leadership · '+led+' in '+radius(s)+' m';
 let rank=ranks[l.rank],next=ranks[l.rank+1];
 let xp=l.xp+(next?' / '+next.xp:'')+' XP';
 let rally=l.rank>=2?' · T Rally'+(l.rally>0?' '+Math.ceil(l.rally)+'s':''):'';
 return '<div class="squadhead"><span>'+n+' INF</span> '+(n?order:'Out of range')+' <em>'+more+'</em></div>'+
 '<div class="members">'+team.map(a=>'<i class="'+(a.suppressed>0?'pinned':a.inspired?'inspired':a.led?'led':'')+'"><i style="width:'+Math.ceil(100*a.hp/a.max)+'%"></i></i>').join('')+'</div>'+
 '<div class="commandstat"><b class="'+(l.shock?'lost':'')+'">'+status+'</b>'+(foes?' · '+foes+(foes===1?' enemy pinned':' enemies pinned'):'')+(pinned?' · '+pinned+(pinned===1?' ally pinned':' allies pinned'):'')+'</div>'+
 '<div class="commandrank">'+rank.name+' · '+xp+rally+'</div>'
}
export function waypoints(c,s,u,v){
 let last=s.lead.last;
 if(!last||last.leader!==u||s.t-last.at>8||['follow','hold'].includes(last.id))return;
 let {id,mark,team}=last;
 let where=id==='focus'?mark.target:team.find(a=>a.hp>0&&a.task?.serial===last.serial&&a.task.role==='support')?.task.mark||mark;
 let points=id==='cover'?[]:[where];
 if(id==='left'||id==='right'||id==='cover')for(let a of team){
  if(a.hp>0&&a.order&&a.task?.serial===last.serial&&a.task.role!=='support')points.push(a.order)
 }
 c.save();c.lineWidth=2.2;c.lineJoin='round';c.shadowColor='#0a1310';c.shadowBlur=4;
 for(let p of points){
  if(!p||p.hp<=0)continue;
  let b=v.project(p.x,s.ground(p.x,p.z)+(p===where?2.5:.85),p.z);
  if(!b.ok)continue;
  let x=b.x,y=b.y,r=p===where?8:5;
  if(Math.hypot(x-innerWidth/2,y-innerHeight/2)<33)y=innerHeight/2-36;
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.closePath();
  c.strokeStyle=p===where?'#ffd584':'#9ff0f4';c.stroke();
  if(p===where){
   c.fillStyle=c.strokeStyle;c.font='bold 12px Bahnschrift, Arial';c.textAlign='center';c.textBaseline='bottom';
   c.fillText(byId[id].name.toUpperCase()+'  '+Math.round(dist(u,p))+' m',x,y-12)
  }
 }
 c.restore()
}
