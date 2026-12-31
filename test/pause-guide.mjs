import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.argv[2]||pathToFileURL('Foothold.html').href)
 await p.waitForSelector('#deploy:enabled')
 await p.click('#manual')
 await p.click('#logisticsTab')
 await p.locator('#logistics summary').first().click()
 await p.click('#resume')
 await p.click('#deploy')
 await p.keyboard.press('p')
 await p.waitForSelector('#help:visible')
 await p.click('#controlsTab')
 await p.check('#showStats')
 assert.ok(!await p.isVisible('#renderStats'))
 await p.locator('#sensitivity').press('ArrowRight')
 assert.equal(await p.innerText('#lookValue'),'105%')
 for(const [width,height] of [[1366,768],[1024,768],[1280,720],[1152,864],[960,540],[390,844],[740,360]]){
  await p.setViewportSize({width,height})
  for(const id of ['help','onFoot','specialists','logistics','controls']){
   await p.click('#'+id+'Tab')
   const metrics=await p.evaluate(id=>{
    const panel=document.getElementById(id),footer=document.getElementById('buttons').getBoundingClientRect()
    const fits=['resume','restart','exit','heading',id+'Tab'].every(key=>{
     const r=document.getElementById(key).getBoundingClientRect()
     return r.width&&r.height&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
    })
    return [fits,panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight,panel.getBoundingClientRect().bottom-footer.top]
   },id)
   if(process.env.SHOTS&&((width===1366&&['help','controls'].includes(id))||(width===390&&id==='onFoot')))await p.screenshot({path:'work/guide'+id+'.jpg',quality:89})
   assert.ok(metrics[0]&&metrics[1]<=1&&metrics[3]<=1,width+' '+height+' '+id+' '+metrics)
   if(width>=1024&&height>=720&&id!=='logistics')assert.ok(metrics[2]<=1,width+' '+height+' '+id+' '+metrics)
  }
 }
 await p.setViewportSize({width:1366,height:768})
 await p.keyboard.press('Home')
 await p.waitForSelector('#help:visible')
 await p.click('#resume')
 await p.waitForSelector('#dock:visible')
 await p.keyboard.press('Tab')
 await p.waitForSelector('#vitals:visible')
 await p.keyboard.press('p')
 await p.waitForSelector('#onFoot:visible')
 const elapsed=await p.textContent('#pauseTime')
 for(const action of ['restart','exit']){
  let prompt
  p.once('dialog',async d=>{prompt=d.message();await d.dismiss()})
  await p.click('#'+action)
  assert.ok(prompt?.includes(elapsed))
  assert.ok(await p.isVisible('#modal'))
  assert.equal(await p.textContent('#pauseTime'),elapsed)
 }
 p.once('dialog',d=>d.accept())
 await p.click('#restart')
 await p.waitForSelector('#dock:visible')
 await p.keyboard.press('p')
 p.once('dialog',d=>d.accept())
 await p.click('#exit')
 await p.waitForSelector('#deploy:visible')
 assert.deepEqual(errors,[])
 console.log('Manual, pause controls, settings and first-person guide passed')
}finally{await browser.close()}
