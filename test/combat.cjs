// Step the real camera and controls at known times. No debug API in the release.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,600))}});
 let html=fs.readFileSync('Foothold.html','utf8').split('<script>')[0]+'</body></html>';
 let src=fs.readFileSync('main.js','utf8').replace('function frame(t){','function frame(t){if(window.freeze)return;')+`
 window.tickTest=(n,params={})=>{
  window.freeze=true;let u=s.controlled;
  if(params.choose!=null){enter(s.men[params.choose],false);u=s.controlled}
  if(params.pose){
   u.x=-4;u.z=20;u.angle=0;
   const m=s.men[1];
   m.x=u.x-.42;m.z=u.z-3.4;m.height=params.pose==='prone'?.49:1.06;
   m.posture=params.pose;m.crouch=true;m.angle=Math.PI*.42;m.pitch=0;m.order=null;m.aim=null;
   u.pitch=-.19
  }
  if(params.nearFrag)s.shells.push({u:{side:1},side:1,x:u.x+3,z:u.z-.5,sx:u.x+4,sy:2,sz:u.z-15,y:.1,arc:1.8,flight:.96,left:.84});
  if(params.fx)s.events.push({type:'blast',x:-1,z:14,r:5});
  if(params.sweep){
   s.men=s.men.filter(o=>!o.side);s.arty.length=0;s.aiBuy=s.aiOrders=1000;s.advanceStarted=true
  }
  if(params.key)keydown({code:params.key,preventDefault(){}});if(params.up)keys.delete(params.up);
  if(params.aim!=null)f.aim=params.aim;
  if(params.trigger)fire(s,f,u);
  f.messages=[];v.renderer.setPixelRatio(1);v.renderer.shadowMap.needsUpdate=true;
  if(params.phase!==undefined){u.reloadTime=spec[u.kind].reload;u.reload=(1-params.phase)*u.reloadTime}
  if(params.end){u.reload=0;u.ammo=spec[u.kind].clip}
  for(let i=0;i<n;i++){let h=Math.min(.018,n-i>0?.01667:.001);tick(s,h,player);if(i<n-1)s.events=s.events.filter(e=>!['shot','blast'].includes(e.type))}
  if(n>0)f.kick*=Math.exp(-n*.25);
  run(.001);
  return {eye:eye(u),pose:u.posture,ammo:u.ammo,moving:u.moving,ads:f.ads,clips:Object.keys(sound.clips).length,ctx:sound.ctx?.state,swing:u.swing}
 };
 `;
 let bundle=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text;
 await p.route('http://foothold.test/',r=>r.fulfill({body:html,contentType:'text/html'}));await p.goto('http://foothold.test/');await p.addScriptTag({content:bundle});
 const shot=name=>p.screenshot({path:'test/'+name+'.jpg',quality:92});
 const step=async(n,params,name)=>{let result=await p.evaluate(([n,o])=>tickTest(n,o),[n,params]);if(name)await shot(name);return result};
 await p.waitForSelector('#frontline:enabled',{timeout:45000});await shot('title');await p.click('#frontline');
 let a=await step(24,{},'frontline');console.log(a);assert.equal(a.clips,24);
 await step(19,{key:'KeyG'},'readyFrag');
 await p.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyG'}))});
 await step(7,{},'throwing');await step(26,{});
 await step(1,{fx:true},'blast');await step(10,{sweep:true,key:'KeyB'},'knife');await step(34,{},'after');
 assert.equal((await step(20,{key:'KeyC'},'kneel')).pose,'kneel');
 assert.equal((await step(22,{key:'KeyZ'},'prone')).pose,'prone');
 assert.ok((await step(95,{key:'KeyS'})).moving);await step(22,{up:'KeyS',key:'KeyZ'});
 let h=await step(16,{key:'Space'},'jump');console.log('jump',h.eye);assert.ok(h.eye>2);
 await step(46,{aim:true},'sight');let shot1=await step(1,{trigger:true},'fired');assert.equal(shot1.ammo,7);
 await step(18,{aim:false,key:'KeyR'},'reload1');await step(0,{phase:.4},'reload2');await step(0,{phase:.545},'reload3');
 await step(0,{end:true});await step(26,{choose:2},'smg');await step(26,{aim:true},'thompsonSight');
 await step(20,{aim:false},'advance');await step(0,{phase:.27},'mag');await step(0,{phase:.42},'mag2');
 await step(0,{end:true});await step(28,{choose:7},'rocket');await step(0,{phase:.47},'shell');
 await step(1,{choose:0,end:true,pose:'prone'},'crawlingBuddy');
 await step(38,{pose:'prone'},'buddyProne');await step(8,{pose:'kneel'},'buddyKneel');await step(8,{nearFrag:true},'warning');
 assert.deepEqual(errors,[]);console.log('Combat render checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
