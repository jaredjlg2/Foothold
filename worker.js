import {isFFA} from './frontiers.js';
import {DurableObject} from 'cloudflare:workers';
import {isTheater} from './theaters.js';
import {Teams} from './teams.js';
import {saveMatch,restoreMatch,stopInput,diagnostic,GRACE,INTERVAL,SAVE_KEY} from './recovery.js';
import {Match} from './match.js';
import {UnitStream} from './stream.js';
import {recordStats,playerStats} from './stats.js';

// A separate object in the existing namespace stores only waiting, listed rooms.
// Its name cannot be used as a 24-character room key.
const directory=env=>env.ROOMS.getByName('open-lobbies-v1');
export default {
 async fetch(request,env){
  let url=new URL(request.url);
  if(!url.pathname.startsWith('/room/'))return env.ASSETS.fetch(request);
  if(url.pathname==='/room/list'&&request.method==='GET'){
   const rooms=await directory(env).openRooms();
   return Response.json(rooms,{headers:{'Cache-Control':'no-store'}})
  }
  if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});
  if(request.headers.get('Origin')!==url.origin)return new Response('Wrong origin',{status:403});
  let code=url.pathname.slice(6);
  if(!/^[a-f0-9]{24}$/.test(code))return new Response('Invalid invite',{status:400});
  return env.ROOMS.getByName(code).fetch(request)
 }
};

export class Fireteam extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  this.incident=crypto.randomUUID();this.failures=0;
  this.teams=new Teams();this.seats=this.teams.people;this.streams=Array.from({length:6},()=>new UnitStream());this.game=null;this.timer=null;this.epoch=0
 }
 // These RPC methods are only invoked by this Worker. There is no public write route.
 async putRoom(key,row){
  if(!row)return this.ctx.storage.delete(key);
  await this.ctx.storage.put(key,{...row,updated:Date.now()})
 }
 async openRooms(){
  const rows=await this.ctx.storage.list(),now=Date.now(),out=[];
  for(const [key,{updated,...row}] of rows){
   if(now-updated>35000){await this.ctx.storage.delete(key);continue}
   out.push({key,...row})
  }
  return out.slice(0,100)
 }
 publish(){
  const host=this.seats.get(this.host);
  const visible=this.listed&&host&&!this.game&&this.teams.open>0;
  if(!visible&&!this.advertised)return;
  this.advertised=!!visible;
  const key=this.key,row=visible?{host:host.name,limit:this.teams.limit,open:this.teams.open,players:this.seats.size,bots:this.teams.bots.length,front:this.front,map:this.map,town:this.town}:null;
  // Serialize visibility changes, even during a rapid launch and regroup.
  this.notice=(this.notice||Promise.resolve()).then(()=>directory(this.env).putRoom(key,row))
   .catch(()=>{this.advertised=false});
  this.ctx.waitUntil(this.notice)
 }
 report(phase,error){
  const now=Date.now();
  this.errors??=new Map();
  if(now-(this.errors.get(phase)||0)<10000)return;
  this.errors.set(phase,now);
  console.error(diagnostic(this,phase,error))
 }
 guard(phase,fn){
  try{fn()}catch(error){
   this.report(phase,error);
   if(phase==='advance'&&this.game){
    // A failing tick must never escape the timer and end every socket.
    try{
     if(!this.saved||this.saved.epoch!==this.epoch||++this.failures>2)throw error;
     this.game=restoreMatch(this.saved.data);
     this.last=Date.now();this.resetStreams();
     for(const p of this.seats.values())this.hello(p,true);
     this.lobby();this.sendFrames();
     this.broadcast('Room recovered from a recent save')
    }catch(failed){
     this.report('rollback',failed);this.endFault()
    }
   }else if(phase==='command')this.resetStreams()
  }
 }
 endFault(){
  clearInterval(this.timer);this.game=null;this.clearSave();
  this.teams.spread();this.lobby();
  this.broadcast('Match stopped after a server error. The lobby is still open.')
 }
 broadcast(text){
  for(const p of this.seats.values())this.send(p.ws,JSON.stringify({type:'notice',text}))
 }
 resetStreams(){
  for(const stream of this.streams)stream.reset();
  this.statsAt=0
 }
 clearSave(){
  this.saved=null;
  this.ctx.storage.delete(SAVE_KEY).catch(e=>this.report('delete',e))
 }
 checkpoint(force=false){
  const now=Date.now();
  if(!this.game||this.game.s.over||!this.seats.size)return;
  if(!force&&now-(this.saveAt||0)<INTERVAL)return;
  this.saveAt=now;
  this.guard('checkpoint',()=>{
   const {epoch,map,host,front,level,town,tanks,opened,activity,incident}=this;
   const seats=this.teams.humans.map(({id,side,name,secret,away,compact})=>({id,side,name,secret,away,compact}));
   const snap={epoch,map,host,front,level,town,tanks,opened,activity,incident,seats,
    at:now,bots:this.teams.bots,limit:this.teams.limit,data:saveMatch(this.game)};
   this.saved=snap;
   this.ctx.storage.put(SAVE_KEY,snap,{allowUnconfirmed:true}).catch(e=>this.report('save',e));
   if(!this.cleanupAt||this.cleanupAt<now+60000){
    this.cleanupAt=now+120000;
    this.ctx.storage.setAlarm(this.cleanupAt).catch(e=>this.report('cleanup',e))
   }
  })
 }
 async alarm(){
  if(!this.game)await this.ctx.storage.delete(SAVE_KEY)
 }
 startClock(){
  clearInterval(this.timer);
  this.last=Date.now();this.earlyFrame=0;
  this.timer=setInterval(()=>this.guard('advance',()=>this.advance()),66)
 }
 monitorSeats(){
  clearInterval(this.monitor);
  this.monitor=setInterval(()=>this.guard('monitor',()=>this.check()),2000)
 }
 hello(p,resumed=false){
  this.send(p.ws,JSON.stringify({type:'hello',id:p.id,resumed,secret:p.secret,
   rev:this.game?.players.get(p.id)?.rev||0}))
 }
 bind(p,ws){
  const previous=p.ws;
  p.ws=ws;p.seen=p.window=Date.now();p.count=0;p.away=0;
  ws.addEventListener('message',e=>{
   if(p.ws===ws)this.guard('command',()=>this.message(p,e.data))
  });
  const close=()=>this.guard('close',()=>{
   if(p.ws!==ws||this.seats.get(p.id)!==p)return;
   p.ws=null;
   if(!p.secret||!this.game||this.game.s.over)return this.drop(p);
   p.away=Date.now();stopInput(this.game.players.get(p.id));
   this.lobby()
  });
  ws.addEventListener('close',close);ws.addEventListener('error',close);
  try{previous?.close(4001,'Session replaced.')}catch{}
 }
 async resume(ws,key,raw){
  if(typeof raw!=='string'||raw.length>160)return;
  let token;try{token=JSON.parse(raw).resume}catch{return}
  if(typeof token!=='string'||token.length!==36)return;
  const now=Date.now();
  if(!this.seats.size){
   const snap=await this.ctx.storage.get(SAVE_KEY);
   if(!this.seats.size){
    if(!snap||now-snap.at>GRACE+INTERVAL||!snap.seats.some(p=>p.secret===token&&now-(p.away||snap.at)<GRACE))return;
    const recovered=restoreMatch(snap.data);
    for(const field of ['epoch','map','host','front','level','town','tanks','opened','activity','incident'])this[field]=snap[field];
    this.key=key;this.listed=false;this.saved=snap;this.game=recovered;
    this.teams.limit=snap.limit;this.teams.bots=snap.bots;
    for(const p of snap.seats)this.seats.set(p.id,{...p,away:p.away||snap.at});
    this.resetStreams();this.monitorSeats();this.startClock()
   }
  }
  const p=this.teams.humans.find(p=>p.secret===token);
  if(!p||p.away&&now-p.away>=GRACE||ws.readyState!==1)return;
  this.bind(p,ws);this.streams[p.side].reset();
  this.hello(p,true);this.lobby();
  if(this.game){this.statsAt=0;this.sendFrames()}
  return true
 }
 fetch(request){
  let url=new URL(request.url),creating=url.searchParams.has('create');
  let [browser,ws]=Object.values(new WebSocketPair());
  ws.accept();
  let fail=reason=>{ws.close(4001,reason);return new Response(null,{status:101,webSocket:browser})};
  if(url.searchParams.has('resume')){
   // Authenticate in the first WS message. Secrets never enter URLs or directory rows.
   const timeout=setTimeout(()=>{try{ws.close(4001,'Reconnection timed out.')}catch{}},5000);
   ws.addEventListener('message',e=>{
    clearTimeout(timeout);
    this.resume(ws,url.pathname.slice(6),e.data).then(ok=>{
     if(!ok)ws.close(4001,'Your reserved place has expired.')
    }).catch(err=>{this.report('resume',err);try{ws.close(1011,'Retry connection')}catch{}})
   },{once:true});
   return new Response(null,{status:101,webSocket:browser})
  }
  if(creating&&this.seats.size)return fail('This room already exists.');
  if(!creating&&!this.seats.size)return fail('Room closed. Ask for a fresh invite.');
  if(url.searchParams.has('open')&&(!this.listed||this.game))return fail('This room is no longer listed. Choose another room.');
  if(this.teams.ffa&&(this.game||this.seats.size>=6))return fail(this.game?'This free-for-all has started.':'All six posts are occupied.');
  if(this.seats.size>=this.teams.capacity)return fail('Both teams are full.');
  let name=(url.searchParams.get('name')||'').normalize('NFKC').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,16);
  if(!name)return fail('Enter a callsign with letters or numbers.');
  let id=[1,2,3,4,5,6,7,8].find(i=>!this.seats.has(i));
  if(!this.seats.size){
   this.key=url.pathname.slice(6);this.listed=url.searchParams.get('list')==='1';
   this.host=id;this.level=-2;this.tanks=true;this.front=true;this.map='saire';this.town=false;this.opened=Date.now();this.activity=this.opened;
   this.monitorSeats()
  }
  let p={id,name,secret:url.searchParams.has('recover')?crypto.randomUUID():null,compact:url.searchParams.get('frames')==='2'};
  if(!this.teams.join(p,this.game))return fail(this.game&&!this.game.versus?'All team slots are filled.':'Both teams are full.');
  this.bind(p,ws);
  this.game?.add(id,p.side,name);
  this.streams[p.side].reset();
  this.hello(p);this.checkpoint(true);
  this.lobby();
  if(this.game?.s.over)this.sendFrames();
  return new Response(null,{status:101,webSocket:browser})
 }
 send(ws,str){
  if(ws?.readyState===1)try{ws.send(str)}catch{try{ws.close()}catch{}}
 }
 sendFrames(){
  const now=Date.now(),data=this.game.frames();
  // Bundle the small room roster with one update per second.
  if(this.game.s.over||!this.statsAt||now-this.statsAt>=1000){
   this.statsAt=now;
   const stats=playerStats(this.seats.values(),this.epoch,now);
   const report=this.game.s.scores.report(this.game.s);
   for(const frame of data)if(frame){frame.stats=stats;frame.report=report}
  }
  // Encode only once per team. Older clients get the original complete rows.
  const large=this.teams.ffa||this.teams.trios||this.seats.size>4;
  const frames=data.map((frame,k)=>{
   if(!frame)return null;
   const stream=this.streams[k];
   if(large&&this.teams.humans.every(p=>p.side!==k||p.compact))return JSON.stringify(stream.encode(frame));
   stream.reset();return JSON.stringify(frame)
  });
  for(let p of this.seats.values())this.send(p.ws,frames[p.side])
 }
 get effectiveLevel(){
  return this.teams.versus&&this.level<0?1:this.level
 }
 lobby(){
  this.publish();
  const data=JSON.stringify({type:'lobby',host:this.host,listed:!!this.listed,level:this.game?.s.level??this.effectiveLevel,
   front:this.front,map:this.map,town:this.town,tanks:this.tanks,playing:!!this.game,epoch:this.epoch,versus:this.game?.versus??this.teams.versus,
   ready:this.teams.ready,limit:this.teams.limit,open:this.teams.open,bots:this.teams.bots,
   seats:this.teams.humans.map(({id,name,side})=>({id,name,side}))});
  for(let {ws} of this.seats.values())this.send(ws,data)
 }
 drop(p){
  if(this.seats.get(p.id)!==p)return;
  this.seats.delete(p.id);this.game?.remove(p.id);
  if(!this.game)this.teams.spread();
  if(!this.seats.size){
   this.listed=false;this.publish();
   clearInterval(this.timer);clearInterval(this.monitor);
   this.timer=null;this.game=null;this.clearSave();this.teams=new Teams();this.seats=this.teams.people;return
  }
  if(this.host===p.id){this.host=this.seats.keys().next().value;this.listed=false}
  this.checkpoint(true);this.lobby()
 }
 disconnect(p,reason){
  try{p.ws.close(4001,reason)}catch{}
  this.drop(p)
 }
 check(){
  if(!this.game)this.publish();
  let now=Date.now();
  for(let p of this.seats.values()){
   if(p.away){if(!this.game||now-p.away>=GRACE)this.drop(p);continue}
   if(now-p.seen>60000)this.disconnect(p,'Connection timed out.');
   else if(now-this.activity>600000||now-this.opened>10800000)this.disconnect(p,'Room expired. Create a new room to play again.')
  }
 }
 message(p,str){
  if(this.seats.get(p.id)!==p)return;
  const now=Date.now();p.seen=now;
  if(now-p.window>=1000){p.window=now;p.count=0}
  if(typeof str!=='string'||str.length>4096||++p.count>115)return this.disconnect(p,'Too many commands.');
  let m;try{m=JSON.parse(str)}catch{return}
  if(!m||typeof m.op!=='string')return;
  if(m.op==='leave')return this.disconnect(p,'Left room.');
  if(m.op==='ping'){this.send(p.ws,'{"type":"pong"}');return}
  if(m.op==='stats'){
   if(this.game&&!this.game.s.over)recordStats(p,m,this.epoch,now);
   return
  }
  if(m.op!=='input'||m.keys||m.held||m.aim||m.trigger)this.activity=now;
  if(!this.game&&this.teams.edit(p.id,this.host,m)){this.lobby();return}
  if(p.id===this.host){
   if(m.op==='listing'&&!this.game&&typeof m.listed==='boolean'){
    this.listed=m.listed;this.lobby();return
   }
   if(m.op==='settings'&&!this.game&&[-2,-1,0,1,2].includes(m.level)){
    if(!this.teams.freeForAll(isFFA(m.map))){this.lobby();return}
    if(typeof m.tanks==='boolean')this.tanks=m.tanks;
    this.level=m.level;this.front=!this.teams.ffa&&!!m.front;
    this.map=this.teams.ffa||isTheater(m.map)||m.map==='ridge'?m.map:'saire';
    this.town=this.map==='ridge'&&this.front&&m.town===true;
    this.lobby();return
   }
   if(m.op==='start'&&!this.game&&this.teams.ready){
    this.epoch++;this.failures=0;this.resetStreams();
    this.game=new Match(this.effectiveLevel,this.front,this.teams.humans,this.teams.bots,this.map,this.town,this.tanks);
    this.game.s.countdown=this.game.versus?5:0;
    this.startClock();this.lobby();this.sendFrames();this.checkpoint(true);return
   }
   if(m.op==='finish'&&this.game&&m.epoch===this.epoch&&!this.game.s.over){
    clearInterval(this.timer);this.timer=null;
    this.game.s.countdown=0;
    this.game.s.over={winner:-1,why:'Match ended by host'};
    this.sendFrames();this.clearSave();return
   }
   if(m.op==='regroup'&&this.game&&m.epoch===this.epoch&&(this.game.s.over||m.end===true)){
    clearInterval(this.timer);this.timer=null;this.game=null;this.clearSave();this.teams.spread();this.lobby();return
   }
  }
  if(!this.game||m.epoch!==this.epoch)return;
  if(this.game.s.countdown>0){
   if(m.op==='input'){m.trigger=m.held=false;m.keys=0}
   else if(!['take','order','build','train','equip','squad','pose'].includes(m.op))return
  }
  let text=this.game.action(p.id,m);
  if(text)this.send(p.ws,JSON.stringify({type:'notice',text}));
  // A ready trigger can bring the next simulation frame forward. Keep a
  // room-wide limit and account for the elapsed time only once.
  if(m.op==='input'&&m.trigger===true&&now-this.last>=16&&now-this.earlyFrame>=100){
   const player=this.game.players.get(p.id),u=player?.unit;
   if(u&&u.id===m.unit&&player.hands.trigger>0&&u.cd<=0&&u.ammo>0&&!u.reload){
    this.earlyFrame=now;this.guard('advance',()=>this.advance())
   }
  }
 }
 advance(){
  if(!this.game)return;
  let now=Date.now();
  if(!this.teams.humans.some(p=>p.ws)){this.last=now;return}
  if(now-this.last<16)return;
  let elapsed=Math.min(.18,(now-this.last)/1000);this.last=now;
  const steps=Math.ceil(elapsed*32);
  if(this.game.s.countdown>0)this.game.s.countdown=Math.max(0,this.game.s.countdown-elapsed);
  else for(let i=0;i<steps;i++)this.game.step(elapsed/steps);
  this.sendFrames();
  if(this.game.s.over){clearInterval(this.timer);this.timer=null;this.clearSave()}
  else this.checkpoint()
 }
}
