// Private end-to-end match. Two real WebGL players plus four independent
// clients speaking the game protocol, all piloting units and sending inputs.
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8893/';
const release=require('../package.json').version;
const single=!!process.env.ONE_VIEW;
const local=root.startsWith('http://127.0.0.1:');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function wait(fn,what,timeout=25000){
 const end=Date.now()+timeout;
 while(Date.now()<end){if(await fn())return;await delay(75)}
 throw Error('Timeout waiting for '+what)
}
(async()=>{
 const {UnitStream}=await import('../stream.js');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const errors=[],states=[],pages=[];
 const stats={};
 const shot=(page,name)=>page.screenshot({path:'test/trios-'+name+'.jpg',quality:92});
 try{
  for(const i of (single?[0]:[0,1])){
   const page=await browser.newPage({viewport:{width:1240,height:756}});
   pages.push(page);page.setDefaultTimeout(25000);
   if(process.env.FAST)await page.addInitScript(()=>localStorage.setItem('foothold.controls',JSON.stringify({performance:true})));
   page.on('pageerror',e=>errors.push(e.message));
   const reader=new UnitStream(),s={bytes:0,raw:0,frames:0,patches:0,ack:0,shots:0,seen:new Set(),gaps:[]};states.push(s);
   page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    const f=JSON.parse(payload);
    if(f.type==='hello')s.id=f.id;
    if(f.type==='lobby')s.lobby=f;
    if(f.type!=='frame')return;
    const changed=!!f.changes;
    s.frame=reader.decode(f);
    const me=f.players.find(q=>q.id===s.id);s.ack=Math.max(s.ack,me.ack);
    if(!f.t||f.over)return;
    if(changed)s.patches++;
    const now=performance.now();if(s.last)s.gaps.push(now-s.last);
    s.last=now;s.start??=now;s.frames++;
    s.bytes+=Buffer.byteLength(payload);s.raw+=Buffer.byteLength(JSON.stringify(f));
    for(const e of f.events)if(e.type==='shot'){s.shots++;s.seen.add(e.from?.id)}
   }))
  }
  const [a,b]=pages,host=states[0];
  async function join(p,url,name){
   await p.goto(url);
   await p.waitForSelector('#online:enabled',{state:'attached',timeout:90000});
   assert.match(await p.textContent('#footline'),new RegExp(release.replaceAll('.','[.]')));
   if(p===a)await p.click('#online');
   await p.waitForSelector('#callsign:visible',{timeout:85000});
   await p.fill('#callsign',name);
   assert.equal(await p.isChecked('#listRoom'),false);
   if(local&&p===a)await p.check('#listRoom');
   await p.click('#connect');await p.waitForSelector('#launch:visible')
  }
  await join(a,root,'Able');const invite=await a.inputValue('#inviteLink');
  assert.ok(invite.startsWith(root+'#join='));
  const key=invite.split('#join=')[1];
  const listing=async n=>{
   if(!local)return;
   await wait(async()=>{
    const rows=await (await a.request.get(root+'room/list')).json();
    const r=rows.find(r=>r.key===key);
    return n?r?.open===n&&r.limit===3:!r
   },'room listing '+n)
  };
  await a.click('#trios');await wait(()=>host.lobby.limit===3,'3v3 mode');
  assert.equal(await a.locator('.vacant').count(),5);assert.ok(await a.isDisabled('#launch'));
  await listing(5);await shot(a,'open');
  await a.selectOption('#battlefield','ridge');await wait(()=>host.lobby.map==='ridge','map');
  await a.click('#fillTeams');await wait(()=>host.lobby.bots.length===5,'fill all AI');
  await listing(5);
  if(!single){
   await join(b,invite,'Baker');
   await wait(()=>host.lobby.bots.length===4&&states[1].lobby?.seats.length===2,'arrival');
   assert.ok(await b.isHidden('#trios'));
   assert.ok(host.lobby.seats[0].side!==host.lobby.seats[1].side);
  }
  console.log(pages.length+' gameplay view(s) verified '+release+'. 3v3 setup passed.');
  const aux=await browser.newPage();
  aux.on('pageerror',e=>errors.push('network driver '+e.message));
  await aux.goto(root+'assets/pave.webp');
  await aux.addScriptTag({content:'window.UnitStream='+UnitStream.toString()});
  await aux.evaluate(({key,single})=>{
   const base=location.origin.replace('http','ws')+'/room/'+key;
   const now=()=>performance.now(),all=window.clients=[];
   for(const name of ['Baker','Charlie','Dog','Echo','Fox'].slice(single?0:1)){
    const socket=new WebSocket(base+'?frames=2&name='+name);
    const reader=new UnitStream();
    const c={socket,name,seq:0,ack:0,shots:0,bytes:0,pings:[],gaps:[],patches:0,frames:0};
    all.push(c);
    const send=(op,p={})=>socket.send(JSON.stringify({...p,op,epoch:c.epoch}));
    socket.onmessage=e=>{
     const msg=JSON.parse(e.data),time=now();
     if(msg.type==='hello')c.id=msg.id;
     if(msg.type==='lobby')c.epoch=msg.epoch;
     if(msg.type==='pong'){c.pings.push(time-c.probe);c.probe=0}
     if(msg.type!=='frame')return;
     if(msg.changes&&msg.t&&!msg.over)c.patches++;
     const f=reader.decode(msg);c.unit=f.players.find(a=>a.id===c.id);
     c.ack=Math.max(c.ack,c.unit.ack);c.t=f.t;
     if(!f.t||f.over)return;
     c.bytes+=e.data.length;c.frames++;
     if(c.last)c.gaps.push(time-c.last);c.last=time;
     c.shots+=f.events.filter(e=>e.type==='shot'&&e.from?.id===c.unit.unit).length;
    };
    c.timer=setInterval(()=>{
     if(!c.unit||!c.t||socket.readyState!==1)return;
     let n=++c.seq;
     if(!c.probe&&n%12===1){c.probe=now();send('ping')}
     const shot=n%22===c.id,side=c.unit.side;
     send('input',{unit:c.unit.unit,seq:n,keys:n%42<21?2:8,angle:(side?Math.PI:0)+.35*Math.sin(n*.035),pitch:.055,aim:true,trigger:shot,held:shot})
    },34)
   }
  },{key,single});
  await wait(()=>states.every(s=>s.lobby?.seats.length===6&&!s.lobby.bots.length),'six seats');
  assert.equal(await a.locator('.company[data-side="1"] .playerRow').count(),3);
  await listing(0);
  const first=host.lobby.seats.find(p=>p.id>2&&p.side===0);
  const other=host.lobby.seats.find(p=>p.id>2&&p.side===1);
  await a.click('[data-member="'+first.id+'"]');await a.click('[data-member="'+other.id+'"]');
  await wait(()=>host.lobby.seats.find(p=>p.id===first.id).side===1,'host swap');
  await shot(a,'full');
  await a.click('#launch');
  await Promise.all(pages.map(p=>p.waitForSelector('#weapon:visible',{timeout:60000})));
  await wait(()=>states.every(s=>s.frame?.countdown>0),'countdown');
  assert.equal(new Set(host.frame.players.map(p=>p.unit)).size,6);
  assert.equal(host.frame.players.filter(p=>p.side===1).length,3);
  assert.equal(host.frame.map,'ridge');
  for(const p of pages){
   await p.mouse.click(620,378);await p.waitForFunction(()=>!!document.pointerLockElement);
   assert.equal(await p.locator('.playerStat').count(),5)
  }
  await wait(()=>states.every(s=>s.frame?.t>.1),'simulation');
  const t0=host.frame.t,at=performance.now();
  const displays=[];
  for(let i=0;i<12;i++){
   for(const p of pages){
    await p.keyboard.up(i%2?'KeyA':'KeyD');
    await p.keyboard.down(i%2?'KeyD':'KeyA');
    await p.mouse.move(i%2?620:650,375);
    await p.mouse.down();await p.mouse.up()
   }
   await delay(850);
   if(i===4||i===10)displays.push(await Promise.all(pages.map(p=>p.innerText('#onlineHUD'))))
  }
  for(const p of pages){await p.keyboard.up('KeyD');await p.keyboard.up('KeyA')}
  const elapsed=(performance.now()-at)/1000,rate=(host.frame.t-t0)/elapsed;
  const peers=await aux.evaluate(()=>clients.map(c=>{
   clearInterval(c.timer);
   return {id:c.id,ready:c.socket.readyState,unit:c.unit.unit,frames:c.frames,ack:c.ack,pings:c.pings,gaps:c.gaps,shots:c.shots,patches:c.patches}
  }));
  const centile=(arr,f)=>Math.round([...arr].sort((a,b)=>a-b)[Math.floor((arr.length-1)*f)]);
  stats.displays=displays;
  stats.simulationRate=+rate.toFixed(3);stats.duration=+elapsed.toFixed(1);
  stats.clients=[...states,...peers].map(c=>({id:c.id,ack:c.ack,updates:c.frames,changes:c.patches,medianGap:centile(c.gaps,.5),p95Gap:centile(c.gaps,.95),maxGap:centile(c.gaps,1),medianPing:c.pings?centile(c.pings,.5):undefined}));
  stats.savings=states.map(c=>Math.round((1-c.bytes/c.raw)*100));
  stats.kbps=states.map(c=>Math.round(c.bytes*8/(c.last-c.start)));
  console.log(JSON.stringify(stats));
  for(const c of [...states,...peers]){
   assert.ok(c.frames>55&&c.ack>35&&c.patches>20,'inactive player '+c.id);
   if(c.ready!=null)assert.equal(c.ready,1)
  }
  assert.ok(rate>.87&&rate<1.15);
  for(const s of states){
   assert.ok(s.shots>0&&s.seen.size>=5,'shared shots');
   assert.equal(s.frame.players.length,6);
   assert.ok(s.raw>s.bytes*1.35)
  }
  for(const p of pages){
   await p.keyboard.press('KeyL');await p.waitForSelector('#liveScores:visible');
   assert.equal(await p.locator('#scoreRows tbody tr').count(),6)
  }
  await shot(b||a,'score');
  for(const p of pages)await p.keyboard.press('KeyL');
  await a.keyboard.press('KeyP');await a.waitForSelector('#restart:visible');
  a.once('dialog',d=>d.accept());await a.click('#restart');
  for(const p of pages)await p.waitForSelector('#finalScores:visible');
  await a.click('#restart');await a.waitForSelector('#launch:visible');
  if(b)await b.waitForSelector('#launch:visible');
  await aux.evaluate(()=>clients.forEach(c=>c.socket.close()));
  if(b)await b.click('#quitLobby');await a.click('#quitLobby');
  assert.deepEqual(errors,[]);console.log('3v3 PASS. Six players, unique spawns, movement, shots, live scores and return to lobby.')
 }catch(e){
  console.error(errors.slice(0,3));
  for(const [i,p] of pages.entries()){
   try{console.error('Player',i+1,(await p.innerText('body')).slice(-370));await shot(p,'error'+i)}catch{}
  }
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
