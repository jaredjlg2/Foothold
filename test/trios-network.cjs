// Six clients without WebGL, for isolating server and network timing.
// Set WS to a local installation of the "ws" package, or install it in the project.
const assert=require('node:assert/strict');
const WebSocket=require(process.env.WS||'ws');
const count=process.argv.includes('--four')?4:6;
const six=count===4||process.argv.includes('--six');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8893/').origin;
const url=origin.replace('http','ws')+'/room/'+crypto.randomUUID().replaceAll('-','').slice(0,24);
const now=()=>performance.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function wait(fn){
 for(let i=0;i<300;i++){if(fn())return;await sleep(50)}
 throw Error('Server timeout')
}
(async()=>{
 const {UnitStream}=await import('../stream.js');
 const seats=[];let timer;
 function add(i){
  const ws=new WebSocket(url+'?frames=2&name=Bench'+i+(i?'':'&create=1'),{origin});
  const read=new UnitStream();
  const c={ws,seq:0,shots:0,bytes:0,full:0,ack:0,gaps:[],ping:[],patches:0};
  seats.push(c);
  c.send=(op,msg)=>ws.send(JSON.stringify({op,epoch:c.lobby?.epoch,...msg}));
  ws.on('message',buf=>{
   const ts=now(),m=JSON.parse(buf);
   if(m.type==='hello')c.id=m.id;
   if(m.type==='lobby')c.lobby=m;
   if(m.type==='pong'){c.ping.push(ts-c.stamp);c.stamp=0}
   if(m.type!=='frame')return;
   const patch=!!m.changes,f=read.decode(m);
   c.frame=f;c.player=f.players.find(p=>p.id===c.id);c.t=f.t;
   if(!f.t||f.over)return;
   if(c.last)c.gaps.push(ts-c.last);
   c.last=ts;c.ack=c.player.ack;c.shots+=f.events.filter(e=>e.type==='shot').length;
   c.bytes+=buf.length;c.full+=JSON.stringify(f).length;if(patch)c.patches++
  });
  return c
 }
 try{
  const host=add(0);await wait(()=>host.lobby);
  if(!six)host.send('trios',{enabled:true});
  host.send('settings',{level:1,front:!six,map:six?'six':'ridge'});
  await wait(()=>host.lobby?.limit===(six?1:3)&&host.lobby?.map===(six?'six':'ridge'));
  for(let i=1;i<count;i++)add(i);
  await wait(()=>host.lobby.ready&&host.lobby.seats.length===count);
  host.send('start');
  if(six){
   const {sectors}=await import('../six.js');
   await wait(()=>seats.every(c=>c.frame?.men));
   assert.equal(new Set(seats.map(c=>c.player.side)).size,count);
   for(const c of seats){
    assert.equal(c.frame.bases.filter(b=>b.kind==='hq').length,count);
    assert.equal(c.lobby.bots.length,0);assert.equal(c.frame.men.length,6*count);
    const own=c.frame.men.filter(u=>u[2]===0);
    assert.equal(own.length,6);c.angle=own[0][8];
    c.send('take',{unit:own[0][0],rev:1});
    const ids=own.slice(1).map(row=>row[0]),side=c.player.side;
    assert.equal(c.frame.sides.filter(t=>!t.empty&&t.tickets===720).length,count);
    assert.equal(c.frame.sides.filter(t=>t.empty&&t.out&&!t.tickets).length,6-count);
    c.send('equip',{ids:[ids[0]],kind:'atKit'});
    for(const [i,flag] of [sectors[side+3],sectors[side+9],sectors[Math.floor(side/2)]].entries()){
     c.send('order',{ids,x:flag.x,z:flag.z,fast:i===1,append:i>0})
    }
   }
   await wait(()=>seats.every(c=>c.player.unit));
   assert.equal(new Set(seats.map(c=>c.player.unit)).size,count);
   await wait(()=>seats.every(c=>c.frame.men.some(r=>r.at(-2)==='atKit')&&
    c.frame.men.filter(r=>r[2]===0&&r.at(-4)?.[6]?.length===2).length===5));
   for(const c of seats)assert.ok(c.frame.men.every(r=>!r[2]||!r.at(-4)))
  }
  await wait(()=>seats.every(c=>c.t>.05));
  const t0=host.t,wall=now();
  timer=setInterval(()=>{
   for(const c of seats){
    const n=++c.seq,fire=n%18===c.id;
    if(!c.stamp&&n%10===1){c.stamp=now();c.send('ping')}
    c.send('input',{seq:n,unit:c.player.unit,angle:(six?c.angle:c.player.side?Math.PI:0)+.22*Math.sin(n*.05),pitch:.09,keys:n%30<15?2:8,aim:true,held:fire,trigger:fire})
   }
  },33);
  await sleep(15000);clearInterval(timer);
  const elapsed=(now()-wall)*.001,rate=(host.t-t0)/elapsed;
  const pct=(a,p)=>Math.round(a.sort((x,y)=>x-y)[Math.floor(p*(a.length-1))]);
  for(const c of seats){
   assert.ok(c.ack>100&&c.patches>100&&c.shots>0);
   assert.equal(c.ws.readyState,1)
  }
  const ping=seats.flatMap(c=>c.ping),gap=seats.flatMap(c=>c.gaps);
  console.log(JSON.stringify({clients:seats.length,rate:+rate.toFixed(3),packets:gap.length,medianPing:pct(ping,.5),p95Ping:pct(ping,.95),medianGap:pct(gap,.5),p95Gap:pct(gap,.95),maxGap:pct(gap,1),gapsOver200:gap.filter(g=>g>200).length,bandwidthKbps:Math.round(host.bytes*8/elapsed/1000),savedPct:Math.round((1-host.bytes/host.full)*100)}));
  host.send('finish');await sleep(200);
  assert.ok(rate>.92&&rate<1.08)
 }finally{clearInterval(timer);for(const c of seats)c.ws.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
