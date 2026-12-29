// Browser regression for the release HTML with no game instrumentation.
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
  page.setDefaultTimeout(26000);
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:96});
  const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k);
  const chart=page.locator('#fieldmap'),range=level=>page.waitForSelector('#fieldmap[data-range="'+level+'"]:visible',{timeout:4500});
  const check=async()=>{let r=await chart.boundingBox(),vp=page.viewportSize();
   assert.ok(r.x>=0&&r.y>=0&&r.y+r.height<=vp.height&&r.x+r.width<=vp.width,JSON.stringify(r));if(await chart.getAttribute("data-range")!=="all")assert.ok(r.x>=vp.width/2+30&&r.y+r.height<vp.height-82)};
  let ready=await page.waitForSelector('#frontline:enabled');await shot('maptitle');
  let btn=await ready.boundingBox();
  await page.click('#frontline');await range(60);await wait(300);await check();await shot('localmap');
  let start=await page.innerText('#fieldmap .range');console.log('Map at spawn',start);
  assert.match(start,/60 m/);
  await key('Digit5');await wait(300);await shot('fieldorder');
  await page.mouse.wheel(0,-100);await range(35);await wait(250);await shot('closemap');
  await page.mouse.wheel(0,100);await range(60);await page.mouse.wheel(0,100);await range(100);
  await key('KeyN');await range('all');await wait(250);await check();await shot('widefield');
  await key('KeyN');await range(100);
  await page.mouse.move(btn.x+btn.width/2+300,btn.y+btn.height/2);await wait(360);
  console.log('New heading',await page.innerText('#fieldmap .range'));
  assert.notEqual(start.split('·').at(-1),(await page.innerText('#fieldmap .range')).split('·').at(-1));
  await page.mouse.down({button:'right'});await page.waitForSelector('#fieldmap.aiming',{timeout:4500});await shot('aimmap');await page.mouse.up({button:'right'});
  await key('KeyQ');await key('KeyQ');await key('KeyQ');await key('KeyQ');
  await page.waitForFunction(()=>document.getElementById('weapon').innerText.includes('Sherman'),null,{timeout:5000});await shot('tankmap');
  await page.setViewportSize({width:900,height:600});await key('KeyN');await range('all');await check();await wait(350);await shot('compactmap');
  await key('Tab');await page.waitForSelector('#minimap:visible');assert.ok(!(await chart.isVisible()));await shot('commandmap');
  await key('Tab');await range(100);await key('KeyP');await page.click('#restart');await range(60);
  assert.deepEqual(errors,[]);
  console.log('Local, both zoom directions, overview, bearing, aiming, tank, small screen, tactical map and restart passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
