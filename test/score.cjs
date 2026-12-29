const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
  page.setDefaultTimeout(15000);
  // Speed up the offline match clock with simulated 110 ms browser frames.
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   let prev,now;
   window.requestAnimationFrame=fn=>raf(t=>{
    if(t!==prev){prev=t;now=window.fast?(now??t)+110:t}
    fn(now)
   })
  });
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:92});
  const key=k=>page.keyboard.press(k);
  await page.waitForSelector('#frontline:enabled',{timeout:60000});
  await page.click('#frontline');await page.waitForFunction(()=>!!document.pointerLockElement);
  await page.keyboard.down('KeyL');await page.waitForSelector('#liveScores:visible');
  assert.equal(await page.locator('#scoreRows tbody tr').count(),2);
  await page.waitForTimeout(360);await page.keyboard.up('KeyL');
  assert.ok(await page.isHidden('#liveScores'));
  assert.ok(await page.evaluate(()=>!!document.pointerLockElement));
  await key('KeyN');await page.waitForSelector('#fieldPanel:visible');
  for(const n of [4,1,5,2,6,3])await key('Digit'+n);
  await key('KeyN');await page.waitForFunction(()=>!!document.pointerLockElement);
  await key('Tab');await page.waitForSelector('#dock:visible');
  await key('KeyL');await page.waitForSelector('#liveScores:visible');
  await page.evaluate(()=>window.fast=true);
  await page.waitForFunction(()=>document.querySelector('#scoreRows .mine td').textContent!=='0',null,{timeout:50000});
  await shot('scores-live');
  await page.waitForSelector('#finalScores:visible',{timeout:115000});
  assert.ok(await page.isHidden('#liveScores'));
  assert.equal(await page.locator('#finalScores tbody tr').count(),2);
  console.log(await page.innerText('#heading'),await page.innerText('#summary'),await page.innerText('#finalScores'));
  await shot('scores-final');
  await page.click('#restart');await page.waitForSelector('#weapon:visible');await key('KeyL');
  await page.waitForSelector('#liveScores:visible');
  assert.equal(await page.textContent('#scoreRows .mine td'),'0');assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
