const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict');
const site=process.argv[2]||require('node:url').pathToFileURL(require('path').resolve('Foothold.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const errors=[];
  for(const mode of ['v4','v3']){
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
   await page.goto(site+'?engine='+mode);
   await page.waitForSelector('#deploy:enabled');
   const current=()=>page.getAttribute('[data-engine][aria-pressed=true]','data-engine');
   assert.equal(await current(),mode);
   if(mode==='v4'){
    await page.screenshot({path:'test/v4-menu.jpg'});
    await page.click('#compare');await page.click('#measure');
    await page.waitForSelector('#timings:visible');
    console.log(await page.innerText('#timings'),await page.innerText('#measurement'));
    assert.match(await page.innerText('#measurement'),/states matched/);
    await page.screenshot({path:'test/v4-bench.jpg',quality:94});
    await page.click('#dismiss');
    await page.click('[data-engine=v3]');assert.equal(await current(),'v3');
    await page.click('[data-engine=v4]');
   }
   await page.click('#manual');await page.check('#showStats');await page.click('#resume');
   await page.click('#frontline');await page.waitForSelector('#weapon:visible');
   await page.waitForTimeout(2400);
   const text=await page.innerText('#renderStats');
   console.log(text);assert.ok(text.toLowerCase().startsWith(mode));
   await page.screenshot({path:'test/'+mode+'-fight.jpg'});
   assert.equal(await page.isVisible('#error'),false);
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
