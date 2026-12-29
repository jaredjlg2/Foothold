const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8884/';
(async()=>{
 const chrome=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 const errors=[];
 let a,b,frames=[[],[]];
 const shot=(p,n)=>p.screenshot({path:'test/online-'+n+'.jpg',quality:90});
 try{
  for(let i=0;i<2;i++){
   let p=await chrome.newPage({viewport:{width:1240,height:756}});if(i===0)a=p;else b=p;
   p.setDefaultTimeout(25000);
   p.on('pageerror',e=>{errors.push(e.message);console.error('Error',i,e.message.slice(0,200))});
   p.on('console',m=>{if(m.type()==='error')console.error('Console',i,m.text().slice(0,140))});
   p.on('websocket',w=>w.on('framereceived',({payload})=>{
    const data=JSON.parse(payload);if(data.type==='frame'){let list=frames[i];list.push(data);if(list.length>250)list.shift()}
    if(data.type==='notice')console.log(i,data.text)
   }))
  }
  await a.goto(root);await a.waitForSelector('#online:visible',{timeout:80000});await shot(a,'title');
  await a.click('#online');await a.fill('#callsign','Fox');await a.click('#connect');
  await a.waitForSelector('#inviteLink:visible');let link=await a.inputValue('#inviteLink');
  assert.ok(link.startsWith(root+'#join='));await a.selectOption('#enemyLevel','-1');
  await b.goto(link);await b.waitForSelector('#callsign:visible',{timeout:80000});
  await b.fill('#callsign','Baker');await b.click('#connect');
  await b.waitForSelector('#launch:visible');assert.ok(await b.isDisabled('#launch'));
  await a.getByText('Baker',{exact:true}).waitFor();await shot(a,'lobby');
  assert.equal(await b.inputValue('#enemyLevel'),'-1');await a.selectOption('#enemyLevel','-2');
  console.log('Two players connected through the private invite');
  await a.click('#launch');
  await Promise.all([a,b].map(p=>p.waitForSelector('#weapon:visible')));
  let frame=i=>frames[i].at(-1),unit=(i=0)=>frame(i).players.find(q=>q.id===i+1).unit;
  const check=async fn=>{for(let j=0;j<125;j++){if(fn())return;await a.waitForTimeout(65)}throw Error('Timed out waiting for '+fn.toString())};
  await check(()=>frame(0)?.t>0&&frame(1)?.t>0);
  console.log('Assigned units',unit(0),unit(1));
  assert.notEqual(unit(0),unit(1));assert.equal(frame(0).level,-2);
  await a.waitForTimeout(350);await shot(a,'field');
  await a.keyboard.press('KeyN');await a.waitForSelector('#fieldPanel:visible');
  assert.match(await a.innerText('#mapSpeed'),/Live co-op/i);
  await a.keyboard.press('Digit4');await a.keyboard.press('Digit1');
  await check(()=>frame(1).men.some(row=>row[2]===0&&row[3]<-50&&row.at(-2)?.[1]<20));
  await shot(a,'orders');console.log('Map order replicated to second player');
  await b.mouse.click(570,360);await b.waitForFunction(()=>!!document.pointerLockElement);
  await b.waitForTimeout(300);
  const remote=()=>frame(0).men.find(row=>row[0]===unit(1));
  const distance=(a,b)=>Math.hypot(a[3]-b[3],a[4]-b[4]);
  await b.mouse.move(580,360);await b.waitForTimeout(200);
  let before=remote();
  await b.keyboard.down('KeyW');await b.keyboard.down('ShiftLeft');
  await b.mouse.move(810,360,{steps:10});
  await check(()=>Math.abs(remote()[8]-before[8])>.36&&distance(before,remote())>.42);
  await b.keyboard.up('ShiftLeft');await b.keyboard.up('KeyW');
  await b.waitForTimeout(350);before=remote();
  await b.keyboard.press('KeyX');await check(()=>distance(before,remote())>1.5);
  await b.keyboard.press('KeyX');await b.waitForTimeout(500);
  const stopped=remote(),time=frame(0).t;
  await check(()=>frame(0).t>time+.35);
  assert.ok(distance(stopped,remote())<.12,'remote unit should stop after auto-run');
  console.log('Remote sprint turn, hands-free run and stop verified');
  await b.mouse.down();await b.waitForTimeout(140);await b.mouse.up();
  let id=unit(1);
  await check(()=>frames[0].some(data=>data.events.some(e=>e.type==='shot'&&e.from?.id===id)));
  await b.keyboard.down('KeyG');await b.waitForTimeout(250);await b.keyboard.up('KeyG');
  await check(()=>frames[0].some(data=>data.shells.length>0));
  await b.keyboard.press('KeyB');await b.waitForTimeout(580);await b.keyboard.press('KeyB');
  await check(()=>frames[0].some(data=>data.events.some(e=>e.type==='swing'&&e.from?.id===id)));
  console.log('Rifle, grenade and knife actions reached the other player');
  await b.keyboard.press('Tab');await b.waitForSelector('#dock:visible');await check(()=>unit(1)===0);
  await b.locator('[data-buy="rifle"]').click();
  await check(()=>frames[0].some(data=>data.bases.some(base=>base.side===0&&base.queue.some(q=>q.kind==='rifle'))));
  console.log('Shared recruitment verified');
  await a.keyboard.press('KeyN');await a.waitForTimeout(160);
  await a.keyboard.press('KeyP');await a.waitForSelector('#exit:visible');
  await a.click('#exit');await a.waitForSelector('#online:visible');
  await check(()=>frame(1).players.length===1);
  await b.keyboard.press('Tab');await b.waitForSelector('#weapon:visible');await check(()=>unit(1)>0);
  await b.keyboard.press('KeyP');await b.click('#exit');
  assert.deepEqual(errors,[]);
  console.log('Host exit, remaining player control, live room teardown passed')
 }catch(e){
  console.log('Last states',frames.map(list=>[list.length,list.at(-1)?.t]));
  for(let [k,p] of [a,b].entries())if(p){console.log('UI',k,(await p.locator('body').innerText()).slice(-380));await shot(p,'error'+k)}
  throw e
 }finally{await chrome.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
