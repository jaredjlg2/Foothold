// Timing sample for a private 2v2. Four network clients on one Chrome instance.
const {chromium}=require(process.env.PW||'playwright');
const root=process.argv[2]||'http://127.0.0.1:8884/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  let p=await browser.newPage();
  p.on('response',r=>{if(!r.ok()&&!r.url().endsWith('/favicon.ico'))console.log('Unexpected response',r.status())});
  p.on('pageerror',e=>console.error(e.message));
  await p.goto(root+'assets/pave.webp');
  let res=await p.evaluate(async seconds=>{
   const id=crypto.randomUUID().replaceAll('-','').slice(0,24);
   const base=location.origin.replace('http','ws')+'/room/'+id;
   const wait=async(fn,label)=>{
    for(let i=0;i<240;i++){if(fn())return;await new Promise(r=>setTimeout(r,55))}
    throw Error('Timed out on '+label+' '+clients.map(c=>[c.ws.readyState,c.closed,c.hello?.id,c.lobby?.seats.length,c.frame?.t]).join('/'))
   };
   const clients=[];
   function add(i){
    const ws=new WebSocket(base+'?name=Player'+i+(i===1?'&create=1':''));
    const c={ws,send:(op,data)=>ws.send(JSON.stringify({...data,op,epoch:c.lobby.epoch}))};
    clients.push(c);ws.onmessage=e=>{let m=JSON.parse(e.data);c[m.type]=m};
    ws.onclose=e=>c.closed=e.reason;return c
   }
   let host=add(1);
   await wait(()=>host.lobby,'host');
   let second=add(2),third=add(3),fourth=add(4);
   await wait(()=>host.lobby.seats.length===4,'four players');
   second.send('team',{side:1});
   await wait(()=>host.lobby.versus&&!host.lobby.bots.length,'switch');
   
   host.send('split');
   await wait(()=>second.lobby.seats.filter(p=>p.side===1).length===2,'2v2 lobby');
   
   host.send('start');
   await wait(()=>clients.every(c=>c.frame?.players.length===4),'2v2 with four humans');

   await wait(()=>clients.every(c=>c.frame?.t>.2),'opening');
   const ping=[],frames=[],acks=[];
   let last=0,bytes=0,stamp=0,shots=0,observed=0;
   const unit=c=>c.frame.players.find(player=>player.id===c.hello.id).unit;
   host.ws.addEventListener('message',e=>{
    const now=performance.now(),msg=JSON.parse(e.data);
    if(msg.type==='pong'&&stamp){ping.push(now-stamp);stamp=0}
    if(msg.type!=='frame')return;
    if(last)frames.push(now-last);
    last=now;bytes+=e.data.length;
    for(const ev of msg.events){
     if(ev.type!=='shot')continue;
     shots++;
     if(host.firing&&ev.from?.id===host.firing.unit&&now-host.firing.t<850){
      acks.push(now-host.firing.t);host.firing=null
     }
    }
   });
   const start=performance.now(),sim=host.frame.t;
   let n=0;
   const loop=setInterval(()=>{
    const now=performance.now();
    if(!stamp&&n%12===0){stamp=now;host.send('ping')}
    for(let i=0;i<clients.length;i++){
     const c=clients[i],id=unit(c),u=c.frame.men.find(a=>a[0]===id);
     if(!u||c.ws.readyState!==1)continue;
     const trigger=n%26===i*5;
     if(trigger&&c===host){host.firing={unit:id,t:now};observed++}
     c.send('input',{unit:id,keys:n%90<8?2:n%90<16?8:0,angle:u[8]+.002*Math.sin(n*.1),pitch:u[9],aim:true,held:trigger,trigger})
    }
    n++
   },34);
   await new Promise(resolve=>setTimeout(resolve,seconds*1000));clearInterval(loop);
   const elapsed=(performance.now()-start)/1000,rate=(host.frame.t-sim)/elapsed;
   const connected=clients.filter(c=>c.ws.readyState===1).length;
   clients.forEach(c=>c.ws.close());
   await wait(()=>clients.every(c=>c.ws.readyState===3),'close');
   const stats=arr=>{
    arr.sort((a,b)=>a-b);
    const p=q=>Math.round(arr[Math.floor((arr.length-1)*q)]);
    return {n:arr.length,medianMs:p(.5),p95Ms:p(.95),maxMs:p(1)}
   };
   return {connected,seconds:elapsed.toFixed(1),simRate:rate.toFixed(3),inboundKbps:Math.round(bytes*8/1000/elapsed),shots,attempts:observed,ping:stats(ping),frameGap:stats(frames),gapsOver200:frames.filter(x=>x>200).length,shotConfirmation:stats(acks)}
  },Math.max(10,Math.min(60,Number(process.argv[3])||16.5)));
  console.log(res)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
