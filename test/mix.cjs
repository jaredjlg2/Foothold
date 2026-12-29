// Render the actual Web Audio graph in Chrome for a timing and clipping check.
const {chromium}=require(process.env.PW||'playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage();
  const samples=Object.fromEntries(fs.readdirSync('assets').filter(k=>k.endsWith('.wav')).map(k=>[k.slice(0,-4),fs.readFileSync('assets/'+k).toString('base64')]));
  const code=`import {Sound,samples} from './sound.js';
  window.mix=async files=>{
   for(let [key,val] of Object.entries(files))samples[key]=Uint8Array.from(atob(val),v=>v.charCodeAt(0));
   const ctx=new OfflineAudioContext(2,32000*8,32000),resume=ctx.resume.bind(ctx);
   window.AudioContext=function(){return ctx};ctx.resume=()=>{};
   const s=new Sound();s.start();
   let u={kind:'rifle',side:0,x:0,z:0,angle:0,ammo:4,posture:'stand'};
   const at=(t,cb)=>ctx.suspend(t).then(()=>{cb();return resume()});
   const cues=[at(.2,()=>s.report(u,false,false)),at(.86,()=>s.report(u,false,true))];
   for(const stage of [.16,.56,.79])cues.push(at(1+stage*1.8,()=>s.event({type:'reload',stage,from:u},{controlled:u},{})));
   for(let i=0;i<6;i++)cues.push(at(2.92+i*.094,()=>s.report({kind:'assault'},false,false)));
   cues.push(at(4,()=>s.event({type:'shot',from:{kind:'rifle',side:1,x:-10,z:-18},to:{x:.3,y:1.4,z:.2},fly:{side:1}},{controlled:u,blocks:[]},{})));
   cues.push(at(4.7,()=>s.event({type:'clink',x:1,z:3},{controlled:u},{})));
   cues.push(at(5.07,()=>s.event({type:'blast',r:6,x:3,z:-7},{controlled:u},{})));
   const output=await ctx.startRendering();await Promise.all(cues);
   const a=output.getChannelData(0),b=output.getChannelData(1);
   let peak=0,sum=0,bins=new Array(8).fill(0);
   const ints=new Int16Array(a.length);
   for(let i=0;i<a.length;i++){
    peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]));sum+=a[i]*a[i];bins[Math.floor(i/32000)]+=a[i]*a[i];
    ints[i]=Math.round((a[i]+b[i])*.5*32767)
   }
   const bytes=new Uint8Array(ints.buffer);let str='';
   for(let i=0;i<bytes.length;i+=8000)str+=String.fromCharCode(...bytes.subarray(i,i+8000));
   return {peak,rms:Math.sqrt(sum/a.length),bins,data:btoa(str)}
  }`;
  const content=require('esbuild').buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text;
  await page.addScriptTag({content});
  const {peak,rms,bins,data}=await page.evaluate(files=>window.mix(files),samples);
  console.log('8s stereo mix',peak,'peak',rms,'RMS');
  assert.ok(peak<1&&rms>.005&&bins.slice(0,6).every(n=>n>0));
  if(process.argv[2]){
   const pcm=Buffer.from(data,'base64'),hdr=fs.readFileSync('assets/blast.wav').subarray(0,44);
   hdr.writeUInt32LE(36+pcm.length,4);hdr.writeUInt32LE(pcm.length,40);fs.writeFileSync(process.argv[2],Buffer.concat([hdr,pcm]))
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
