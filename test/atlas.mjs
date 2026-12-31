import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.argv[2]||pathToFileURL('Foothold.html').href)
 await page.waitForSelector('#deploy:enabled')
 const seen=new Set()
 for(const mode of ['team','free']){
  await page.click('[data-mode='+mode+']')
  const cards=await page.locator('#mapChoice button:visible').all()
  assert.equal(cards.length,mode==='team'?6:3)
  for(const card of cards){
   const id=await card.getAttribute('data-map')
   await card.click()
   assert.equal(await card.getAttribute('aria-pressed'),'true')
   assert.equal(await page.locator('#atlasTitle').getAttribute('data-id'),id)
   assert.equal(await page.locator('#atlasTitle').textContent(),await card.locator('strong').textContent())
   assert.equal(await page.locator('#atlasKeys span').count(),3)
   assert.ok(await page.locator('#atlasMap').evaluate(c=>c.width>300&&c.height>300))
   seen.add(id)
  }
 }
 assert.equal(seen.size,9)
 await page.click('[data-mode=team]')
 assert.equal(await page.locator('#atlasTitle').getAttribute('data-id'),'delta')
 for(const width of [1024,390]){
  await page.setViewportSize({width,height:768})
  assert.ok(await page.locator('#menu').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await page.setViewportSize({width:1366,height:768})
 await page.focus('[data-map=ridge]')
 await page.keyboard.press('Enter')
 await page.waitForSelector('#village:visible')
 await page.click('#deploy')
 await page.waitForSelector('#dock:visible')
 assert.deepEqual(errors,[])
 console.log('Nine previews, mode recall, responsive layout, keyboard selection and deployment passed')
}finally{await browser.close()}
