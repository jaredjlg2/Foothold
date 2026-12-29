// Accelerate the simulation between rendering checks. The test bridge is not in the shipping build.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}});
 let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 let html=fs.readFileSync('Foothold.html','utf8').split('<script>')[0]+'</body></html>';
 let src=fs.readFileSync('main.js','utf8')+
 'window.advance=n=>{while(n-->0&&!s.over){tick(s,1/45,player);if(n<8)events();else s.events.length=0}return {over:s.over,enemy:s.sides[1],count:s.men.length,t:s.t}};'+
 'window.adjust=()=>{center(0,5);f.map.zoom=73;for(let u of army(s,0)){let p=s.major[u.x<-53?0:u.x>53?2:1];command(s,[u],p.x,p.z)}build(s,0,"barracks",-15,157)};'+
 'window.watch=()=>{center(0,-150);f.map.zoom=58};'+
 'window.startdeath=()=>{enter(army(s,0)[0],false);s.controlled.hp=1;s.shells.push({u:army(s,1)[0],x:s.controlled.x,z:s.controlled.z,left:0});let id=s.controlled.id;window.advance(1);return !!s.controlled&&s.controlled.id!==id};';
 let bundle=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text;
 await p.route('http://foothold.test/',route=>route.fulfill({contentType:'text/html',body:html}));await p.goto('http://foothold.test/');await p.addScriptTag({content:bundle});
 await p.click('#deploy');await p.evaluate(()=>{adjust();advance(45*36)});await p.waitForTimeout(800);
 await p.screenshot({path:'test/crossroads.jpg',quality:90});console.log('Fight',await p.evaluate(()=>advance(45*68)));
 await p.evaluate(()=>watch());await p.waitForTimeout(630);await p.screenshot({path:'test/enemy.jpg',quality:90});
 console.log('End',await p.evaluate(()=>advance(45*450)));
 await p.waitForTimeout(470);console.log(await p.innerText('#heading'));await p.click('#restart');
 assert.equal(await p.evaluate(()=>startdeath()),true);await p.waitForTimeout(500);
 await p.keyboard.press('Tab');await p.waitForTimeout(300);assert.deepEqual(errors,[]);console.log('Transferred to a surviving unit and back to command')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
