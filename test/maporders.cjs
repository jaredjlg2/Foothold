const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
  page.setDefaultTimeout(15000);
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:96});
  const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k),text=s=>page.innerText('#'+s);
  const click=s=>page.click(s),check=async(s,exp)=>assert.match(await text(s),exp);
  const open=async()=>{await key('KeyN');await page.waitForSelector('#fieldPanel:visible');await page.waitForFunction(()=>!document.pointerLockElement);await wait(180)};
  const locked=()=>page.waitForFunction(()=>!!document.pointerLockElement,null,{timeout:4200});
  await page.waitForSelector('#frontline:enabled',{timeout:37000});
  assert.equal(await page.locator('#difficulty .on').innerText(),'Training');await shot('planningmenu');
  for(let i of [-1,0,1,2,-2]){await click('[data-level="'+i+'"]');console.log(i,await text('difficultyHelp'))}
  await click('#frontline');await locked();
  await page.keyboard.down('KeyG');await wait(400);await shot('grenadeaim');
  await page.mouse.down({button:'right'});await page.mouse.up({button:'right'});await page.keyboard.up('KeyG');
  await wait(140);await check('fpkeys',/hold to aim/i);await open();await shot('planning');
  let t=await text('time'),ammo=await text('weapon');
  await check('mapSpeed',/paused/i);assert.equal(await page.locator('[data-soldier]').count(),10);
  let r=await page.locator('#radar').boundingBox();
  function xy(x,z){return [r.x+r.width*(.5+x*284/336/300),r.y+r.height*(.5+z*284/336/350)]}
  await page.mouse.click(...xy(-104,137));
  await check('mapCount',/Rifleman/);
  await page.keyboard.down('Shift');await page.mouse.click(...xy(100,137));await page.keyboard.up('Shift');
  await check('mapCount',/2 selected/);
  await page.mouse.move(...xy(-134,103));await page.mouse.down();await page.mouse.move(...xy(-70,174),{steps:5});await wait(90);await shot('planningdrag');
  await page.mouse.up();await check('mapCount',/3 selected/);
  await page.mouse.click(...xy(-106,-6),{button:'right'});await check('mapReport',/Saint-Roch/);
  await wait(300);await shot('planningwest');
  await click('#mapLane2');await check('mapCount',/3 selected/);
  await page.mouse.click(...xy(107,0),{button:'right'});await check('mapReport',/Sawmill/);
  await click('.mapsectors button[data-action="2"]');await check('mapReport',/Freight yard/);
  await key('Digit3');await check('mapReport',/Sawmill/);
  await key('Digit5');await check('mapCount',/4 selected/);await click('[data-action="here"]');await check('mapReport',/Moving to you/);
  await key('KeyX');await check('mapReport',/Holding/);
  await key('Space');await check('mapCount',/10 selected/);await key('KeyR');await check('mapReport',/HQ/);
  await page.locator('#mapRoster button').nth(3).click();await check('mapCount',/Medium tank/);
  await page.keyboard.down('Shift');await page.mouse.click(...xy(40,65),{button:'right'});await page.keyboard.up('Shift');
  await check('mapReport',/Moving directly/);assert.equal(t,await text('time'));assert.equal(ammo,await text('weapon'));
  await key('KeyP');await check('heading',/PAUSED/);await click('#resume');await check('mapCount',/Medium tank/);
  await key('KeyN');await locked();await page.waitForSelector('#fieldPanel',{state:'hidden'});
  await page.mouse.down();await wait(200);await page.mouse.up();await page.waitForFunction(()=>document.querySelector('#weapon strong').innerText==='7');
  await page.keyboard.down('KeyG');await wait(350);await page.keyboard.up('KeyG');
  await page.waitForFunction(()=>/Grenade in/.test(document.getElementById('fpkeys').textContent));
  await open();await check('mapCount',/Medium tank/);
  await page.setViewportSize({width:900,height:600});await wait(300);await shot('planningcompact');
  await click('[data-action="close"]');await locked();await key('KeyP');await click('#exit');
  await shot('planningmenusmall');await click('[data-level="0"]');await click('#frontline');await locked();await open();
  await check('mapSpeed',/20%/);await key('Digit4');await check('mapCount',/3 selected/);
  await key('Tab');await page.waitForSelector('#dock:visible');await check('sel',/3 units selected/);
  console.log('Command sheet passed. Map clicks, shift, drag, markers, group keys, order buttons, combat input, time, pointer lock, tactical handoff.');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
