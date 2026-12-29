// Walk the three fronts in a test-only build using the shipped model bundle.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 let b=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:810}});
 let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text().slice(0,1100))}});
 const html=fs.readFileSync('Foothold.html','utf8').split('<script>')[0]+'</body></html>';
 const src=fs.readFileSync('main.js','utf8')+[
 'window.look=(x,z,zoom,unit,yaw=0,pitch=0)=>{s.aiBuy=s.aiOrders=Infinity;f.messages.length=0;f.clock=0;',
 'if(s.controlled)leave(); if(unit!=null){let a=s.men[unit];enter(a,false);f.free=true;a.x=x;a.z=z;a.angle=yaw;a.pitch=pitch;}',
 'else{center(x,z);f.map.zoom=zoom};v.renderer.setPixelRatio(1);v.renderer.shadowMap.needsUpdate=true;renderFrames=0;fpsElapsed=0;run(.01)};',
 'window.testSmoke=()=>{s.sides[0].smoke=true};window.testOrders=()=>f.selected.map(a=>a.order?.x);'
 ].join('');
 let bundle=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text;
 await p.route('http://foothold.test/',r=>r.fulfill({body:html,contentType:'text/html'}));await p.goto('http://foothold.test/');await p.addScriptTag({content:bundle});
 const shot=async name=>{await p.waitForTimeout(540);await p.screenshot({path:'test/'+name+'.jpg',quality:92})};
 await p.waitForSelector('#deploy:enabled');await shot('title');await p.click('#deploy');await p.keyboard.press('4');await p.click('#flags [data-i="0"]',{button:'right'});let orders=await p.evaluate(()=>testOrders());assert.equal(orders.length,3);assert.ok(orders.every(x=>x<-98));
 for(let [id,...data] of [
  ['map',0,150,53],['village',-106,-4,87],['mill',103,1,92],['overview',0,0,312],
  ['field',-3.5,145,0,0],['town',-104,17,0,1,-.26,.08],['woods',107,34,0,2,.04,.03],['rocket',61,1,0,7,-1.55,0]
 ]){
  await p.evaluate(d=>look(...d),data);await shot(id)
 }
 await p.evaluate(()=>look(-3.5,145,0,0));await p.mouse.move(720,405);await p.mouse.down({button:'right'});await p.waitForTimeout(680);await shot('sight');await p.mouse.up({button:'right'});
 await p.evaluate(()=>testSmoke());await p.keyboard.press('e');await shot('smoke');assert.deepEqual(errors,[]);console.log('Tested all three fronts, sector orders, smoke and weapon views')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
