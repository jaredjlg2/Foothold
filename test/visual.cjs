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
 let src=fs.readFileSync('main.js','utf8').replace('function lock(){','function lock(){return;').replace('function frame(t){','function frame(t){if(window.freeze)return;')+`
 window.viewTest=async(name,n,fast)=>{
  window.freeze=true;
  const map=name.startsWith('snipe')||['front','rifle','squad','base','face','chapel','rail','armor'].includes(name)?'saire':'ridge';
  if(s.map!==map)chooseMap(map);
  reset(true,true,name==='room'||name==='street');
  if(name==='gun'||name==='room')enter(s.men[2],false);
  if(name==='rocket')enter(s.men[7],false);
  if(name.startsWith('snipe')){
   enter(s.men[3],false)
  }
  const u=s.controlled;
  const point=(o,x,z,angle=0,pitch=0)=>{Object.assign(o,{x,z,angle,pitch,deck:0,order:null});let model=v.objects.get(o);if(model)model.p.rotation.y=-angle};
  if(name==='chapel')point(u,-113,-3,-.53,.23);
  if(name==='rail')point(u,-6,34,-.65,.04);
  if(name==='armor'){
   point(u,3,131,-.45,-.11);
   const tank=s.men.find(o=>o.kind==='tank');
   point(tank,-1,124,2.05);tank.hull=2.05;tank.hp=tank.max*.37
  }
  if(name==='face'){
   point(u,1,126,0,.10);point(s.men[1],1,125.525,3.142)
  }
  if(name==='squad'){
   point(u,1,126,0,-.185);point(s.men[1],.36,123.5,2.46);point(s.men[12],1.93,122.4,-2.44);
   point(s.men[3],-1.2,120,.5);point(s.men[4],2,115,.34)
  }
  if(name.startsWith('snipe')){
   f.free=true;
   if(name!=='snipeStart'){
   point(s.men[0],-8,29,0,0);point(u,-4,26.5,0,0);
   const foe=s.men.find(a=>a.side);
   point(foe,-4,-10,3.14);
   u.pitch=Math.atan2(s.ground(foe.x,foe.z)+1.45-s.ground(u.x,u.z)-eye(u),36.5);
   }
   f.ads=name==='snipeAds'?1:0;f.aim=!!f.ads;u.air=.67;f.steady=true;
   if(/^snipeRaise[0-9]+$/.test(name)){f.ads=Number(name.slice(10))/100;f.aim=true}
   if(name==='snipeBolt'){f.boltAge=.59;u.fireAge=.59;u.ammo=4;u.cd=.93}
   if(name==='snipeLoad'){u.ammo=0;u.reloadTime=3.65;u.reload=2.15}
  }
  if(name==='base')point(u,6.4,147,-.47,-.08);
  if(name==='orchard')point(u,85,38,.2,-.29);
  if(name==='street')point(u,-106,26,-.36,.012);
  if(name==='room')point(u,-117.3,16.4,.16,-.07);
  if(name==='gun'||name==='rocket')point(u,-.4,18,0,-.05);
  if(name==='rifle'){f.aim=true;f.ads=1}
  f.messages=[];f.clock=1;f.draw=0;f.shake=f.sprint=0;
  if(name==='snipeRun'){f.sprint=.91;f.step=2.4;f.pace=.87}
  const renderer=v.renderer,gl=renderer.getContext();
  v.setGraphics(fast?'low':'ultra');v.budget.level=0;v.resolution();renderer.info.autoReset=false;
  const start=u.angle;

  function render(t){
   renderer.info.reset();u.angle=start+Math.sin(t*.047)*.18;
   f.clock=1+t/60;v.render(s,f,.01666)
  }
  if(window.measureStorage){
   const data=new Set(),meshes=new Set();let expanded=0;
   for(const {world} of v.maps.values())world.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    if(!meshes.has(g)&&g.index&&g.attributes.normal?.normalized&&g.attributes.color?.normalized){
     expanded+=44*g.index.count-g.index.array.byteLength-32*g.attributes.position.count
    }
    meshes.add(g);
    if(g.index)data.add(g.index.array);
    for(const a of Object.values(g.attributes))data.add(a.array)
   });
   console.log('Map geometry',v.maps.size,meshes.size,Math.round([...data].reduce((sum,a)=>sum+a.byteLength,0)/1048576)+' MiB, saved '+Math.round(expanded/1048576)+' MiB on baked props')
  }
  const next=()=>new Promise(r=>requestAnimationFrame(r));
  for(let i=0;i<7;i++){await next();render(0)}
  await next();
  let stamps=[],calls=0,triangles=0,pre=performance.now();
  for(let i=1;i<=n;i++){
   render(i);calls+=renderer.info.render.calls;triangles+=renderer.info.render.triangles;
   await next();let now=performance.now();stamps.push(now-pre);pre=now
  }
  render(0);renderer.info.autoReset=true;
  if(name==='snipeProfile'){
   // Inspect the mount, grip, cuff and bolt connections away from the normal camera.
   v.guns.sniper.rotation.set(.02,.99,-.06,'YXZ');
   v.guns.sniper.position.set(.352,.023,-.5);
   renderer.clearDepth();renderer.clear();renderer.render(v.armScene,v.armCam)
  }
  c.clearRect(0,0,hud.width,hud.height);$('game').hidden=!name.startsWith('snipe');$('modal').hidden=true;
  if(name.startsWith('snipe'))updateUI();
  const mean=stamps.reduce((a,b)=>a+b,0)/n;
  return {name,fps:Math.round(1000/mean),p95:Math.round(stamps.sort((a,b)=>a-b)[Math.floor(n*.95)]||0),draws:Math.round(calls/n),kTris:Math.round(triangles/1000/n),width:gl.drawingBufferWidth}
 };
 `;
 const bundle=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text;
 await p.route('http://foothold.test/',r=>r.fulfill({body:html,contentType:'text/html'}));
 await p.goto('http://foothold.test/');await p.evaluate(flag=>window.measureStorage=flag,!!process.env.STORAGE);await p.addScriptTag({content:bundle});
 await p.waitForSelector('#frontline:enabled',{timeout:80000});
 const results=[];
 for(const name of (process.env.VIEWS||'front,rifle,squad,base,trench,gun,room,street,orchard,rocket').split(',')){
  const n=['front','squad','trench','street','orchard'].includes(name)?+(process.env.FRAMES||72):0;
  const r=await p.evaluate(a=>viewTest(...a),[name,n,fast]);
  if(n){results.push(r);console.log(JSON.stringify(r))}
  await p.screenshot({path:'test/'+tag+'-'+name+'.jpg',quality:95});
 }
 fs.writeFileSync('test/'+tag+'-metrics.json',JSON.stringify(results,null,2));assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
