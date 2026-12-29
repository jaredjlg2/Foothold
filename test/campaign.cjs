// Exercise both large battlefields and inspect the orders acknowledged by the room.
const {chromium}=require(process.env.PW||'playwright');
const assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8893/';
(async()=>{
 const {UnitStream}=await import('../stream.js'),reader=new UnitStream();
 const {receive}=await import('../netstate.js'),{create}=await import('../sim.js');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const p=await browser.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(22000);
 const shot=name=>p.screenshot({path:'test/campaign-'+name+'.jpg',quality:91,timeout:9000});
 const errors=[];let frame;
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,200))});
 p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload);if(m.type==='frame')frame=reader.decode(m)
 }));
 const until=async fn=>{for(let i=0;i<150;i++){if(fn())return;await p.waitForTimeout(55)}throw Error('Timeout '+fn)};
 const press=k=>p.keyboard.press(k),right=(x,y)=>p.mouse.click(x,y,{button:'right'});
 const ui=(s,t)=>p.waitForFunction(([s,t])=>document.querySelector(s).textContent.includes(t),[s,t]);
 try{
  await p.goto(root,{timeout:85000});
  await p.waitForSelector('#online:visible',{timeout:85000});
  assert.ok((await p.innerText('#footline')).includes(require('../package.json').version));
  await p.click('[data-map="pass"]');await p.waitForTimeout(600);await shot('pass');
  await p.click('#deploy');await p.waitForSelector('#dock:visible');await ui('#objective','720');
  await p.click('[data-tab="3"]');await p.click('[data-buy=fragKit]');
  await p.waitForSelector('#cards [data-kit=fragKit]');await p.mouse.move(550,330);await shot('kits');
  await p.click('#pause');await p.click('#exit');
  await p.click('[data-map=canal]');await p.waitForTimeout(450);await shot('canal');
  await p.click('#online');await p.fill('#callsign','Able');await p.click('#connect');
  await p.waitForSelector('#launch:enabled');
  await p.selectOption('#battlefield','canal');await p.selectOption('#spawnMode','base');
  await p.waitForFunction(()=>document.querySelector('#spawnMode').value==='base');
  await p.click('#launch');await p.waitForSelector('#dock:visible');await until(()=>frame?.map==='canal');
  const get=()=>{const c=create(frame.level,79,0,false,'canal');receive(c,frame,1);return c.men.filter(a=>a.side===0)};
  await p.click('[data-tab="3"]');await p.click('[data-buy=atKit]');await until(()=>get()[0].kit==='atKit');
  await press('KeyG');await right(855,363);await until(()=>get()[0].order?.move);
  await press('KeyF');await p.keyboard.down('Shift');await right(882,201);await right(587,165);await p.keyboard.up('Shift');
  await until(()=>get()[0].order?.next?.length===2);
  assert.ok(get()[0].order.next.every(o=>!o.move));await shot('route');
  await press('KeyX');await until(()=>!get()[0].order);
  await p.click('#flags button[data-i="1"]');await p.waitForTimeout(550);await shot('bridge');
  await press('KeyH');await press('Tab');await p.waitForSelector('#weapon:visible');
  await ui('#vitals','AT GRENADES');await press('KeyN');await p.waitForSelector('#fieldmap.expanded');
  await p.click('[data-action=all]');await p.click('#fieldPanel [data-march=move]');
  await p.click('[data-action="1"]');await p.click('#fieldPanel [data-march=attack]');
  await p.click('[data-action="2"]',{modifiers:['Shift']});
  await until(()=>get().filter(u=>u.order?.move&&u.order.next?.length===1).length===10);
  await shot('orders');
  await press('KeyN');await press('Tab');await p.click('#pause');p.on('dialog',d=>d.accept());await p.click('#restart');
  await p.waitForSelector('#finalScores tbody tr');await p.click('#restart');await p.waitForSelector('#launch:enabled');
  await p.click('#quitLobby');assert.deepEqual(errors,[]);assert.equal(await p.isVisible('#error'),false);
  console.log('PASS both maps, kits, mixed 3-stop route, halt, first-person control and 10-unit field orders')
 }catch(e){await shot('error').catch(()=>{});throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
