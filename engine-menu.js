import {useBlood} from './engine.js';
import {compare} from './benchmark.js';

const $=id=>document.getElementById(id);
let selected=false;
export function soloEngine(play){
 useBlood(play&&selected)
}
export function engineMenu(){
 const buttons=[...document.querySelectorAll('[data-engine]')];
 const status=$('engineStatus'),dialog=$('comparison'),run=$('measure'),result=$('measurement');
 function select(v4){
  try{
   useBlood(v4);
   selected=v4;
   status.textContent=v4?'V6 · Blood':'V3 · JavaScript'
  }catch{
   useBlood(false);selected=false;
   buttons[1].disabled=true;run.disabled=true;
   status.textContent='V3 · Blood unavailable'
  }
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(selected))));
  useBlood(false)
 }
 const params=new URLSearchParams(location.search);
 select(params.get('engine')!=='v3');
 buttons.forEach((b,i)=>b.onclick=()=>{select(i===1);b.blur()});
 $('compare').onclick=()=>dialog.showModal();
 $('dismiss').onclick=()=>dialog.close();
 run.onclick=async()=>{
  run.disabled=true;$('dismiss').disabled=true;
  dialog.oncancel=e=>e.preventDefault();
  result.textContent='';$('timings').hidden=true;
  try{
   const {median:[js,wasm],matched}=await compare(async(round,engine)=>{
    result.textContent=(round?'Round '+round+' of 4':'Warming up')+' · '+(engine?'V6 Blood':'V3 JavaScript');
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
   });
   $('jsTime').textContent=js.toFixed(1)+' ms';
   $('wasmTime').textContent=wasm.toFixed(1)+' ms';
   $('timings').hidden=false;
   const change=100*(wasm/js-1);
   result.textContent=matched?'V6 took '+Math.abs(change).toFixed(1)+'% '+(change<0?'less':'more')+' time. Sampled game states matched.':'Simulation samples differed. Repeat the test before comparing speeds.'
  }catch(error){result.textContent='Comparison failed. '+error.message}
  finally{run.disabled=false;$('dismiss').disabled=false;dialog.oncancel=null}
 }
}
