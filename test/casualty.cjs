// Lead a charge over the center bridge, then check the death report and camera.
const {chromium}=require(process.env.PW||'playwright');
const assert=require('node:assert/strict');
const root=process.argv[2]||'http://127.0.0.1:8893/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 const shot=name=>p.screenshot({path:'test/campaign-'+name+'.jpg',quality:90,timeout:7000});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 try{
  await p.goto(root,{timeout:85000});
  await p.waitForSelector('#online:visible',{timeout:85000});
  await p.click('[data-map="canal"]');await p.click('[data-level="2"]');
  await p.click('#frontline');await p.waitForSelector('#weapon:visible');await shot('charge');
  await p.keyboard.down('w');
  await p.waitForSelector('#down:visible',{timeout:26500});
  await p.keyboard.up('w');await p.waitForSelector('#dock:visible');
  assert.equal(await p.isVisible('#weapon'),false);
  assert.match(await p.innerText('#killer'),/enemy command/i);
  assert.match(await p.innerText('#fatal'),/\d+ m/i);await shot('down');
  console.log('Returned to command.',(await p.innerText('#down')).replaceAll('\n',' '));
  await p.waitForSelector('#down',{state:'hidden',timeout:8500});
  assert.deepEqual(errors,[])
 }catch(e){await shot('casualty-error').catch(()=>{});throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
