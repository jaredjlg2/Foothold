// Exercise the shipping HTML using only browser input.
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',err=>errors.push(err.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.setDefaultTimeout(32000);
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:93});
  const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k);
  const expectText=(id,s)=>page.waitForFunction(([id,s])=>document.getElementById(id).innerText.includes(s),[id,s],{timeout:6500});
  await page.click('#frontline');await expectText('weapon','M1 Garand');await wait(320);
  await page.mouse.down({button:'right'});await wait(350);
  await page.mouse.click(720,405);await expectText('weapon','7');await page.mouse.up({button:'right'});
  await key('KeyR');await expectText('weapon','RELOADING');
  await key('KeyB');await expectText('weapon','KNIFE');
  await wait(480);await shot('freight');
  await key('KeyC');await expectText('vitals','CROUCH');await key('KeyC');await expectText('vitals','PRONE');await key('KeyC');await expectText('vitals','STAND');await key('KeyZ');await expectText('vitals','PRONE');
  await page.keyboard.down('KeyS');await expectText('vitals','CRAWL');await wait(1370);await page.keyboard.up('KeyS');
  await key('KeyZ');await expectText('vitals','STAND');
  await key('Space');await page.waitForFunction(()=>/AIRBORNE|VAULT/.test(document.getElementById('vitals').innerText),null,{timeout:3000});
  await key('Tab');await page.waitForSelector('#dock:visible');console.log('Back in command');await key('KeyP');await page.click('#restart');
  await expectText('weapon','M1 Garand');await page.waitForSelector('#vitals:visible');
  await key('KeyQ');await key('KeyQ');await expectText('weapon','Thompson');
  await page.mouse.move(720,405);
  console.log('Before burst',await page.locator('#weapon').innerText(),await page.evaluate(()=>[document.pointerLockElement?.id,document.elementFromPoint(720,405)?.id]));
  await page.mouse.down();
  await page.waitForFunction(()=>Number(document.querySelector('#weapon strong').innerText)<=27,null,{timeout:7500});await page.mouse.up();
  let a=await page.locator('#weapon strong').innerText();assert.ok(Number(a)<30);console.log('Frontline restart, rifle, reload, knife, postures, jump/vault and live Thompson burst verified. Remaining rounds',a);
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
