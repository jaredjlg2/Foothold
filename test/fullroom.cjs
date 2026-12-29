// Exercise human team allocation and server rules on eight simultaneous sockets.
const {chromium}=require(process.env.PW||'playwright');
const root=process.argv[2]||'http://127.0.0.1:8884/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  let p=await browser.newPage();
  p.on('console',m=>console.log(m.text().slice(0,220)));
  p.on('pageerror',e=>console.error(e.message));
  await p.goto(root+'assets/pave.webp');
  let res=await p.evaluate(async()=>{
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
   second.send('addAI',{side:1});second.send('start');
   host.send('split');
   await wait(()=>second.lobby.seats.filter(p=>p.side===1).length===2,'2v2 lobby');
   if(host.frame||host.lobby.bots.length)throw Error('Guest changed host settings');
   host.send('start');
   await wait(()=>clients.every(c=>c.frame?.players.length===4),'2v2 with four humans');
   function validate(){
    for(let c of clients){
     let f=c.frame;
     let me=f.players.find(p=>p.id===c.hello.id);
     if(f.side!==me.side||!me.unit)throw Error('Wrong side');
     let row=f.men.find(r=>r[0]===me.unit);
     if(!row||row[2]!==0)throw Error('Not in friendly unit');
     for(let q of f.players){
      let u=f.men.find(r=>r[0]===q.unit);
      if((q.side===me.side)!==(u[2]===0))throw Error('Incorrect perspective')
     }
    }
   }
   validate();
   const north=clients.find(c=>c.frame.side===1);
   const south=clients.find(c=>!c.frame.side);
   const own=c=>c.frame.players.find(q=>q.id===c.hello.id).unit;
   const before=own(south);south.send('take',{unit:own(north),rev:1});
   await wait(()=>south.frame.players.find(q=>q.id===south.hello.id).rev===1,'denied takeover');
   if(before!==own(south))throw Error('Occupied opponent was taken');
   host.send('regroup',{end:true});await wait(()=>clients.every(c=>!c.lobby.playing),'regroup');
   for(let i=5;i<=8;i++){add(i);await wait(()=>host.lobby.seats.length===i,'filling seats')}
   let extra=add(9);await wait(()=>extra.closed?.includes('full'),'room capacity');clients.pop();
   let a=host.lobby.seats.find(p=>p.side===0),b=host.lobby.seats.find(p=>p.side===1);
   host.send('swap',{a:a.id,b:b.id});
   await wait(()=>host.lobby.seats.find(p=>p.id===a.id).side===1,'swap');
   clients.forEach(c=>c.frame=null);host.send('start');
   await wait(()=>clients.every(c=>c.frame?.players.length===8),'4v4');
   validate();
   await wait(()=>clients.every(c=>c.frame?.t>.2),'synchronized deployment');
   if(new Set(host.frame.players.map(p=>p.unit)).size!==8)throw Error('Duplicated unit');
   host.ws.close();await wait(()=>second.lobby.host!==1&&second.frame.players.length===7,'handoff');
   clients.shift();
   let newcomer=add(10);
   await wait(()=>newcomer.frame?.players.length===8,'refill open spot');
   if(newcomer.frame.side!==host.frame.side)throw Error('Joined wrong team');
   clients.forEach(c=>c.ws.close());
   await wait(()=>clients.every(c=>c.ws.readyState===3),'close');
   return '2v2 and 4v4 passed with four and eight player connections, team swap, ownership, host transfer, occupancy and mid-match join.'
  });
  console.log(res)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
