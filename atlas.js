import {chart} from './fieldmap.js';
import {isFFA} from './frontiers.js';

const scenes={
 saire:['Village · Rail yard','#efb865','#997150','village'],
 ridge:['Hilltop · Trenches','#d88565','#764d47','ridge'],
 pass:['Forest · Long sightlines','#a6ced5','#476b70','peaks'],
 canal:['Industry · Bridges','#d7a27a','#805d48','works'],
 fort:['Ramparts · Close combat','#e6cc98','#988159','fort'],
 delta:['Wetlands · Flanking','#9fcbb3','#577265','mill'],
 crown:['Fortified gates · Rush','#e9ad70','#915b44','gates'],
 estuary:['Channels · Shallows','#92cddd','#486a80','port'],
 six:['Junctions · Supply lines','#ddb891','#916654','roads']
};

// Small landscape prints keep each field recognizable without loading nine 3D worlds.
function print(id){
 const [,sky,far,kind]=scenes[id];
 const pine='<path d="M0 0l-7 17h4l-7 13h5l-8 13h11v8h4v-8h11L5 30h5L3 17h4Z"/>';
 const house='<path d="M0 0v-13l10-9h19l9 9H20V0Z"/><path d="M20 0v-12h18V0Z" opacity=".75"/>';
 const turret='<path d="M0 0v-30h5v5h5v-5h5v5h5v-5h5V0Z"/>';
 const pole='<path d="M0 0v-40h2V0ZM-9-32v-2h20v2Z"/>';
 const at=(p,x,y,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+p+'</g>';
 const scene={
  village:at(house,65,63)+at(house,141,60,.85)+'<path d="M96 60V36h10V22l6-18 6 18v14h9l10 10v14Z"/>'+at(pole,28,63,1.15)+'<path d="M-2 12Q60 42 99 33" stroke="currentColor" fill="none"/>',
  ridge:'<path d="M0 72L73 44 122 32 164 35 220 61V80H0ZM124 33V6h2v27Zm2-26q11-6 25 0l-7 4 7 5q-13-4-25 1Z"/>'+[0,1,2,3].map(i=>'<path transform="translate('+(40+i*43)+' '+(54-i*4)+')" d="M0 0l5-3 13 21-5 3ZM0 18L14-4l4 3L5 21Z"/>').join(''),
  peaks:'<path d="M0 64L62 12 93 41 136 3 192 53 220 37V85H0Z" opacity=".55"/><path d="M118 24L136 3 157 23 143 17 139 24 132 14Z" fill="#fff5d3"/>'+[6,29,49,66,89,159,175,199,212].map((x,i)=>at(pine,x,68-[60,39,53,35,23,32,53,66,41][i],[60,39,53,35,23,32,53,66,41][i]/49)).join(''),
  works:'<path d="M9 60V39L31 29v10l22-10v10l22-10v12h18v19ZM23 38l2-29h7l2 29zm22 0 2-20h6l2 20ZM95 56h125v5H95Zm18 5h6v15h-6zm71 0h6v15h-6z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M92 56l19-20h73l22 20M111 36l14 20 14-20 14 20 14-20 17 20"/>',
  fort:at(turret,34,61,1.3)+at(turret,151,61,1.3)+at(turret,95,47,1.1)+'<path d="M5 64l36-20h140l34 20v10H5ZM96 70h24V56a12 12 0 0 0-24 0Z" fill-rule="evenodd"/>',
  mill:at(house,119,56,.85)+'<path d="M83 58l4-23 8-7 7 7 4 23Zm90-3V24h4v31Z"/><path d="M146 36q1-32 31-27 26 0 29 34l-9-12-3 17-7-18-3 9-11-15-14 21-1-12-10 13Z"/><path stroke="currentColor" stroke-width="5" d="M74 13l43 38m-43 0 43-38"/>',
  gates:[23,83,143].map(x=>at(turret,x,63,1.2)+at(turret,x+28,63,.8)).join('')+'<path d="M0 45h220v12H0Zm97-12V5h2v28Zm2-27h24l-7 5 7 5H99Z"/>',
  port:'<path d="M53 57l4-32h11l4 32ZM54 23v-3h17v3Zm1-12 8-7 8 7ZM58 10v11h2V10Zm8 0v11h2V10ZM0 44l50 4 54 12H0Zm132 8h59l-9 9h-42Zm11 0v-7h23v7zm12-7V28h2v17Z"/>',
  roads:at(pole,25,65,1.45)+at(pole,75,60,.72)+at(pole,95,60,.42)+at(house,130,55,.7)+'<path fill="none" stroke="currentColor" d="M-2 5Q68 46 98 49"/><path d="M173 67V16h4v51Zm-15-41h35v9h-35l-6-5Zm42 12h-36v9h36l6-5Z"/>'
 }[kind];
 const water=['mill','port','works'].includes(kind);
 return '<svg viewBox="0 0 220 80" preserveAspectRatio="none" aria-hidden="true" style="color:#1a2727;fill:currentColor;background:'+sky+'"><circle cx="'+(id==='pass'||id==='saire'?154:72)+'" cy="25" r="17" fill="#fff2c7"/><path fill="'+far+'" d="M0 34l33 6 41-13 52 15 50-11 44 9v40H0Z"/><path fill="#263b37" opacity=".5" d="M0 48l49-6 61 12 69-16 41 7v35H0Z"/>'+(water?'<path fill="#a1bdba" d="M0 55h220v25H0Z"/><path fill="#f2dcac" d="M0 60h155L0 64Zm60 9h151l-90 3Z"/>':'<path d="M0 55l96 3 77-5 47 6v21H0Z"/>')+scene+(kind==='roads'?'<path fill="#c59971" d="M103 56h7l60 24h-50Zm4 0L38 80H11Z"/>':'')+'</svg>'
}
const el=id=>document.getElementById(id);
export function setupAtlas(){
 const pick=el('battlefield'),dialog=el('fieldPicker');
 const buttons=[...document.querySelectorAll('#mapChoice button')];
 for(const b of buttons){
  const id=b.dataset.map,name=b.textContent;
  b.classList.add('fieldCard');
  b.innerHTML=print(id)+'<strong>'+name+'</strong><small>'+scenes[id][0]+'</small>';
  const copy=b.cloneNode(true);
  copy.removeAttribute('data-map');copy.hidden=false;copy.value=id;
  copy.onclick=()=>{
   if(pick.disabled||pick.querySelector('option[value="'+id+'"]').disabled)return;
   dialog.close();pick.value=id;pick.dispatchEvent(new Event('change',{bubbles:true}))
  };
  el(isFFA(id)?'freeFields':'teamFields').append(copy)
 }
 el('browseFields').onclick=()=>{
  if(pick.disabled)return;
  for(const b of dialog.querySelectorAll('.fieldCard')){
   b.disabled=pick.querySelector('option[value="'+b.value+'"]').disabled;
   b.setAttribute('aria-pressed',String(pick.value===b.value))
  }
  dialog.showModal();dialog.querySelector('[aria-pressed=true]')?.focus()
 };
 el('closeFields').onclick=()=>dialog.close()
}
export function previewField(s){
 const title=el('atlasTitle'),id=s.map;
 const card=document.querySelector('#mapChoice [data-map="'+id+'"]');
 title.dataset.id=id;title.textContent=card.querySelector('strong').textContent;
 el('atlasScale').textContent=2*s.X+' × '+2*s.Z+' m';
 el('atlasMode').textContent=s.ffa?'Free-for-all  /  6 bases':'Team battle  /  2 bases';
 const canvas=el('atlasMap'),ctx=canvas.getContext('2d');
 const scale=840/Math.max(s.Z,s.X);
 canvas.width=Math.round(s.X*scale);canvas.height=Math.round(s.Z*scale);
 ctx.drawImage(chart(s),0,0,canvas.width,canvas.height);
 ctx.scale(scale/2,scale/2);ctx.translate(s.X,s.Z);
 const px=2/scale;
 function mark(p,fill,text,r){
  ctx.save();ctx.translate(p.x,p.z);ctx.scale(px,px);
  ctx.shadowColor='#101710';ctx.shadowBlur=8;
  ctx.fillStyle=fill;ctx.strokeStyle='#111d1c';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
  ctx.fillStyle='#131d1a';ctx.font='bold '+Math.round(r*1.16)+'px Bahnschrift, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,2);ctx.restore()
 }
 for(const b of s.bases)mark(b,s.ffa?'#faf1d2':b.side?'#ff9874':'#93d5ff','HQ',22);
 for(const p of s.major)mark(p,'#ffda84',p.code,30);
 el('atlasKeys').replaceChildren(...s.major.map(p=>{
  const item=document.createElement('span');item.innerHTML='<b>'+p.code+'</b> '+p.name;return item
 }))
}
