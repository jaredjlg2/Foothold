// The offline bundle includes individual 32 kHz mono PCM effects.
import {onRoad,ground} from './front.js';
import {eye} from './sim.js';
import {rayBox} from './navigation.js';
export const samples={};
const metal=new Set(['tank','rail','truck','freight','motor']);
const wood=new Set(['revet','stair','tree','cabin','cargo','logs','shed']);
export function flyby(at,src,to,surface=ground){
 const dx=to.x-src.x,dz=to.z-src.z,t=cap(((at.x-src.x)*dx+(at.z-src.z)*dz)/Math.max(.01,dx*dx+dz*dz));
 const x=src.x+t*dx-at.x,z=src.z+t*dz-at.z,h=surface(src.x,src.z)+(src.deck||0)+eye(src);
 return {distance:Math.hypot(x,z,h+t*(to.y-h)-surface(at.x,at.z)-(at.deck||0)-eye(at)),side:x*Math.cos(at.angle)+z*Math.sin(at.angle)<0?-1:1}
}
const cap=(x,min=0,max=1)=>Math.min(max,Math.max(min,x)),vary=()=>.952+.096*Math.random();
export class Sound{
 constructor(){this.mute=false;this.clips={};this.voices=0;this.foot=0;this.lastFly=-1;this.beat=0;this.round=0;this.steps=new WeakMap()}
 start(){
  try{
   if(!this.ctx){
    const a=this.ctx=new AudioContext(),limit=a.createDynamicsCompressor(),g=this.main=a.createGain();
    limit.threshold.value=-16;limit.knee.value=15;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.19;
    g.gain.value=this.mute?0:.63;g.connect(limit);limit.connect(a.destination);
    this.field=a.createBiquadFilter();this.field.type='lowpass';this.field.frequency.value=19000;this.field.Q.value=.28;this.field.connect(g);
    for(let [name,bytes] of Object.entries(samples)){
     let input=new Int16Array(bytes.buffer,44),b=a.createBuffer(1,input.length,32000),output=b.getChannelData(0);
     for(let i=0;i<input.length;i++)output[i]=input[i]/32768;
     this.clips[name]=b
    }
   }
   this.ctx.resume();this.click()
  }catch{this.mute=true}
 }
 toggle(){this.mute=!this.mute;if(this.main)this.main.gain.setTargetAtTime(this.mute?0:.63,this.ctx.currentTime,.014);this.click()}
 pause(){this.ctx?.suspend()}
 resume(){this.ctx?.resume()}
 play(key,vol=1,rate=1,pan=0,delay=0,cut=20000){
  const a=this.ctx,b=this.clips[key];
  if(!a||!b||this.mute||vol<.008||this.voices>=88||this.voices>52&&vol<.35)return;
  let src=a.createBufferSource(),g=a.createGain(),p=a.createStereoPanner();
  src.buffer=b;src.playbackRate.value=rate;g.gain.value=vol;p.pan.value=cap(pan,-1,1);
  if(cut<17500){
   let low=a.createBiquadFilter();low.type='lowpass';low.Q.value=.4;low.frequency.value=cut;src.connect(low);low.connect(g)
  }else src.connect(g);
  g.connect(p);p.connect(this.field);this.voices++;src.onended=()=>{this.voices--};
  src.start(a.currentTime+delay)
 }
 tone(from,to,volume,duration,delay=0){
  if(!this.ctx||this.mute)return;
  let a=this.ctx,t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(this.main);o.start(t);o.stop(t+duration+.01)
 }
 click(){this.play('release',.16,1.47)}
 hit(kill){this.tone(955,215,.14,.049);if(kill){this.play('lock',.18,.76,0,.031);this.tone(390,68,.22,.16,.025)}}
 space(at,p){
  let x=p.x-at.x,z=p.z-at.z,r=Math.hypot(x,z),angle=at.angle||0;
  return {r,pan:(x*Math.cos(angle)+z*Math.sin(angle))/Math.max(1,r)*.93,
    vol:Math.min(.87,12/(r+6))*(at.kind?1:.73),delay:Math.min(.76,r/343),cut:Math.max(680,21000/(1+r*.071))}
 }
 report(src,coax,empty){
  if(!this.ctx||this.mute)return;
  const smg=coax||['assault','mg','plane'].includes(src.kind),heavy=!coax&&(src.kind==='hunter'||src.kind==='rocket'||src.kind==='tank'||src.kind==='cannon');
  const pitch=vary()*(src.kind==='rocket'?1.23:coax?.88:1),odd=++this.round%2;
  if(src.kind==='sniper'&&!coax){
   this.play('report',.93,pitch*.84);this.play('crack',.67,pitch*1.09,.09,.009);
   this.play('valley',.43,.77,-.46,.11,4200);this.play('valley',.2,1.05,.62,.245,2300);
   this.play('release',.46,.81,.24,.43);this.play('rack',.55,.86,.21,.585);
   this.play('brass',.19,1.12,.72,.8);this.play('lock',.53,.77,.12,.935);
   this.tone(138,36,.29,.19);return
  }
  if(heavy){
   this.play('cannon',1,pitch);this.play('concussion',.53,pitch*.76,0,.012);
   this.play('rack',.25,.76,.34,.14,7400)
  }else{
   this.play(smg?'smg':'report',smg?.64:.88,pitch);
   this.play(smg?(odd?'action':'staccato'):(odd?'crack':'valley'),smg?.38:.66,pitch*(smg?1.17:.94));
   this.play('lock',smg?.09:.18,pitch*1.27,.41,.043,9700);
   if(!smg||odd)this.play('brass',smg?.066:.145,vary()*(smg?1.2:1),.66,.34+.14*Math.random(),14400);
   if(!smg){
    this.play('valley',.15,.91,-.69,.118,3100);this.play('crack',.097,.81,.62,.194,2100)
   }
   if(src.kind==='rifle'&&empty){
    this.play('brass',.56,1.17,.46,.102);
    for(let hz of [1847,2710,3590])this.tone(hz,hz*.985,.043,.48,.116)
   }
  }
  this.tone(heavy?112:smg?143:171,44,heavy?.34:.14,heavy?.33:.135)
 }
 event(e,s,f){
  if(!this.ctx||this.mute)return;
  let u=s.controlled,at=u||f.map,src=e.from||e,own=u&&src===u;
  const {r,pan,vol,delay,cut}=this.space(at,src);
  if(e.type==='shot'||e.type==='impact'){
   const smg=e.coax||src.kind==='assault'||src.kind==='bunker',heavy=e.heavy;
   const pitch=vary()*(src.kind==='rocket'?1.23:e.coax?.88:src.side?.94:1);
   if(e.type==='shot'){
   if(own){
    if(!e.presented)this.report(src,e.coax,!src.ammo)
   }else{
    const muffled=u&&r<55&&s.blocks.some(b=>b!==src&&b.h>2.2&&rayBox(u.x,u.z,src.x-u.x,src.z-u.z,b)<1);
    const key=heavy?'cannon':smg?'smg':r>24?'valley':'report';
    this.play(key,vol*(smg?.52:.9)*(muffled?.52:1),pitch,pan,delay,muffled?1350:cut);
    if(!heavy&&!smg&&r<45)this.play('crack',vol*.23,pitch*.92,pan*.76,delay+.04,cut*.56)
   }
   }
   if(e.fly){
    const a=e.fly.side;
    this.play('snap',.51,vary(),a*.65);this.play('whiz',.17,vary()*1.76,-a*.7,.02,10200)
   }
   if(!e.flight&&!heavy&&e.to.target?.side==null){
    const ip=this.space(at,e.to),kind=e.to.target?.kind;
    if(ip.r<38&&(kind||e.to.y-s.ground(e.to.x,e.to.z)<.35)){
     const key=metal.has(kind)?'brass':wood.has(kind)?'split':kind==='wall'||kind==='villa'?'chip':'grit2';
     this.play(key,ip.vol*.56,vary()*(metal.has(kind)?.73:1.18),ip.pan,.012+ip.delay,ip.cut);
     if(ip.r<16&&key==='chip')this.play('stone',ip.vol*.26,1.32*vary(),ip.pan,.034+ip.delay)
    }
   }
  }else if(e.type==='blast'||e.type==='dead'&&e.heavy){
   const loud=Math.min(1.26,35/(r+12))*(at.kind?1:.62);
   this.play('concussion',loud*.83,vary()*(e.r<4?1.08:.94),pan,delay,cut);
   this.play('blast',loud*.69,vary()*(e.r<4?1.21:1),pan,delay+.034,Math.min(19000,cut*1.57));
   if(r<23)this.play('stone',.29*loud,.83*vary(),-.47*pan,delay+.16,11000);
   if(u&&r<26){
    let w=1-r/26;
    f.shock=Math.max(f.shock,w);f.ringing=Math.max(f.ringing,w*1.4);this.tone(91,27,.48*w,.6,delay);
    if(r<14)this.tone(2830,2240,.028*w,1.19,delay+.06)
   }
  }else if(e.type==='reload'&&(own||r<13)){
   let key=e.stage===.16?'release':e.stage===.56?'lock':'rack';
   let scale=src.kind==='rocket'?.66:src.kind==='tank'?.42:src.kind==='assault'?1:.91;
   this.play(key,own?.47:.15*vol,scale*vary(),own?(e.stage===.56?-.24:.24):pan,delay,cut)
  }else if(e.type==='clink'){
   this.play('chip',.71*vol,.83,pan,delay,cut);this.play('brass',.22*vol,.72,pan,delay+.028,cut)
  }else if(e.type==='swing'){
   this.play('gear',own?.41:vol*.27,vary()*1.38,pan,0,7300)
  }else if(e.type==='strike'){
   this.play('grit1',.65*vol,.72,pan,0,3700);if(own||e.to===u)this.tone(170,39,.42,.19)
  }else if(e.type==='foot'&&own){
   this.foot++;
   if(u.kind==='tank'||u.kind==='hunter'){this.play('rack',.22,.41,0,0,1400);return}
   let crawl=u.posture==='prone';
   if(!crawl&&(s.ridge?Math.abs(u.x)<34&&Math.abs(u.z)<48||u.deck>0:onRoad(u.x,u.z)))this.play('chip',e.fast?.185:.096,.69*vary(),0,0,4300);
   if(e.fast&&this.foot%2)this.play('gear',.115,vary(),-.32,.051,5600);
   this.play(crawl?'gear':'grit'+(1+this.foot%4),crawl?.2:e.fast?.43:u.crouch?.16:.29,vary()*(crawl?.69:e.fast?1.18:1),this.foot%2?.17:-.17,0,8100)
  }else if(own&&['land','vault','jump','gear'].includes(e.type)){
   this.play(e.type==='land'?'grit1':'gear',.38,e.type==='land'?.75:1.14);
   if(e.type==='land')this.tone(90,37,.21,.21)
  }else if(e.type==='hurt'){this.play('grit4',.58,.64);this.tone(118,47,.31,.22)}
 }
 motion(u,f,s){
  if(!this.ctx||this.mute)return;
  if(u&&s)for(const a of s.men){
   if(a===u||a.kind==='tank'||!a.moving||(a.x-u.x)**2+(a.z-u.z)**2>225)continue;
   const n=Math.floor(a.walk*.83),last=this.steps.get(a);this.steps.set(a,n);
   if(last==null||n===last)continue;
   const {r,pan,delay}=this.space(u,a);
   this.play('grit'+(1+(n+a.id)%4),.23*(1-r/16)*(a.crouch?.3:1),vary(),pan,delay,5500)
  }
  this.field.frequency.setTargetAtTime(18500/(1+14*f.ringing),this.ctx.currentTime,.033);
  if(!u||u.hp/u.max>.34||this.ctx.currentTime<this.beat)return;
  this.beat=this.ctx.currentTime+.79;this.tone(83,41,.19,.19);this.tone(77,35,.14,.22,.142)
 }
}
