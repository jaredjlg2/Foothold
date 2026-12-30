// Private WebGL room with five AI armies, or three other connections and no AI.
const four=process.argv.includes('--four'),size=four?4:6,peers=[];
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8893/';
(async()=>{
 const {UnitStream}=await import('../stream.js'),reader=new UnitStream();
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const p=await browser.newPage({viewport:{width:1280,height:760}});
 const shot=name=>p.screenshot({path:'test/six-'+name+'.jpg',quality:92,timeout:10000});
 const errors=[];let frame,room;
 p.on('websocket',ws=>room=new URL(ws.url()));
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,180))});
 p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload);if(m.type==='frame')frame=reader.decode(m)
 }));
 const waitText=(s,t)=>p.waitForFunction(([s,t])=>document.querySelector(s).textContent.includes(t),[s,t]);
 p.setDefaultTimeout(22000);
 try{
  await p.goto(root,{timeout:85000});
  await p.waitForSelector('#online:visible',{timeout:85000});
  assert.ok((await p.innerText('#footline')).includes('ULTRA V5'));
  await p.click('#online');await p.fill('#callsign','Able');
  assert.equal(await p.isChecked('#listRoom'),false);
  await p.click('#connect');await p.waitForSelector('#ffa:visible');
  await p.click('#ffa');await p.waitForSelector('#seats.six canvas');
  assert.equal(await p.isEnabled('#launch'),false);
  const infantry=process.argv.includes('--infantry');
  assert.ok(await p.isChecked('#allowTanks'));
  if(infantry)await p.uncheck('#allowTanks');
  if(four){
   const WebSocket=require(process.env.WS||'ws');
   room.searchParams.delete('create');
   for(const name of ['Bravo','Charlie','Delta']){
    room.searchParams.set('name',name);
    const peer=new WebSocket(room,{origin:new URL(root).origin});peers.push(peer);
    peer.on('error',e=>errors.push(e.message));
   }
   await waitText('#launch','START 4-WAY');
   assert.equal(await p.locator('.post:not([data-member])').count(),2)
  }else await p.click('#fillTeams');
  await p.waitForSelector('#launch:enabled');
  assert.equal(await p.locator('.post').count(),6);
  assert.equal(await p.inputValue('#battlefield'),'six');
  assert.equal(await p.isChecked('#allowTanks'),!infantry);
  await shot('lobby');console.log(size,'seats ready');
  await p.click('#launch');await p.waitForSelector('#dock:visible');
  await waitText('#objective',size+' of '+size);assert.equal(await p.locator('#objective span').count(),size);await p.keyboard.press('KeyH');
  assert.equal(frame.men.filter(r=>r[1]==='tank').length,infantry?0:size);
  assert.equal(await p.locator('[data-buy=tank]').count(),infantry?0:1);
  await p.click('[data-tab="1"]');assert.equal(await p.locator('[data-buy=motor]').count(),infantry?0:1);await p.click('[data-buy="bunker"]');
  await p.mouse.move(810,376);await waitText('#mid','Facing North');
  await p.keyboard.press('KeyR');await waitText('#mid','Facing East');
  await p.click('#turnNest');await waitText('#mid','Facing South');
  await p.keyboard.press('Shift+KeyR');await waitText('#mid','Facing East');
  await p.mouse.click(900,450);await waitText('#feed','soldier within 10 m');
  await p.mouse.move(810,376);await waitText('#mid','Keep a soldier');
  await shot('nest');await p.mouse.click(810,376);
  await waitText('#queue','MG nest');const nest=frame.bases.find(b=>b.kind==='bunker'&&!b.side);
  assert.equal(nest.facing,1);assert.equal(nest.w,4);assert.equal(nest.d,4.8);
  console.log('MG rotation and server placement verified',nest.x,nest.z);
  await p.keyboard.press('KeyL');await p.waitForSelector('#scoreRows tbody tr');
  assert.equal(await p.locator('#scoreRows tbody tr').count(),size);await shot('score');
  await p.keyboard.press('Escape');await p.keyboard.press('Tab');await p.waitForSelector('#weapon:visible');
  await p.keyboard.press('KeyN');await p.waitForSelector('#fieldmap.expanded');await shot('orders');
  await p.keyboard.press('KeyN');await p.keyboard.press('Tab');await p.waitForSelector('#dock:visible');
  await p.keyboard.press('KeyH');await p.mouse.move(100,360);
  await p.waitForTimeout(1800);await shot('built');
  await p.click('#pause');p.on('dialog',d=>d.accept());await p.click('#restart');
  await p.waitForSelector('#finalScores tbody tr');
  assert.equal(await p.locator('#finalScores tbody tr').count(),size);
  await p.click('#restart');await p.waitForSelector('#seats.six canvas');
  await p.selectOption('#battlefield','saire');await p.waitForSelector('#joinSouth');
  await p.click('#quitLobby');await p.waitForSelector('#deploy:visible');
  assert.equal(await p.isVisible('#error'),false);assert.deepEqual(errors,[]);
  console.log('PASS free-for-all room, score, FPS orders, regroup and return to team play')
 }catch(e){await shot('error').catch(()=>{});throw e}
 finally{for(const peer of peers)peer.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
