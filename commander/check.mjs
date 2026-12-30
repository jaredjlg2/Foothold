// Run from the repo root after node build.mjs.
// PLAYWRIGHT_PATH can point to a local playwright-core/index.mjs file URL.
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_PATH||'playwright-core');
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const dir='work/command-test';
await mkdir(dir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(process.argv[2]||pathToFileURL('Foothold.html').href);
 await page.waitForSelector('#deploy:enabled');
 assert.equal(await page.locator('[data-engine=v4]').getAttribute('aria-pressed'),'true');
 await page.click('#deploy');
 await page.waitForSelector('#dock');
 assert.match(await page.locator('[data-buy=rifle] svg').evaluate(e=>getComputedStyle(e).backgroundImage),/data:image\/webp|assets\/equipment\.webp/);
 const screenshot=async name=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await page.screenshot({path:dir+'/'+name+'.jpg',quality:94});
 };
 await screenshot('start');
 await page.mouse.move(800,680);
 for(let i=0;i<5;i++){
  await page.mouse.wheel(0,180);
  await page.waitForTimeout(160);
 }
 await page.mouse.move(1280,330);
 await screenshot('commander');
 await page.setViewportSize({width:940,height:610});
 for(const tab of [1,2,3,0]){
  await page.click('[data-tab="'+tab+'"]');
  await page.waitForSelector('[data-tab="'+tab+'"].on');
  const dock=await page.locator('#dock').boundingBox(),keys=await page.locator('#keyline').boundingBox();
  assert.ok(keys.y+keys.height<=dock.y);
  if(tab===1)await screenshot('construction');
 }
 await page.keyboard.press('Tab');
 await page.waitForSelector('#vitals');
 await page.keyboard.press('Tab');
 await page.waitForSelector('#dock');
 await page.click('#tactical [data-march=move]');
 await page.waitForSelector('#tactical [data-march=move][aria-pressed=true]');
 await page.mouse.click(500,290,{button:'right'});
 await screenshot('move');
 assert.deepEqual(errors,[]);
 console.log('Commander smoke test passed');
}finally{await browser.close()}
