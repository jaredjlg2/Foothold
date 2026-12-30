import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const p=await b.newPage({viewport:{width:1366,height:768}})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
try{
await p.goto(process.argv[2]||pathToFileURL('Foothold.html').href)
await p.waitForSelector('#deploy:enabled')
assert.equal(await p.locator('[data-engine=v5]').getAttribute('aria-pressed'),'true')
assert.equal(await p.locator('[data-level="1"]').getAttribute('aria-pressed'),'true')
await p.check('#autoSwitch')
await p.click('[data-level="0"]')
await p.click('#deploy')
const k=p.keyboard

// Recruit starts at HQ. Box the left assault soldier, then issue a move.
const drag=async(x,y,toX,toY)=>{
 await p.mouse.move(x,y);await p.mouse.down()
 await p.mouse.move(toX,toY,{steps:5});await p.mouse.up()
 await p.waitForTimeout(200)
}
await drag(586,248,624,318)
assert.equal(await p.locator('#sel').innerText(),'Assault')
assert.equal(await p.locator('#cards .picked').count(),1)
await p.mouse.click(545,260,{button:'right'})
await p.waitForSelector('#dock:visible')
// Drag back to the starting point on the rifleman. It must not become a click.
await p.mouse.move(638,300);await p.mouse.down()
await p.mouse.move(565,240);await p.mouse.move(638,300);await p.mouse.up()
await p.waitForTimeout(180);assert(await p.locator('#dock').isVisible())
await p.mouse.click(683,497);await p.waitForTimeout(200)
assert(await p.locator('#cards .site.picked').count())
await k.down('Control');await p.mouse.click(638,300);await k.up('Control');await p.waitForTimeout(180)
assert(await p.locator('#cards .picked').count()>1)
await p.mouse.click(714,269);await p.waitForSelector('#vitals:visible')
assert.match(await p.locator('#weapon').innerText(),/Sherman|75 mm/i)
await k.press('Tab');await p.waitForSelector('#dock:visible')
const troops=p.locator('#cards button:not(.site)')
await troops.nth(0).click();await p.waitForSelector('#vitals')
await k.press('Tab');await p.waitForSelector('#dock')
await troops.nth(1).click({modifiers:['Shift']})
await p.locator('#cards button[title^="Medium tank"]').first().click({modifiers:['Shift']})
await k.press('Control+8')
await p.waitForTimeout(250)
assert.match(await p.locator('#groups button').nth(7).innerText(),/3U/)
await k.press('Tab');await p.waitForSelector('#vitals')
await p.mouse.move(600,400)
const scroll=async()=>{await p.mouse.wheel(0,120);await p.waitForSelector('body.ordering')}
const closed=()=>p.waitForSelector('body:not(.ordering)',{timeout:3200})
const click=async(button='left')=>{await p.mouse.down({button});await p.mouse.up({button});await closed()}
await scroll()
assert.match(await p.locator('#squad').innerText(),/Squad 8/i)
const label=()=>p.locator('#squadWheel').textContent()
assert.equal(await label(),'By role')
await p.waitForTimeout(2600);assert(await p.locator('body.ordering').count())
await scroll();await p.waitForTimeout(160);assert.equal(await label(),'Hunt tanks')
const up=async()=>{await p.mouse.wheel(0,-120);await p.waitForTimeout(180)}
await up();assert.equal(await label(),'By role')
await up();assert.equal(await label(),'Focus fire')
await scroll();await p.waitForTimeout(180);assert.equal(await label(),'By role')
await click('right')
for(let i=0;i<5;i++){await scroll();await p.waitForTimeout(100)}
assert.equal(await label(),'Defend')
await click();await p.waitForTimeout(250)
assert.match(await p.locator('#feed').innerText(),/2 assigned/)
await scroll()
await p.mouse.move(683,554);await p.waitForTimeout(180)
assert.equal(await label(),'Defend')
await click();await p.waitForTimeout(250)
assert.match(await p.locator('#feed').innerText(),/Defending your mark/)
await scroll();await k.press('7');await closed();await p.waitForTimeout(250)
assert.match(await p.locator('#feed').innerText(),/Retreating to HQ/)
for(let i=0;i<3;i++){
 await p.mouse.wheel(0,-120);await closed();await p.waitForTimeout(200)
}
const feed=await p.locator('#feed').innerText()
console.log(feed)
assert.match(feed,/Medium tank/)
assert.equal(new Set(feed.match(/#\d+/g)).size,3)
await k.press('Tab');await p.waitForSelector('#dock')
// A one-person squad has no eligible transfer even with other troops at HQ.
await p.waitForTimeout(350)
assert.equal(await p.locator('#cards .picked').count(),1)
await k.press('Control+7')
await k.press('Tab');await p.waitForSelector('#vitals')
await up();await p.waitForSelector('#dock:visible')
assert.match(await p.locator('#feed').innerText(),/Squad wiped/)
assert.equal(errors.length,0)
}finally{await b.close()}
