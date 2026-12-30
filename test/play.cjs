const {chromium}=require(process.env.PW||'playwright');
const path=require('path'),url=require('url'),assert=require('assert/strict');
(async()=>{
 const app=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const page=await app.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.stack));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});page.setDefaultTimeout(18000);
 const wait=t=>page.waitForTimeout(t),shot=async name=>page.screenshot({path:'test/'+name+'.jpg',quality:87}),press=k=>page.keyboard.press(k),click=async s=>page.locator(s).click(),text=id=>page.locator('#'+id).innerText();
 await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
 await click('#manual');await shot('manual');
 const preset=page.locator('#graphics');
 assert.equal(await preset.inputValue(),'ultra');
 await page.check('#showStats');
 for(const setting of ['low','medium','high','ultra']){
  await preset.selectOption(setting);
  await click('#resume');
  await page.waitForFunction(value=>document.querySelector('#renderStats').textContent.toLowerCase().startsWith(value),setting);
  await click('#manual');
  assert.ok(await page.locator('#renderStats').isVisible());
  assert.match(await text('renderStats'),/FPS/);
 }
 await page.reload();await click('#manual');
 assert.equal(await preset.inputValue(),'ultra');assert.ok(await page.isChecked('#showStats'));
 await click('#resume');
 await click('#deploy');await wait(500);await press('Space');await wait(250);console.log('Selected',await text('sel'));assert.match(await text('sel'),/11 units/);
 await press('Digit3');await wait(250);assert.equal(await page.locator('[data-buy]').count(),3);await shot('support');
 await press('Digit2');await click('[data-buy="barracks"]');await page.mouse.move(439,435);await wait(500);await shot('place');
 await page.mouse.click(439,435);await wait(500);console.log('Queue',await text('queue'),await text('feed'));
 await page.mouse.click(608,220,{button:'right'});await wait(300);await press('Digit1');await click('[data-buy="rifle"]');await wait(400);console.log(await text('queue'));await shot('orders');
 await press('Tab');await wait(290);console.log('lock',await page.evaluate(()=>!!document.pointerLockElement));
 await page.mouse.down({button:'right'});await wait(580);await shot('ads');await page.mouse.up({button:'right'});await page.mouse.down();await page.keyboard.down('KeyW');await wait(1250);await page.mouse.up();await page.keyboard.up('KeyW');console.log('Rifle',await text('weapon'));await shot('rifle');
 await press('KeyR');await press('KeyG');await press('KeyQ');await press('KeyQ');await wait(440);console.log('SMG',await text('weapon'));await shot('smg');
 await press('KeyQ');await press('KeyQ');await wait(470);console.log('M4',await text('weapon'));await shot('tank');
 await page.mouse.down();await wait(125);await page.mouse.up();await wait(200);console.log('Cannon',await text('weapon'));
 await press('Tab');await wait(330);console.log('RTS again',await text('sel'),await text('queue'));await press('KeyH');await page.mouse.wheel(0,200);await wait(330);await shot('home');
 await press('KeyP');await wait(220);console.log('Paused',await text('heading'));await click('#restart');await wait(530);console.log('Reset',await text('time'),await text('stock'));assert.deepEqual(errors,[]);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
