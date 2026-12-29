// Real, offline HTML. Only public keyboard and mouse input.
const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1440,height:810}});
  let errors=[];page.on('pageerror',err=>{errors.push(err.message);console.log(err.message)});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,180))}});
  page.setDefaultTimeout(32000);
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:94});
  const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k),read=s=>page.locator(s).innerText();
  const expectText=(id,s)=>page.waitForFunction(([id,s])=>document.getElementById(id).innerText.toLowerCase().includes(s.toLowerCase()),[id,s],{timeout:7000});
  await page.waitForSelector('#frontline:enabled');let box=await page.locator('#frontline').boundingBox();
  await page.click('#frontline');await expectText('weapon','M1 Garand');await wait(200);
  await key('KeyF');await expectText('squad','Following');await shot('follow');

  await page.keyboard.down('KeyF');await page.waitForSelector('#squadWheel:visible');
  await page.mouse.move(box.x+box.width/2+120,box.y+box.height/2,{steps:3});
  console.log('Wheel',await read('#squadWheel'));
  await expectText('squadWheel','Flank right');await shot('wheel');
  await page.keyboard.up('KeyF');await expectText('squad','Flank right');await shot('flank');
  console.log('Issued',await read('#squad'));
  await page.keyboard.down('KeyF');await page.waitForSelector('#squadWheel:visible');
  await page.mouse.click(704,419,{button:'right'});await page.keyboard.up('KeyF');await page.waitForSelector('#squadWheel',{state:'hidden'});
  await expectText('squad','Flank right');
  await key('Digit3');await expectText('squad','Suppressing');await shot('suppress');
  await key('Digit2');await expectText('squad','cover');await shot('cover');
  await key('Digit7');await expectText('squad','holding');await key('KeyT');await expectText('feed','6 XP');
  await key('Tab');await page.waitForSelector('#dock:visible');
  await key('KeyP');await page.click('#restart');await expectText('weapon','M1 Garand');
  await key('Digit8');await expectText('squad','Focus fire');
  await key('Digit6');await expectText('squad','move up');
  await key('Digit4');await expectText('squad','flank left');
  await key('KeyQ');await expectText('squad','ready');
  await key('KeyF');await expectText('squad','following');
  await key('KeyP');await page.waitForSelector('#modal:visible');await shot('squadmanual');
  console.log('Follow, radial flank, cancel, suppression, cover, hold, rally lock, map, restart, focus, move, switch and pause passed');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
