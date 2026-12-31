import {isFFA,arenas,arenaPlan,extraCaches} from './frontiers.js';
import {emplaced,levelAt} from './ridge.js';
import {theaters} from './theaters.js';
import {colors,posts,relativeSide} from './six.js';
import {teamNames,onSide,size} from './teams.js';
import {receive} from './netstate.js';
import {UnitStream} from './stream.js';
import {NetMotion} from './netmotion.js';
import {drive,recoil,interruptReload} from './combat.js';

const $=id=>document.getElementById(id);
const prompt='Enter a callsign to host a room or join one below. Pick your team in the lobby.';
const invite=value=>value.match(/(?:^|#join=)([a-f0-9]{24})$/)?.[1];
const controls=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyG'];
const empty=new Set();
export class Coop{
 constructor(hooks){
  this.hooks=hooks;this.running=false;this.socket=null;this.players=[];
  if(!/^https?:$/.test(location.protocol))return;
  $('online').hidden=$('onlineHint').hidden=false;
  $('tagline').textContent='SKIRMISH    /    SOLO + MULTIPLAYER';
  $('ffa').onclick=()=>{
   $('battlefield').value=this.ffa?this.teamMap||'saire':this.freeMap||'six';
   this.settings()
  };
  $('trios').onclick=()=>this.send('trios',{enabled:!this.trios});
  $('fillTeams').onclick=()=>this.send('fill');
  $('splitTeams').onclick=()=>this.send('split');
  $('allies').onclick=()=>this.send('coop');
  $('online').onclick=()=>this.show();
  $('quitLobby').onclick=()=>this.quit();
  $('callsign').value=localStorage.getItem('foothold-name')||'';
  $('refreshRooms').onclick=()=>this.findRooms(true);
  $('listLive').onchange=()=>this.send('listing',{listed:$('listLive').checked});
  $('otherInvite').onclick=()=>{
   let field=$('inviteInput');field.hidden=!field.hidden;
   $('connect').textContent=field.hidden?'CREATE ROOM':'JOIN ROOM';
   $('newListing').hidden=$('browse').hidden=!field.hidden;
   if(!field.hidden)field.focus();else this.findRooms(true)
  };
  $('enlist').onsubmit=e=>{
   e.preventDefault();let name=$('callsign').value.trim();
   if(!/[\p{L}\p{N}]/u.test(name))return this.note('Enter a callsign with letters or numbers.');
   const listed=e.submitter?.dataset.room;
   let code=listed||this.code;
   if(!$('inviteInput').hidden){
    code=invite($('inviteInput').value.trim());
    if(!code)return this.note('Paste the full invite link from the host.')
   }
   localStorage.setItem('foothold-name',name);this.hooks.audio();
   this.connect(name,code,!!listed)
  };
  $('allowTanks').onchange=$('enemyLevel').onchange=$('spawnMode').onchange=$('battlefield').onchange=()=>this.settings();
  $('launch').onclick=()=>{this.hooks.audio();this.send('start')};
  for(let key of ['copyLink','copyLive'])$(key).onclick=async()=>{
   try{
    await navigator.clipboard.writeText(this.url);
    $(key).textContent='COPIED ✓';setTimeout(()=>$(key).textContent='COPY INVITE',1800)
   }catch{window.prompt('Copy this invitation',this.url)}
  };
  if(invite(location.hash))this.show();
  window.addEventListener('hashchange',()=>{if(!this.socket&&invite(location.hash)&&!$('menu').hidden)this.show()});
  window.addEventListener('pagehide',()=>{this.send('leave');this.socket?.close()})
 }
 stopBrowsing(){
  clearInterval(this.search);this.search=null;
  this.query?.abort();this.query=null
 }
 async findRooms(force=false){
  if(this.socket||$('browse').hidden||document.hidden&&!force)return;
  if(this.query&&!force)return;
  this.query?.abort();
  const query=this.query=new AbortController(),list=$('rooms');
  const timeout=setTimeout(()=>query.abort(),5000);
  try{
   const result=await fetch('/room/list',{signal:query.signal,cache:'no-store'});
   if(!result.ok)throw Error('Unavailable');
   const rows=await result.json();
   if(this.query!==query)return;
   const stamp=JSON.stringify(rows);
   if(stamp===this.roomStamp)return;
   this.roomStamp=stamp;list.replaceChildren();
   if(!rows.length)list.textContent='No open rooms yet. List your room above to let friends find it.';
   for(const entry of rows){
    const row=document.createElement('div'),info=document.createElement('div');
    const name=document.createElement('strong'),details=document.createElement('small');
    const join=document.createElement('button');
    row.className='openRoom';name.textContent=entry.host;
    details.textContent=(entry.limit===3?'3v3 · '+entry.open+' open · ':'')+(isFFA(entry.map)?arenas[entry.map].name+' · Free-for-all · '+entry.open+' open':entry.map==='ridge'?'Iron Ridge':theaters[entry.map]?.name||'Val de Saire')+' · '+(entry.town?'Village':entry.front?'Frontline':'Command at HQ')+'  ·  '+entry.players+' player'+(entry.players===1?'':'s')+'  ·  '+entry.bots+' AI';
    join.type='submit';join.textContent='JOIN';join.dataset.room=entry.key;
    join.setAttribute('aria-label','Join '+entry.host);
    info.append(name,details);row.append(info,join);list.append(row)
   }
  }catch{
   if(this.query===query){
    this.roomStamp=null;list.textContent='Room list unavailable. Refresh or join with an invite.'
   }
  }finally{
   clearTimeout(timeout);if(this.query===query)this.query=null
  }
 }
 note(text){$('roomNote').textContent=text}
 show(message){
  $('lobby').classList.remove('assembled');$('matchup').hidden=true;
  this.code=invite(location.hash);$('roomTitle').textContent=this.code?'JOIN THE SQUAD':'FIND A MATCH';
  this.note(message||(this.code?'Enter your callsign to join the match. Pick your team in the lobby.':prompt));
  $('lobby').hidden=false;$('menu').hidden=true;$('assembly').hidden=true;$('enlist').hidden=false;
  $('connect').disabled=false;$('connect').textContent=this.code?'JOIN ROOM':'CREATE ROOM';
  $('otherInvite').hidden=!!this.code;$('inviteInput').hidden=true;
  this.stopBrowsing();
  $('browse').hidden=$('newListing').hidden=!!this.code;
  $('listRoom').checked=false;
  if(!this.code){
   this.roomStamp=null;$('rooms').textContent='Looking for open rooms…';
   this.findRooms(true);this.search=setInterval(()=>this.findRooms(),4000)
  }
  $('callsign').focus();$('callsign').select()
 }
 settings(){
  const map=$('battlefield').value,spawn=$('spawnMode').value;
  this.send('settings',{tanks:$('allowTanks').checked,level:+$('enemyLevel').value,map,front:spawn!=='base',town:map==='ridge'&&spawn==='village'})
 }
 connect(name,code,listed=false){
  if(this.socket)return;
  this.stopBrowsing();
  let key=code||crypto.randomUUID().replaceAll('-','').slice(0,24);
  this.url=location.origin+'/#join='+key;
  let url=new URL('/room/'+key,location.href);url.protocol=location.protocol==='https:'?'wss:':'ws:';
  url.searchParams.set('frames','2');url.searchParams.set('recover','1');
  this.resumeURL=url.origin+url.pathname+'?resume=1';
  url.searchParams.set('name',name);if(!code)url.searchParams.set('create','1');
  if(!code&&$('listRoom').checked)url.searchParams.set('list','1');
  if(listed)url.searchParams.set('open','1');
  this.note('Connecting to the squad…');$('connect').disabled=true;
  this.epoch=0;this.joining=!code;
  this.listen(new WebSocket(url))
 }
 reconnect(){
  clearInterval(this.pulse);clearTimeout(this.handshake);
  const old=this.socket;this.socket=null;old?.close();
  this.retrySince??=performance.now();
  if(performance.now()-this.retrySince>=40000){
   this.quit(false);this.show('Unable to reconnect. Check your connection and rejoin.');return
  }
  const delay=Math.min(3000,300*2**Math.min(this.attempt||0,4));
  this.attempt=(this.attempt||0)+1;
  this.retry=setTimeout(()=>{
   const ws=new WebSocket(this.resumeURL);
   this.listen(ws);
   ws.onopen=()=>{if(this.socket===ws)ws.send(JSON.stringify({resume:this.secret}))};
   this.handshake=setTimeout(()=>{if(this.socket===ws)this.reconnect()},4500)
  },delay+Math.random()*180)
 }
 listen(ws){
  this.socket=ws;
  ws.onclose=e=>{
   if(this.socket!==ws)return;
   if(this.running&&this.secret&&e.code!==4001&&!this.s.over)return this.reconnect();
   this.quit(false);this.show(e.reason||'Connection lost. Rejoin with the invite or create another room.')
  };
  ws.onmessage=e=>{
   if(this.socket!==ws)return;
   const data=JSON.parse(e.data);
   if(data.type==='hello'){
    clearTimeout(this.handshake);clearInterval(this.pulse);
    this.secret=data.secret;this.retrySince=null;this.attempt=0;
    this.id=data.id;history.replaceState(null,'',this.url);$('inviteLink').value=this.url;
    if(data.resumed){
     this.rev=data.rev;this.motion=new NetMotion();this.stream=new UnitStream();
     this.lastInput=this.pendingShot=null;this.lastPacket=performance.now();
     this.hooks.f.held=false;this.hooks.toast('Connection restored')
    }
    this.pingMs=null;this.pingSent=null;this.pingAt=null;
    const probe=()=>{
     if(this.socket!==ws)return;
     if(this.running&&this.secret&&!this.s.over&&this.lastPacket&&performance.now()-this.lastPacket>5000&&!document.hidden)return this.reconnect();
     if(this.pingSent!==null)return;
     this.pingSent=performance.now();this.send('ping')
    };
    probe();this.pulse=setInterval(probe,3000)
   }else if(data.type==='pong'&&this.pingSent!==null){
    this.pingAt=performance.now();this.pingMs=Math.round(this.pingAt-this.pingSent);this.pingSent=null;
    this.networkLabel()
   }else if(data.type==='notice')this.hooks.toast(data.text);
   else if(data.type==='lobby')this.lobby(data);
   else if(data.type==='frame'&&this.running)this.apply(this.stream.decode(data))
  }
 }
 send(op,payload={}){
  if(this.retrySince==null&&this.socket?.readyState===1)this.socket.send(JSON.stringify({...payload,op,epoch:this.epoch}))
 }
 quit(clean=true){
  clearTimeout(this.retry);clearTimeout(this.handshake);
  this.retrySince=this.secret=null;this.attempt=0;
  this.send('leave');this.stopBrowsing();clearInterval(this.pulse);let socket=this.socket;this.socket=null;socket?.close();
  if(clean)history.replaceState(null,'',location.pathname);
  if(this.running){this.running=false;this.hooks.exit()}
  if(isFFA(this.hooks.map()))this.hooks.preview(this.teamMap||'saire');
  $('countdown').hidden=$('onlineHUD').hidden=$('onlineMenu').hidden=$('clickAim').hidden=$('lobby').hidden=true;$('menu').hidden=false
 }
 currentPing(){
  return this.pingAt!=null&&performance.now()-this.pingAt<8000?this.pingMs:null
 }
 networkLabel(){
  const label=(this.teamLabel||'')+'   ·   PING '+(this.currentPing()??'—')+' ms   ·   '+(this.fps??'—')+' FPS';
  if($('onlineHUD').textContent!==label)$('onlineHUD').textContent=label
 }
 buildStats(){
  const box=$('playerStats');
  this.statRows=new Map();box.replaceChildren();
  for(const p of this.players){
   if(p.id===this.id)continue;
   const row=document.createElement('div'),name=document.createElement('b');
   const ping=document.createElement('span'),fps=document.createElement('span');
   row.className='playerStat'+(p.side===this.side?' ally':' opponent');
   if(this.ffa)name.style.color=colors[relativeSide(p.side,this.side,6)];
   name.textContent='P'+p.id+'   '+p.name;
   row.append(name,ping,fps);box.append(row);
   this.statRows.set(p.id,{ping,fps})
  }
  this.showStats([])
 }
 showStats(stats){
  for(const [id,row] of this.statRows){
   const sample=stats.find(p=>p.id===id);
   row.ping.textContent=(sample?.ping??'—')+' ms';
   row.fps.textContent=(sample?.fps??'—')+' FPS'
  }
  this.statsTime=performance.now()
 }
 countFrame(now){
  if(this.fpsStart==null||now-this.lastDraw>1.5){this.fpsStart=now;this.draws=0}
  this.lastDraw=now;
  if(++this.draws>1&&now-this.fpsStart>=1){
   this.fps=Math.round((this.draws-1)/(now-this.fpsStart));this.networkLabel();
   this.send('stats',{ping:this.currentPing(),fps:this.fps});
   if(performance.now()-this.statsTime>4000)this.showStats([]);
   this.draws=1;this.fpsStart=now
  }
 }
 lobby(data){
  const host=this.host=data.host===this.id;
  this.players=data.seats;this.epoch=data.epoch;
  this.side=this.players.find(p=>p.id===this.id).side;
  this.bots=data.bots;this.versus=data.versus;
  const all=this.players.concat(data.bots);
  const ffa=this.ffa=isFFA(data.map);
  const limit=data.limit||size,full=all.length===(ffa?6:limit*2);
  this.trios=limit===3;
  const score=onSide(all,0).length+' v '+onSide(all,1).length;
  $('partners').textContent=(ffa?posts:teamNames).map((name,k)=>ffa&&!onSide(all,k).length?'':name+'  ·  '+onSide(all,k).map(p=>p.name+(p.id>8?' (AI)':'')).join(', ')).filter(Boolean).join('    /    ');
  this.teamLabel=ffa?posts[this.side].toUpperCase()+' · P'+this.id+' / FFA':teamNames[this.side].toUpperCase()+'   ·   P'+this.id+'   /   '+score+(data.versus?'':' CO-OP');
  this.networkLabel();
  if(data.playing){
   this.buildStats();
   if(this.running){
    $('restart').hidden=!host;
    return
   }
   $('lobby').hidden=true;$('onlineHUD').hidden=$('playerStats').hidden=false;
   this.rev=0;this.running=true;this.clock=0;this.lastPacket=0;
   this.stream=new UnitStream();this.lastInput=null;
   this.motion=new NetMotion();this.fpsStart=this.fps=null;this.pendingShot=null;this.networkLabel();
   this.s=this.hooks.start(data.level,this.side,data.map,data.town,data.front,ffa?new Set(all.map(p=>p.side)):null,data.tanks!==false);this.initial=true;
   Object.assign(this.s,{online:true,client:true,post:this.side,homeSign:this.side?-1:1,versus:data.versus,request:(op,payload)=>this.send(op,payload)});
   return
  }
  if(this.running){this.running=false;this.hooks.exit()}
  $('onlineHUD').hidden=$('clickAim').hidden=$('menu').hidden=true;
  $('lobby').hidden=false;$('enlist').hidden=true;$('assembly').hidden=false;
  $('countdown').hidden=true;
  $('roomTitle').textContent=ffa?arenas[data.map].name.toUpperCase():'TEAM LOBBY';
  $('roomFootnote').textContent=ffa?'2–6 COMMANDERS  •  NO ALLIES':'ONE BASE PER TEAM  •  LIVE BATTLE';
  $('ffa').setAttribute('aria-pressed',String(ffa));$('ffa').disabled=this.players.length>6;
  $('ffa').textContent=ffa?'Team maps':'Free-for-all';
  $('ffa').title=ffa?'Return to team play':'Free-for-all · One commander per base';
  for(const key of ['trios','splitTeams','allies'])$(key).hidden=ffa;
  for(const option of $('battlefield').options)if(isFFA(option.value))option.disabled=this.players.length>6;
  $('lobby').classList.add('assembled');
  $('matchup').hidden=false;$('matchup').textContent=ffa?'FREE-FOR-ALL':this.trios?'3 v 3':score;
  $('trios').setAttribute('aria-pressed',String(this.trios));
  $('trios').disabled=this.players.length>6;
  $('trios').title=this.trios?'Return to custom teams':$('trios').disabled?'3v3 takes up to six players':'Balance players, clear AI and reserve three seats per team';
  $('fillTeams').hidden=!(this.trios||ffa)||full;
  $('liveListing').hidden=!host;$('listLive').checked=!!data.listed;
  this.note(host?(data.listed?(full?'Room full. It will reappear when a seat opens.':'Listed in Open Rooms until the match starts. Friends can join by your callsign.'):'Invite only. Copy the link or list this room to let friends join directly.'):'Choose your side. The host can add AI commanders and start the match.');
  $('presets').hidden=!host;$('splitTeams').disabled=data.seats.length<2;$('allies').disabled=data.seats.length>size;
  this.swap=null;
  $('seats').classList.toggle('six',ffa);
  if(ffa)this.sixSeats(all,data);else $('seats').replaceChildren(...[0,1].map(k=>this.column(k,data)));
  if(this.trios){
   const total=this.players.length;
   const swap=host&&full?' Select one name on each side to swap.':'';
   const mode=!data.open?'Room full.':data.listed?'Listed in Open Rooms.':'Invite only.';
   this.note(mode+' '+total+' of 6 players joined.'+swap)
  }else if(host&&full)this.note('To swap two players, select a name on each side.');
  $('browseFields').hidden=!host;
  $('battlefield').disabled=$('spawnMode').disabled=!host;
  const map=this.joining?this.hooks.map():data.map||'saire';
  if(isFFA(map))this.freeMap=map;else this.teamMap=map;
  $('battlefield').value=map;$('spawnMode').disabled=!host||ffa;
  this.hooks.preview?.(map);
  const village=$('spawnMode').querySelector('[value="village"]');
  village.hidden=village.disabled=map!=='ridge';
  $('spawnMode').querySelector('[value="front"]').textContent=map==='ridge'?'Trenches at B':theaters[map]?'Frontline · '+theaters[map].names[1]:'Frontline at B';
  $('allowTanks').disabled=!host;
  $('allowTanks').checked=this.joining&&host?$('soloTanks').checked:data.tanks!==false;
  $('enemyLevel').disabled=!host||!data.bots.length;
  for(let o of $('enemyLevel').options)o.disabled=data.versus&&+o.value<0;
  $('enemyLevel').value=data.level;$('spawnMode').value=data.town?'village':data.front?'front':'base';
  $('teamRules').textContent=!data.ready?'Each side needs a player or AI commander.':data.versus?
   (data.bots.length?'Equal starting forces. AI teammates manage part of your army and spend shared supplies.':'Equal starting forces. Only players issue orders and manage production.') :
   'Fight the opposing AI together. Join the other side to play against friends.';
  if(this.trios&&!full)$('teamRules').textContent=host?'Invite friends or fill the remaining slots with AI. New players replace fill-in AI before launch.':'Choose your side. The host can fill the remaining slots with AI.';
  else if(this.trios&&data.bots.some(p=>p.fill))$('teamRules').textContent='New players replace fill-in AI until launch. Each team shares its army and supplies.';
  if(!ffa&&theaters[map]&&data.ready)$('teamRules').textContent=theaters[map].brief+' Hold two sectors to drain 1 VP/s or all three for 3 VP/s.';
  $('launch').disabled=!host||!data.ready;
  $('launch').textContent=!host?'WAITING FOR HOST':this.trios?(full?'START 3v3 →':(6-all.length)+' OPEN SLOT'+(all.length===5?'':'S')):'START MATCH →';
  if(ffa){
   const n=this.players.length;
   this.note((data.listed?'Public':'Invite only')+'   ·   '+n+' of 6 players joined   ·   '+this.bots.length+' AI   ·   '+(data.open?'Joining players take open or fill-in seats.':'All seats taken.'));
   $('teamRules').textContent=arenas[data.map].brief+' Hold two sectors to drain 1 VP/s from each rival or all three for 3 VP/s.';
   if(host)$('launch').textContent=data.ready?'START '+all.length+'-WAY MATCH →':'INVITE A FRIEND OR ADD AI'
  }
  if(this.joining){this.joining=false;$('enemyLevel').value=this.hooks.level();this.settings()}
 }
 sixSeats(all,data){
  const seats=$('seats'),map=document.createElement('canvas');
  seats.replaceChildren(map);map.width=map.height=400;
  const {roads:sixRoads,flags:sectors,starts,radius:sixRadius}=arenaPlan(data.map);
  map.setAttribute('aria-label',arenas[data.map].name+' deployment map · north up');
  const c=map.getContext('2d');
  c.translate(200,200);const scale=145/sixRadius;
  c.lineJoin=c.lineCap='round';
  for(const [w,...line] of sixRoads){
   c.strokeStyle='#947e55';c.lineWidth=w*.85;c.beginPath();for(const [x,z] of line)c.lineTo(x*scale,z*scale);c.stroke()
  }
  function dot({x,z},r,tint,label){
   x*=scale;z*=scale;
   c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle='#0c1919';c.fill();
   c.strokeStyle=c.fillStyle=tint;c.lineWidth=3;c.stroke();
   c.textAlign='center';c.textBaseline='middle';c.font='bold 22px Arial';c.fillText(label,x,z+1)
  }
  for(const p of sectors.concat(extraCaches(data.map)))dot(p,p.aux?5:17,'#f0d9a9',p.aux?'':p.code);
  for(const k of [2,3,1,4,0,5]){
   const p=all.find(a=>a.side===k),mine=this.side===k;
   const color=colors[relativeSide(k,this.side,6)];
   const row=document.createElement('section'),title=document.createElement('b'),name=document.createElement('span');
   row.className='company post'+(mine?' mine':'');row.dataset.side=k;row.style.setProperty('--team',p?color:'#9baca2');
   title.textContent=(k+1)+'  /  '+posts[k].toUpperCase()+(mine?'  ·  YOU':'');
   name.textContent=p?(p.id>8?'AI · ':'')+p.name:'Open seat';
   if(p)row.dataset.member=p.id;
   row.append(title,name);seats.append(row);
   if(this.host&&(!p||p.id>8)){
    const btn=document.createElement('button');
    btn.textContent=p?'×':'+ AI';btn.title=p?'Remove '+p.name:'Add AI to '+posts[k];btn.setAttribute('aria-label',btn.title);
    btn.onclick=()=>p?this.send('removeAI',{id:p.id}):this.send('addAI',{side:k});
    row.append(btn)
   }
   dot(starts[k],p?22:18,p?color:'#899489',k+1)
  }
 }
 column(side,data){
  let make=(parent,tag,txt,cl)=>{
   let el=document.createElement(tag);el.textContent=txt;if(cl)el.className=cl;parent.appendChild(el);return el
  };
  let col=document.createElement('section'),mine=this.side===side;
  col.className='company'+(mine?' mine':'');col.dataset.side=side;
  const limit=data.limit||size,packed=data.seats.length+data.bots.length===limit*2;
  let list=onSide(data.seats.concat(data.bots),side),full=list.length===limit;
  const locked=full&&!list.some(p=>p.fill);
  let head=make(col,'header','');
  make(head,'strong',teamNames[side].toUpperCase());
  make(head,'span',list.length+' / '+limit);
  let join=make(head,'button',mine?'YOUR TEAM':locked?'FULL':'JOIN '+teamNames[side].toUpperCase());
  join.disabled=mine||locked;join.id='join'+teamNames[side];join.onclick=()=>this.send('team',{side});
  for(let i=0;i<limit;i++){
   let p=list[i],bot=p?.id>8,self=p?.id===this.id;
   let row=make(col,'div','',!p?'vacant':self?'playerRow self':'playerRow');
   if(!p){make(row,'span','Open slot');continue}
   row.dataset.member=p.id;
   if(this.host&&packed){
    row.classList.add('canSwap');row.title='Swap with a player on the other team';
    row.onclick=e=>{
     if(e.target.closest('button'))return;
     $('seats').querySelector('.swapping')?.classList.remove('swapping');
     if(this.swap&&this.swap.side!==side){this.send('swap',{a:this.swap.id,b:p.id});this.swap=null;return}
     this.swap=this.swap===p?null:p;
     if(this.swap)row.classList.add('swapping')
    }
   }
   make(row,'b',bot?'AI':'P'+p.id);
   make(row,'span',p.name+(p.fill?' · Fill-in':''));
   if(self||p.id===data.host)make(row,'em',self?(this.host?'YOU · HOST':'YOU'):'HOST');
   if(bot&&this.host){
    let rm=make(row,'button','×','removeBot');rm.title='Remove '+p.name;
    rm.setAttribute('aria-label',rm.title);rm.onclick=()=>this.send('removeAI',{id:p.id})
   }else if(!bot&&!self&&this.host&&!packed){
    let move=make(row,'button',side?'←':'→','moveMember');move.title='Move '+p.name+' to '+teamNames[1-side];
    move.setAttribute('aria-label',move.title);move.disabled=onSide(data.seats.concat(data.bots),1-side).length>=limit;
    move.onclick=()=>this.send('team',{id:p.id,side:1-side})
   }
  }
  if(this.host){
   let add=make(col,'button',full?'TEAM FULL':'+ ADD AI','addBot');add.id='add'+teamNames[side];
   add.disabled=full;add.onclick=()=>this.send('addAI',{side})
  }
  return col
 }
 take(u,board=false){this.pendingShot=null;this.send('take',{unit:u?.id||0,rev:++this.rev,board})}
 apply(data){
  let s=this.s,prev=s.controlled;
  let {unit,rev,ack}=receive(s,data,this.id);
  this.lastPacket=performance.now();
  if(data.stats)this.showStats(data.stats);
  if(data.report)s.report=data.report;
  if(s.sides[0].out)this.hooks.f.place=null;
  if(this.initial){
   this.initial=false;
   if(!unit)this.hooks.f.selected=s.men.filter(a=>!a.side&&!a.pilot).slice(0,1)
  }
  $('countdown').hidden=!s.countdown;
  if(s.countdown)$('countdown').textContent='DEPLOYING IN '+s.countdown;
  if(rev>=this.rev&&unit!==prev){
   if(prev&&prev.hp<=0&&!s.events.some(e=>e.type==='down'))this.hooks.toast('Unit lost  /  Returning to command');
   this.hooks.switch(unit)
  }
  this.motion.frame(s,unit,ack,this.lastPacket/1000);
  let f=this.hooks.f;
  if(f.screen==='battle'){
   for(let e of s.events)if(e.type==='shot'&&e.from===s.controlled){
    if(!e.coax&&this.pendingShot?.unit===e.from&&this.pendingShot.until>=performance.now()){
     e.presented=true;this.pendingShot=null
    }else recoil(f,s.controlled,e.coax)
   }
   this.hooks.events()
  }else s.events.length=0;
  if(s.over)this.hooks.end()
 }
 // Present a ready trigger press locally. Only the authoritative shot can
 // produce an impact, damage, ammo change or hit marker.
 press(){
  this.input(true);
  const f=this.hooks.f,u=this.s.controlled;
  if(!u||emplaced(this.s,u)||this.s.countdown||u.cd>0||!u.ammo||u.swing||u.vault||f.sprint>.48||f.throwTime>.11||
     this.pendingShot?.until>performance.now()||this.hooks.blocked())return;
  if(u.reload&&!interruptReload(u))return;
  this.pendingShot={unit:u,until:performance.now()+460};
  recoil(f,u);
  this.hooks.report(u)
 }
 input(trigger=false,clear=false,periodic=false){
  if(clear)this.pendingShot=null;
  let u=this.s.controlled;if(!u)return;
  let {keys,f}=this.hooks,stop=clear||f.screen!=='battle'||this.hooks.blocked();
  let mask=stop?0:controls.reduce((n,k,i)=>keys.has(k)?n|1<<i:n,0);
  // Do not queue redundant idle packets. Always send movement, an edge,
  // a view change or a direct action immediately. Heartbeat before idle timeout.
  const last=this.lastInput,now=performance.now();
  const held=!stop&&f.held,aim=!stop&&f.aim,frag=!stop&&!!f.frag;
  const angle=u.kind==='tank'?f.tankYaw??u.angle:u.angle,pitch=u.kind==='tank'?f.tankPitch??u.pitch:u.pitch;
  if(periodic&&last&&last.unit===u.id&&!mask&&!last.keys&&!held&&!last.held&&
     !frag&&!last.frag&&last.aim===aim&&last.clear===stop&&!last.trigger&&
     last.angle===angle&&last.pitch===pitch&&now-this.lastSent<155)return;
  this.lastSent=now;
  this.lastInput={seq:this.motion.input(u),angle,pitch,unit:u.id,keys:mask,trigger:!stop&&trigger,clear:stop,held,aim,frag};
  this.send('input',this.lastInput)
 }
 update(dt){
  let s=this.s,u=s.controlled,{keys,f}=this.hooks;
  if(this.retrySince!=null){
   $('clickAim').hidden=false;
   const hint='Reconnecting…  /  Attempt '+this.attempt;
   if($('clickAim').textContent!==hint)$('clickAim').textContent=hint;
   return
  }
  this.clock-=dt;
  // Keep the average send rate stable at uneven refresh rates. Never send a backlog.
  if(this.clock<=0){this.input(false,false,true);this.clock=Math.max(0,this.clock+1/30)}
  const now=performance.now();this.countFrame(now/1000);
  let lag=this.lastPacket&&now-this.lastPacket>2200;
  $('clickAim').hidden=!(lag||u&&!document.pointerLockElement&&!f.free&&!this.hooks.blocked());
  let hint=lag?'Waiting for the server…':'Click to take control';
  if($('clickAim').textContent!==hint)$('clickAim').textContent=hint;
  if(lag)return;
  // Predict movement locally and converge on server updates. Shots and damage come from the room.
  if(u)drive(s,f,u,this.hooks.blocked()||s.countdown||now-this.lastPacket>350?empty:keys,dt);
  this.motion.draw(s,dt,now/1000);
  // Match the height of the stair treads to the interpolated horizontal pose.
  if(s.ridge)for(const a of s.men)if(a.x<-79&&!a.onRoof)a.deck=levelAt(a.x,a.z,a.deck)
 }
 owner(post){
  return [...this.players,...this.bots].find(p=>posts[p.side]===post)?.name||post
 }
 name(n){return this.players.find(p=>p.id===n)?.name||this.bots?.find(p=>p.id===n)?.name||'P'+n}
}
