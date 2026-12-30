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
await p.goto(process.argv[2]||pathToFileURL('Foothold-Ultra-V5.html').href)
await p.waitForSelector('#deploy:enabled')
assert.equal(await p.locator('[data-engine=v5]').getAttribute('aria-pressed'),'true')
await p.check('#autoSwitch')
await p.click('#deploy')
const k=p.keyboard

const troops=p.locator('#cards button:not(.site)')
await troops.nth(0).click()
await troops.nth(1).click({modifiers:['Shift']})
await k.press('Control+8')
await p.waitForTimeout(250)
assert.match(await p.locator('#groups button').nth(7).innerText(),/2U/)
await k.press('Tab');await p.waitForSelector('#vitals')
await p.mouse.move(600,400)
const scroll=async()=>{await p.mouse.wheel(0,120);await p.waitForSelector('body.ordering')}
const closed=()=>p.waitForSelector('body:not(.ordering)',{timeout:3200})
const click=async(button='left')=>{await p.mouse.down({button});await p.mouse.up({button});await closed()}
await scroll()
assert.match(await p.locator('#squad').innerText(),/Squad 8/i)
await p.waitForTimeout(1100);await scroll()
await p.waitForTimeout(1200);assert(await p.locator('body.ordering').count())
await closed()
console.log('Scroll timeout resets and closes')
await scroll();await click('right')
await scroll();await p.mouse.move(950,650);await p.waitForTimeout(150);await click()
assert.doesNotMatch(await p.locator('#feed').innerText(),/#\d+ .* m/)
await scroll();await click()
await p.waitForTimeout(300)
console.log(await p.locator('#feed').innerText())
assert.match(await p.locator('#feed').innerText(),/#\d+ .* m/)
await k.press('q');await p.waitForTimeout(300)
console.log(await p.locator('#feed').innerText())
await k.press('Tab');await p.waitForSelector('#dock')
assert.equal(errors.length,0)
}finally{await b.close()}
