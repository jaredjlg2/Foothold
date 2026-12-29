// Run after visual.cjs before12 (v1.1) and visual.cjs after12 (v1.2).
const fs=require('node:fs'), {pathToFileURL}=require('node:url'), assert=require('node:assert/strict');
const title='Foothold-1.2-Comparison.html';
const scenes={front:'M1 Garand',gun:'Thompson',squad:'Infantry',street:'Bellcourt',room:'Interiors',trench:'Trenches',orchard:'Orchard',rifle:'Iron sights',rocket:'Launcher',base:'Rail yard'};
const photos={};
for(const tag of ['before12','after12']){
 const records=JSON.parse(fs.readFileSync('test/'+tag+'-metrics.json','utf8'));
 for(const name of Object.keys(scenes)){
  const img='data:image/jpeg;base64,'+fs.readFileSync('test/'+tag+'-'+name+'.jpg','base64');
  (photos[name]??=[]).push({img,metric:records.find(r=>r.name===name)})
 }
}
fs.writeFileSync(title,`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Foothold • First-person field test</title>
<style>
*{box-sizing:border-box}
body{background:#101612;color:#eeeade;margin:0;font:16px/1.45 Bahnschrift,system-ui,sans-serif}
main{margin:3vh auto;width:min(95vw,1280px,max(700px,135vh))}
header,footer,nav{display:flex;flex-wrap:wrap;align-items:center;gap:.45em;justify-content:space-between}
header{padding-bottom:1em;border-bottom:1px solid #465049}
h1{margin:0;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(23px,3.3vw,35px);line-height:1.15}
small,b,button{font:600 12px/1.2 Bahnschrift,system-ui,sans-serif;color:#e1be7e;letter-spacing:.12em;text-transform:uppercase}
span{color:#c2c8be;font-size:14px}
nav{margin:1em 0;justify-content:start}
button{background:#202922;border:1px solid #405044;color:#e4e8df;letter-spacing:.045em;padding:.85em .9em;cursor:pointer}
button:hover{background:#334338}
button[aria-pressed=true]{color:#141b16;background:#dfbf83;border-color:#dfbf83}
figure{--split:40%;margin:0;position:relative;aspect-ratio:16/9;overflow:hidden;background:#252921;isolation:isolate}
figure>*{position:absolute}
img,input{inset:0;width:100%;height:100%;user-select:none}
#old{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
b{background:#0e1612e8;color:white;padding:8px 12px;top:12px;left:12px}
b.new{right:12px;left:auto;color:#eac382}
i{pointer-events:none;top:0;bottom:0;left:var(--split);width:2px;background:#ffefd0;box-shadow:0 0 3px #000}
i:after{content:'‹  ›';white-space:pre;display:grid;place-items:center;position:absolute;top:50%;transform:translate(-50%,-50%);width:44px;height:44px;color:#112017;background:#f3d79d;border-radius:50%;font:bold 23px sans-serif;box-shadow:0 1px 8px #10181288}
input{margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
input::-webkit-slider-thumb{width:1px}
figure:focus-within{outline:2px solid #eac382;outline-offset:3px}
footer{padding-top:12px;font-variant-numeric:tabular-nums}
#stats{font-size:15px;color:#f1e4c3}
p{color:#97a69d;font-size:13px;margin:8px 0 0}
@media(max-width:650px){nav{gap:5px}button{font-size:10px;padding:9px 6px}b{font-size:10px;top:6px;left:6px}b.new{right:6px}i:after{width:33px;height:33px}}
</style>
<main><header><div><small>Foothold &nbsp; / &nbsp; Western Front</small><h1>First-person graphics</h1></div>
<span>Drag across the scene or use the arrow keys to compare.</span></header>
<nav aria-label="Choose a scene">${Object.entries(scenes).map(([k,n])=>'<button data-scene="'+k+'">'+n+'</button>').join('')}</nav>
<figure id="scene"><img id="fresh" alt=""><img id="old" alt=""><b>1.1 &nbsp; Before</b><b class="new">1.2 &nbsp; After</b><i></i>
<input aria-label="Percentage of version 1.1 visible" type="range" min="0" max="100" value="40"></figure>
<footer><span id="label"></span><span id="stats" aria-live="polite"></span></footer>
<p>In-game captures at 1280 × 720 with the HUD hidden. Frame rates and geometry counts are averages from short camera sweeps on one PC. Online play and other hardware may differ.</p></main>
<script>
const photos=${JSON.stringify(photos)};
const get=id=>document.getElementById(id);
const slider=document.querySelector('input');
slider.oninput=()=>get('scene').style.setProperty('--split',slider.value+'%');
const buttons=[...document.querySelectorAll('button')];
function show(b){
 for(const tab of buttons)tab.setAttribute('aria-pressed',String(tab===b));
 const key=b.dataset.scene,[a,c]=photos[key];
 get('old').src=a.img;get('fresh').src=c.img;
 get('old').alt=b.textContent+' in version 1.1';get('fresh').alt=b.textContent+' in version 1.2';
 get('label').textContent=(['front','rifle','squad','base'].includes(key)?'Val de Saire':'Operation Iron Ridge')+'  /  '+b.textContent;
 get('stats').textContent=a.metric&&c.metric?a.metric.fps+' → '+c.metric.fps+' FPS    ·    '+a.metric.kTris.toLocaleString()+'k → '+c.metric.kTris.toLocaleString()+'k triangles per frame':'';
}
for(const b of buttons)b.onclick=()=>show(b);
show(buttons[0])
</script></html>`);
if(process.env.PW)(async()=>{
 const browser=await require(process.env.PW).chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:940}});
  await p.goto(pathToFileURL(title).href);
  for(const key of Object.keys(scenes)){
   await p.click('[data-scene="'+key+'"]');
   assert.ok(await p.evaluate(async()=>{for(const i of document.images){await i.decode();if(i.naturalWidth!==1280)return false}return true}))
  }
  await p.click('button');await p.focus('input');await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('figure').evaluate(el=>el.style.getPropertyValue('--split')),'41%');
  await p.screenshot({path:'test/comparison.jpg',quality:92});
  console.log('Verified',Object.keys(scenes).length,'pairs of screenshots and the comparison slider')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
