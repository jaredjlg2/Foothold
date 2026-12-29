const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8884/';
(async()=>{
 const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 const errors=[];
 let a,b,frames=[[],[]];
 const shot=(p,n)=>p.screenshot({path:'test/versus-'+n+'.jpg',quality:90});
 try{
  for(let i=0;i<2;i++){
   let p=await chrome.newPage({viewport:{width:1240,height:756}});if(i===0)a=p;else b=p;
   p.setDefaultTimeout(25000);
   // Keep the host undelayed. Apply jitter and 150+ ms of added latency
   // to only the guest, preserving WebSocket order in each direction.
   if(i===1&&process.env.SLOW_GUEST)await p.addInitScript(()=>{
    // Render the guest at half refresh to catch a mirrored local FPS label.
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(()=>raf(cb));
    const schedule=()=>{
     let n=0,until=0;
     return fn=>{
      const now=performance.now();
      until=Math.max(until,now+75+(++n%9===0?69:n%4*6));
      setTimeout(fn,until-now)
     }
    };
    window.WebSocket=class extends WebSocket{
     outbound=schedule();
     inbound=schedule();
     send(data){this.outbound(()=>{if(this.readyState===1)super.send(data)})}
     set onmessage(fn){super.onmessage=e=>this.inbound(()=>fn.call(this,e))}
    }
   });
   p.on('pageerror',e=>{errors.push(e.message);console.error('Error',i,e.message.slice(0,200))});
   p.on('console',m=>{if(m.type()==='error')console.error('Console',i,m.text().slice(0,140))});
   p.on('websocket',w=>w.on('framereceived',({payload})=>{
    const data=JSON.parse(payload);if(data.type==='frame'){let list=frames[i];list.push(data);if(list.length>250)list.shift()}
    if(data.type==='notice')console.log(i,data.text)
   }))
  }
  await a.goto(root);await a.waitForSelector('#online:visible',{timeout:80000});
  if(process.env.EXPECT_VERSION){
   const version=process.env.EXPECT_VERSION;
   assert.ok((await a.content()).includes(version),'missing release '+version);console.log('Serving game',version)
  }await shot(a,'title');
  const browse=!!process.env.TEST_BROWSE;
  await a.click('#online');await a.fill('#callsign','Fox');
  assert.ok(!await a.isChecked('#listRoom'));
  if(browse)await a.check('#listRoom');
  await a.click('#connect');
  await a.waitForSelector('#inviteLink:visible');let link=await a.inputValue('#inviteLink');
  assert.ok(link.startsWith(root+'#join='));await a.selectOption('#enemyLevel','-1');
  const key=link.split('#join=')[1];
  const listed=async wanted=>{
   for(let n=0;n<24;n++){
    let resp=await a.request.get(root+'room/list');
    assert.equal(resp.status(),200);
    if((await resp.json()).some(row=>row.key===key)===wanted)return;
    await a.waitForTimeout(150)
   }
   throw Error('Expected listed='+wanted)
  };
  await listed(browse);
  await b.goto(browse?root:link);
  if(browse){await b.waitForSelector('#online:visible',{timeout:80000});await b.click('#online')}
  await b.waitForSelector('#callsign:visible',{timeout:80000});
  if(process.env.EXPECT_VERSION){
   const foot=await b.innerText('#footline');
   assert.ok((await b.content()).includes(process.env.EXPECT_VERSION),'Guest received wrong build '+foot);
   console.log('Guest verified',process.env.EXPECT_VERSION)
  }
  await b.fill('#callsign','Baker');
  if(browse){
   const entry=b.locator('.openRoom').filter({hasText:'Fox'}).locator('button[data-room="'+key+'"]');
   await entry.waitFor();await shot(b,'browser');
   await a.uncheck('#listLive');await listed(false);
   await b.click('#refreshRooms');await entry.waitFor({state:'hidden'});
   await a.check('#listLive');await listed(true);
   await b.click('#refreshRooms');await entry.click()
  }else await b.click('#connect');
  await b.waitForSelector('#launch:visible');assert.ok(await b.isDisabled('#launch'));
  await a.getByText('Baker',{exact:true}).waitFor();await shot(a,'lobby');
  assert.ok(await b.isHidden('#liveListing'));
  if(browse)console.log('Discovered and joined via host callsign. Listing toggle passed.');
  assert.equal(await b.inputValue('#enemyLevel'),'-1');await a.selectOption('#enemyLevel','-2');
  const score=(p,txt)=>p.waitForFunction(value=>document.querySelector('#matchup').textContent===value,txt);
  await b.click('#joinNorth');await score(a,'1 v 1');await a.waitForSelector('[data-side="1"] [data-member="2"]');
  assert.equal(await a.locator('.removeBot').count(),0);
  assert.equal(await b.locator('.addBot').count(),0);
  if(process.env.IRON){
   const setting=(p,id,value)=>p.waitForFunction(([id,v])=>document.getElementById(id).value===v,[id,value]);
   assert.ok(await b.isDisabled('#battlefield'));
   await a.selectOption('#battlefield','ridge');await setting(b,'battlefield','ridge');
   await a.selectOption('#spawnMode','village');await setting(b,'spawnMode','village');
   await a.selectOption('#battlefield','saire');await setting(b,'battlefield','saire');await setting(b,'spawnMode','front');
   await a.selectOption('#battlefield','ridge');await setting(b,'battlefield','ridge');
   if(process.env.IRON==='village'){await a.selectOption('#spawnMode','village');await setting(b,'spawnMode','village')}
   console.log('Guest follows host map and deployment changes.')
  }
  await shot(a,'duel');
  await a.click('#launch');
  await Promise.all([a,b].map(p=>p.waitForSelector('#weapon:visible')));
  let frame=i=>frames[i].at(-1),unit=(i=0)=>frame(i).players.find(q=>q.id===i+1).unit;
  const check=async fn=>{for(let j=0;j<125;j++){if(fn())return;await a.waitForTimeout(65)}throw Error('Timed out waiting for '+fn.toString())};
  await check(()=>frame(1)?.countdown>0);
  await listed(false);
  if(process.env.IRON){
   for(let i=0;i<2;i++){
    assert.equal(frame(i).map,'ridge');
    const row=frame(i).men.find(r=>r[0]===unit(i));
    assert.equal(Math.abs(row[4]),process.env.IRON==='village'?21:19);
    assert.match(await [a,b][i].title(),/Iron Ridge/)
   }
  }
  assert.equal(frame(0).side,0);assert.equal(frame(1).side,1);
  const unitRow=(view,id)=>frame(view).men.find(r=>r[0]===id);
  let id=unit(1),foe=unit(0);
  assert.equal(unitRow(1,id)[2],0);assert.equal(unitRow(1,foe)[2],1);
  assert.equal(unitRow(0,id)[2],1);assert.equal(unitRow(0,foe)[2],0);
  await b.mouse.click(620,378);await b.waitForFunction(()=>!!document.pointerLockElement);
  for(const p of [a,b])assert.match(await p.textContent('#onlineHUD'),/PING \d+ ms .* FPS$/);
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>{
   const cells=document.querySelectorAll('.playerStat span');
   return cells.length===2&&[...cells].every(el=>/^\d+ /.test(el.textContent))
  })));
  assert.match(await a.textContent('.playerStat b'),/P2 +Baker/);
  assert.match(await b.textContent('.playerStat b'),/P1 +Fox/);
  const remote=await a.locator('.playerStat span').allTextContents();
  console.log('Host sees Baker',remote);
  await shot(a,'peerstats');
  await b.keyboard.press('KeyI');await b.waitForSelector('#playerStats',{state:'hidden'});
  assert.ok(await b.isVisible('#onlineHUD'));
  await b.keyboard.press('KeyI');await b.waitForSelector('#playerStats:visible');
  await shot(b,'north');await check(()=>frame(1).t>.12);
  if(process.env.SLOW_GUEST){
   const labels=await Promise.all([a,b].map(p=>p.textContent('#onlineHUD')));
   console.log('Rendered displays',labels);
   assert.ok(Number(labels[1].match(/PING (\d+)/)[1])>=140);
   assert.match(labels[1],/\d+ FPS/);
   assert.ok(parseInt(remote[0])>=140);assert.ok(parseInt(remote[1])<40);
   const z=unitRow(1,id)[4];
   await Promise.all([a.keyboard.down('KeyD'),b.keyboard.down('KeyW')]);
   await b.waitForTimeout(465);await Promise.all([a.keyboard.up('KeyD'),b.keyboard.up('KeyW')]);
   await check(()=>Math.abs(unitRow(1,id)?.[4]-z)>1)
  }
  if(process.env.IRON){
   await a.waitForTimeout(1600);
   console.log('In play',await Promise.all([a,b].map(p=>p.innerText('#onlineHUD'))))
  }
  await b.mouse.down();await b.waitForTimeout(130);await b.mouse.up();
  await check(()=>frames[0].some(data=>data.events.some(e=>e.type==='shot'&&e.from?.id===id)));
  await b.keyboard.press('KeyN');await b.waitForSelector('#fieldPanel:visible');
  await b.keyboard.press('Digit6');await b.keyboard.press('Digit3');
  await check(()=>frame(1).men.some(r=>!r[2]&&r[3]>90&&r.at(-2)?.[4]));
  if(process.env.IRON)assert.match(await b.innerText('#fieldPanel'),/Hill 317/i);
  assert.ok(!frame(0).men.some(r=>r[2]&&r.at(-2)?.[4]));
  await shot(b,'orders');
  await b.keyboard.press('Tab');await b.waitForSelector('#dock:visible');
  await b.keyboard.press('KeyH');await b.waitForTimeout(250);await shot(b,'base');
  await b.click('[data-buy="rifle"]');
  await check(()=>frame(1).bases.some(r=>!r.side&&r.z<0&&r.queue.length));
  assert.ok(frame(0).bases.every(r=>r.side===0||!r.queue.length));
  console.log('1v1 passed. Opposing teams, countdown, live shot, North orders, HQ and private production.');
  async function checkKillColumns(p,selector){
   const rows=await p.locator(selector+' tbody tr').evaluateAll(rows=>rows.map(row=>
    ['direct','troops','kills'].map(key=>row.querySelector('td[data-stat="'+key+'"]').textContent)));
   assert.ok(rows.length>=2);
   for(const [first,troops,total] of rows){
    assert.match(first,/^\d+$/);assert.match(troops,/^\d+$/);
    assert.equal(+first + +troops,Number(total))
   }
   assert.equal(await p.locator(selector+' thead th[data-stat=direct]').count(),2)
  }
  async function regroup(){
   await a.keyboard.press('KeyP');await a.waitForSelector('#restart:visible');
   a.once('dialog',d=>d.accept());await a.click('#restart');
   for(const p of [a,b]){
    await p.waitForSelector('#finalScores:visible');
    await checkKillColumns(p,'#finalScores');
    assert.equal(await p.innerText('#heading'),'MATCH ENDED');
    assert.equal(await p.locator('#finalScores tr.mine').count(),1)
   }
   assert.equal(await a.innerText('#finalScores .home tbody tr:first-child td:first-of-type'),await b.innerText('#finalScores .away tbody tr:first-child td:first-of-type'));
   await shot(a,'report');
   await a.click('#restart');await a.waitForSelector('#launch:visible');await b.waitForSelector('#launch:visible')
  }
  await regroup();await listed(browse);
  await a.click('#allies');await score(a,'2 v 1');await a.click('#splitTeams');await score(a,'1 v 1');
  await a.click('#addSouth');await score(b,'2 v 1');await a.click('#addNorth');await score(a,'2 v 2');
  await a.locator('[data-side="1"] .removeBot').click();await score(a,'2 v 1');
  await a.click('#addNorth');await score(a,'2 v 2');
  await a.selectOption('#spawnMode','base');await a.selectOption('#enemyLevel','1');await shot(a,'teams');
  await b.setViewportSize({width:900,height:600});await shot(b,'compact');
  frames=[[],[]];await a.click('#launch');await b.waitForSelector('#dock:visible');
  await check(()=>frame(0)?.countdown>0);
  await check(()=>frame(1)?.t>3.1);
  await check(()=>frame(1).bases.length>=4);
  if(process.env.IRON)assert.equal(frame(1).map,'ridge');
  assert.equal(await b.locator('.playerStat').count(),1);
  assert.ok(await b.isVisible('.playerStat'));
  await shot(b,'peerstats-base');
  await Promise.all([a,b].map(p=>p.keyboard.press('KeyL')));
  await Promise.all([a,b].map(p=>p.waitForSelector('#scoreRows .scoreTeam.home .mine')));
  assert.match(await a.innerText('#scoreRows .mine th'),/Fox/);
  assert.match(await b.innerText('#scoreRows .mine th'),/Baker/);
  for(const p of [a,b]){
   await checkKillColumns(p,'#scoreRows');
   assert.equal(await p.locator('#scoreRows tbody tr').count(),4);
   assert.equal(await p.locator('#scoreRows .scoreTeam.away tr.gone').count(),0)
  }
  for(const p of [a,b])await p.waitForFunction(()=>Array.from(document.querySelectorAll('#scoreRows tbody tr')).some(tr=>Number(tr.lastElementChild.textContent)>0),null,{timeout:16000});
  if(process.env.IRON)console.log('2v2',await Promise.all([a,b].map(p=>p.innerText('#onlineHUD'))));
  await shot(a,'score-south');await shot(b,'score-north');
  await Promise.all([a,b].map(p=>p.keyboard.press('KeyL')));
  console.log('Both players saw their own team first, AI players and completed construction on the live scoreboard.');
  await check(()=>frames.every(list=>list.at(-1)?.men.some(r=>r[2]===0&&r.at(-4)>=9&&r.at(-2))));
  console.log('2v2 passed. AI spawned on both teams, built two barracks and ordered detachments.');
  if(process.env.SNIPER){
   await b.setViewportSize({width:1240,height:756});
   for(const p of [a,b])assert.equal(await p.locator('[data-buy="sniper"]').count(),1);
   await b.keyboard.press('KeyV');
   await b.waitForFunction(()=>document.getElementById('weapon').textContent.includes('M43'));
   await check(()=>unit(1)&&unitRow(0,unit(1))?.[1]==='sniper');
   const shooter=unit(1);
   await b.mouse.click(620,378,{button:'right'});
   await b.waitForFunction(()=>!!document.pointerLockElement);
   await b.waitForFunction(()=>document.getElementById('fpkeys').textContent.includes('Lower scope'));
   await b.keyboard.down('ShiftLeft');await b.waitForTimeout(1200);
   await shot(b,'scope');
   await b.mouse.down();await b.waitForTimeout(120);await b.mouse.up();
   await check(()=>frames[0].some(data=>data.events.some(e=>e.type==='shot'&&e.flight&&e.from?.id===shooter)));
   await check(()=>frames[1].some(data=>data.events.some(e=>e.type==='impact'&&e.from?.id===shooter)));
   await b.keyboard.up('ShiftLeft');
   await b.waitForTimeout(1480);
   assert.match(await b.innerText('#fpkeys'),/Lower scope/);
   await b.mouse.click(620,378,{button:'right'});
   await b.waitForFunction(()=>document.getElementById('fpkeys').textContent.includes('Scope in'));
   await b.keyboard.press('KeyR');await check(()=>unitRow(1,shooter)?.[25]>0);
   await b.keyboard.press('Tab');await b.waitForSelector('#dock:visible');
   console.log('North took control of a sniper, toggled the scope on, fired, cycled, toggled it off and reloaded. Both browsers received the shot and impact.')
  }
  if(process.env.FPS_SAMPLE){
   await b.setViewportSize({width:1240,height:756});
   await Promise.all([a,b].map(async p=>{
    await p.keyboard.press('Tab');await p.waitForSelector('#weapon:visible');
    await p.keyboard.down('KeyW')
   }));
   const samples=[[],[]];
   for(let k=0;k<12;k++){
    await a.waitForTimeout(1000);
    await Promise.all([a,b].map(async (p,i)=>{
     if(k===3)await p.keyboard.up('KeyW');
     if(k===5)await p.keyboard.down('KeyD');
     if(k===7)await p.keyboard.up('KeyD');
     const hud=await p.innerText('#onlineHUD');
     const match=hud.match(/PING (\d+) ms.*?(\d+) FPS/);
     if(match&&await p.isVisible('#weapon'))samples[i].push([+match[1],+match[2]])
    }))
   }
   console.log('2v2 first person [ping, FPS]',JSON.stringify(samples));
   for(const player of samples)assert.ok(player.length>=10);
   await Promise.all([a,b].map(p=>p.keyboard.press('Tab')))
  }
  await regroup();await b.click('#quitLobby');await a.click('#quitLobby');await listed(false);
  assert.deepEqual(errors,[]);
 }catch(e){
  console.log('Last states',frames.map(list=>[list.length,list.at(-1)?.t]));
  for(let [k,p] of [a,b].entries())if(p){console.log('UI',k,(await p.locator('body').innerText()).slice(-380));await shot(p,'error'+k)}
  throw e
 }finally{await chrome.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
