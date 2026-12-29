// Four live connections on an otherwise empty same-origin document. No WebGL required.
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
    for(let i=0;i<160;i++){if(fn())return;await new Promise(r=>setTimeout(r,55))}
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
   let second=add(2);
   await wait(()=>second.lobby?.seats.length===2,'guest');
   second.send('start');await new Promise(r=>setTimeout(r,400));
   if(host.frame)throw Error('Non-host started a game');
   host.send('start');await wait(()=>second.frame?.t>0,'start');
   let third=add(3),fourth=add(4);
   await wait(()=>fourth.frame?.players.length===4&&third.frame?.players.length===4,'mid-match players');
   if(new Set(third.frame.players.map(p=>p.unit)).size!==4)throw Error('Duplicated control');
   let extra=add(5);await wait(()=>extra.closed?.includes('four'),'capacity');
   host.ws.close();await wait(()=>second.lobby.host===2&&second.frame.players.length===3,'handoff');
   let back=add(6);await wait(()=>back.frame?.players.length===4,'rejoin');
   let start=back.frame.t;await wait(()=>second.frame.t>start+1&&back.frame.t>start+1,'shared clock');
   clients.forEach(c=>c.ws.close());
   return 'Four distinct units, two late joins, host-only start, capacity limit, host transfer and rejoin passed.'
  });
  console.log(res)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
