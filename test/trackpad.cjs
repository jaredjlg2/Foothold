// Run against the assembled offline game or a hosted build.
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',err=>errors.push(err.message));page.setDefaultTimeout(30000);
  await page.addInitScript(()=>{
   let last,tick,paint;
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=callback=>raf(t=>{
    if(t!==last){
     last=t;
     tick=window.highHz?tick+1000/144:t;
     if(window.highHz)highHz.ticks++
    }
    callback(tick)
   });
   const clear=WebGL2RenderingContext.prototype.clear;
   WebGL2RenderingContext.prototype.clear=function(mask){
    if((mask & this.COLOR_BUFFER_BIT)&&this.canvas.id==='world'&&tick!==paint){
     paint=tick;
     if(window.highHz)highHz.draws++;
     if(window.trace)trace.frames.push(performance.now())
    }
    return clear.call(this,mask)
   };
   for(let name of ['pointerrawupdate','pointermove','mousemove'])window.addEventListener(name,e=>{
    if(!window.trace)return;
    let rec=trace[name]??={n:0,x:0,y:0};rec.n++;rec.x+=e.movementX;rec.y+=e.movementY
   });
  });
  await page.goto(process.argv[2]||url.pathToFileURL(path.resolve('Foothold.html')).href);
  const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k);
  const bearing=()=>page.locator('#fieldmap .range').textContent();
  await page.click('#frontline');
  await page.waitForFunction(()=>document.pointerLockElement?.id==='world' && document.querySelector('#fieldmap .range')?.textContent.includes('°'));
  await page.mouse.move(481,404);await wait(1100);
  await page.keyboard.down('KeyW');await page.keyboard.down('ShiftLeft');await wait(250);
  const start=await bearing();await page.evaluate(()=>{window.trace={frames:[]}});
  await page.mouse.move(960,404,{steps:38});await wait(170);
  const end=await bearing(),motion=await page.evaluate(()=>window.trace);
  await page.mouse.move(481,404,{steps:18});await wait(170);
  const back=await bearing();
  await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW');
  let frames=motion.frames,dt=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);delete motion.frames;
  console.log({start,end,back,motion,frames:frames.length,medianMs:dt[dt.length>>1],p95Ms:dt[Math.floor(.95*dt.length)]});
  const diff=(a,b)=>(parseInt(b.split('·')[1])-parseInt(a.split('·')[1])+540)%360-180;
  assert.ok(Math.abs(diff(start,end)-motion.mousemove.x*.00212*180/Math.PI)<2);
  assert.ok(Math.abs(diff(start,back))<=2);
  const auto=on=>page.waitForFunction(on=>document.getElementById('vitals').innerText.includes('AUTO')===on,on,{timeout:3500});
  await key('KeyX');await auto(true);await page.waitForFunction(()=>document.getElementById('vitals').innerText.includes('SPRINT'));
  await page.mouse.move(651,404,{steps:5});await wait(150);assert.ok(Math.abs(diff(back,await bearing())-21)<2);
  await key('KeyS');await auto(false);await key('KeyX');await auto(true);
  await key('KeyN');await page.waitForSelector('#fieldPanel:visible');await key('KeyN');await auto(false);
  await key('KeyX');await auto(true);await key('KeyQ');await auto(false);
  await key('KeyX');await auto(true);await key('KeyP');
  await page.waitForSelector('#controls:visible');await page.check('#tapAim');
  await page.selectOption('#graphics','low');
  await page.focus('#sensitivity');for(let j=0;j<10;j++)await key('ArrowRight');
  assert.equal(await page.innerText('#lookValue'),'150%');
  await page.screenshot({path:'test/padcontrols.jpg',quality:90});
  await page.click('#resume');await auto(false);
  await page.waitForFunction(()=>!!document.pointerLockElement);
  await page.mouse.click(675,407,{button:'right'});await page.waitForSelector('#fieldmap.aiming');
  await page.mouse.click(675,407,{button:'right'});await page.waitForSelector('#fieldmap:not(.aiming)');
  await wait(250);
  const before=await bearing();await page.mouse.move(875,407,{steps:10});await wait(140);
  const delta=diff(before,await bearing());assert.ok(Math.abs(delta-36)<2,'150% sensitivity swipe turned '+delta);
  const result=await page.evaluate(async()=>{
   window.highHz={ticks:0,draws:0};
   for(let i=0;i<36;i++)await new Promise(requestAnimationFrame);
   const r=window.highHz;window.highHz=null;return r
  });
  assert.ok(result.draws>=result.ticks-1);
  console.log('Auto-run, map, soldier switch, pause, toggle aim, 150% sensitivity and simulated 144 Hz verified',result);
  await page.reload();await page.waitForSelector('#frontline:enabled');await page.click('#manual');
  assert.equal(await page.innerText('#lookValue'),'150%');assert.ok(await page.isChecked('#tapAim'));assert.equal(await page.inputValue('#graphics'),'low');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
