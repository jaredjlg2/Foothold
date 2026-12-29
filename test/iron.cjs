const {chromium}=require(process.env.PW||'playwright'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await b.newPage({viewport:{width:1280,height:720}});
  let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,350))});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
  page.setDefaultTimeout(40000);
  // Speed up the offline match clock with simulated 110 ms browser frames.
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   let prev,now;
   window.walk=(code,n)=>new Promise(resolve=>{
    const down=type=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
    now=performance.now();prev=null;window.fast=true;
    down('keydown');
    function step(){
     if(--n>0)requestAnimationFrame(step);
     else {down('keyup');window.fast=false;resolve(null)}
    }
    requestAnimationFrame(step)
   });
   window.requestAnimationFrame=fn=>raf(t=>{
    if(t!==prev){prev=t;now=window.fast?(now??t)+110:t}
    fn(now)
   })
  });
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);
  const shot=name=>page.screenshot({path:'test/'+name+'.jpg',quality:92});
  const key=k=>page.keyboard.press(k);
  await page.waitForSelector('#frontline:enabled',{timeout:60000});
  await page.click('[data-map="ridge"]');
  await page.waitForSelector('#village:visible');
  const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(null)))));
  await frame();await shot('iron-menu');
  console.log('Ridge loaded',await page.title());
  for(const start of ['frontline','village']){
   await page.click('#'+start);await frame();await shot('iron-'+start);
   const walk=(code,n)=>page.evaluate(([k,n])=>window.walk(k,n),[code,n]);
   await walk('KeyW',start==='village'?9:13);await frame();await shot('iron-'+start+'-advance');
   if(start==='village'){
    await walk('KeyD',8);await frame();await shot('iron-stairs');
    await walk('KeyW',17);await frame();await shot('iron-upstairs');
    await key('Tab');await frame();await shot('iron-command')
   }
   if(start==='frontline'){await key('n');await frame();await shot('iron-field');await key('n')}
   await key('p');await page.click('#exit');await frame()
  }
  await page.click('[data-map="saire"]');await page.waitForSelector('#village',{state:'hidden'});
  await page.click('#frontline');await frame();await shot('iron-return');
  assert.deepEqual(errors,[]);console.log('Both deployments, map and return passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
