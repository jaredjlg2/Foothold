// Deterministic first-person comparisons. The helpers below only exist in the test bundle.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),assert=require('node:assert/strict');
const tag=(process.argv[2]||'current').replace(/[^a-z0-9_-]/gi,'');
const fast=!!process.env.FAST;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
 p.on('console',m=>{if(m.text().startsWith('Map geometry'))console.log(m.text());if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,450))}});
 let html=fs.readFileSync('Foothold.html','utf8').split('<script>')[0]+'</body></html>';
 let src=fs.readFileSync('main.js','utf8').replace('function lock(){','function lock(){f.free=true;return;').replace('function frame(t){','function frame(t){if(window.freeze)return;')+`
 import {OPTIC,BOLT_KNOB} from './marksman.js';
 window.inspectSight=()=>{
  const gun=v.guns.sniper,part=gun.children[0],lens=part.children.find(a=>a.geometry.type==='CircleGeometry');
  const {bolt,right}=v.arms.hands.sniper;
  const pose={...f,ads:OPTIC.through-.00001,swayX:.032,pace:.5,strafe:.45,step:1.1};
  v.arms.update(s.controlled,pose,0);
  const centre=lens.getWorldPosition(lens.position.clone());
  const screen=centre.clone().project(v.armCam);
  const drift=Math.hypot(screen.x*innerWidth/2,screen.y*innerHeight/2);
  let maxGap=0;
  for(const t of [.39,.48,.55,.64,.79,.95]){
   v.arms.update(s.controlled,{...pose,ads:0,boltAge:t},0);
   const knob=bolt.localToWorld(BOLT_KNOB.clone());
   maxGap=Math.max(maxGap,right.getWorldPosition(knob.clone()).distanceTo(knob))
  }
  return {drift,error:Math.abs(centre.z+OPTIC.relief),maxGap}
 };
 window.arrange=()=>{
  window.freeze=true;
  reset(true,true);
  const scout=s.men[3],target=s.men.find(a=>a.side);
  s.men[0].x=-9;s.men[0].z=29;
  for(const a of s.men){a.order=a.aim=null;a.scan=100;a.cd=100;a.angle=a.side?Math.PI:0}
  Object.assign(scout,{x:-4,z:26.5,cd:0});
  Object.assign(target,{x:-4,z:-10});
  scout.pitch=Math.atan2(s.ground(target.x,target.z)+1.65-s.ground(scout.x,scout.z)-eye(scout),36.5);
  f.free=true;f.messages=[]
 };
 window.report=(n)=>{
  const u=s.controlled;
  for(let j=0;j<n;j++){
   tick(s,1/60,player);f.clock+=1/60;events();
   // Age ejected brass and the hands between captures, even on frames
   // where the test skips the world render.
   if(u&&j<n-1)v.arms.update(u,f,1/60);
   if(!f.fresh){f.flash=Math.max(0,f.flash-1/60);f.kick*=Math.exp(-15/60)}
   f.hit=Math.max(0,f.hit-1/60);f.shake*=Math.exp(-12/60);f.fresh=false;
  }
  v.render(s,f,1/60);updateUI();
  if(!u)return {};return {kind:u.kind,aim:f.aim,mag:u.ammo,zoom:v.camera.fov,pins:s.intel[0].length,steady:f.steady,text:f.hitText,kills:u.kills,pose:u.posture}
 };
 `;
 const bundle=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;
 await p.route('http://foothold.test/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://foothold.test/');await p.addScriptTag({content:bundle});
 await p.waitForSelector('#frontline:enabled',{timeout:80000});
 await p.mouse.move(640,360);await p.evaluate(()=>arrange());
 const report=n=>p.evaluate(n=>report(n),n);
 const image=tag=>p.screenshot({path:'test/sniper-'+tag+'.jpg',quality:94});
 const toggle=()=>p.mouse.click(640,360,{button:'right'});
 await p.mouse.down({button:'right'});assert.equal((await report(24)).aim,true);
 await p.mouse.up({button:'right'});assert.equal((await report(36)).aim,false);
 await p.keyboard.press('KeyV');
 assert.equal((await report(40)).kind,'sniper');await image('ready');
 const sight=await p.evaluate(()=>inspectSight());
 assert.ok(sight.drift<.01&&sight.error<.00001&&sight.maxGap<.0001,JSON.stringify(sight));
 console.log('Projected centre error (px), eye relief error (m), bolt grip error (m)',sight);
 await toggle();await p.keyboard.down('ShiftLeft');
 let r=await report(60);assert.ok(r.zoom<22&&r.steady);
 await image('optic');
 const zoomWheel=async delta=>{
  await p.mouse.wheel(0,delta);
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  return report(2)
 };
 assert.ok(Math.abs((await zoomWheel(-120)).zoom-10.76)<.2);
 assert.ok(Math.abs((await zoomWheel(-120)).zoom-7.19)<.2);
 await image('12x');
 assert.ok(Math.abs((await zoomWheel(120)).zoom-10.76)<.2);
 await p.keyboard.press('Minus');assert.ok(Math.abs((await report(3)).zoom-21.34)<.2);
 await p.keyboard.press('KeyV');assert.equal((await report(2)).pins,1);await image('intel');
 await p.mouse.down();await p.mouse.up();
 r=await report(6);assert.equal(r.mag,4);assert.equal(r.kills,1);assert.equal(r.pins,0);assert.match(r.text,/HEADSHOT/);
 await image('hit');await report(30);await image('bolt');
 await p.keyboard.up('ShiftLeft');
 assert.ok((await report(78)).zoom<22,'the scope should return after a shot');
 await p.keyboard.press('KeyR');
 r=await report(90);assert.ok(r.zoom>65&&r.aim);await image('reload');
 r=await report(180);assert.ok(r.mag===5&&r.zoom<22,'the scope should return after reloading');
 await toggle();r=await report(60);assert.ok(!r.aim&&r.zoom>73);
 await toggle();assert.ok((await report(60)).zoom<22);
 await p.keyboard.press('KeyQ');r=await report(30);assert.ok(!r.aim&&r.kind!=='sniper');
 await p.keyboard.press('KeyV');r=await report(30);assert.ok(!r.aim&&r.kind==='sniper');
 await p.keyboard.press('KeyZ');assert.equal((await report(30)).pose,'prone');
 await p.keyboard.press('Tab');await report(1);
 await p.waitForSelector('#dock:visible',{timeout:6000});
 assert.ok(await p.isVisible('[data-buy="sniper"]'));await image('army');
 assert.deepEqual(errors,[]);
 console.log('Hold-to-aim M1, sniper toggle, radio, hit, bolt, reload, re-aim, unit switching, prone and purchase card passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
