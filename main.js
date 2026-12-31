import {windowExit,handhold} from './mantle.js';
import {vehicle,boardTeam,loadCount,seats,unload,canEmbark,embark,aboardCount} from './transport.js';
import {setupAtlas,previewField} from './atlas.js';
import {arenas,isFFA,arenaPlan} from './frontiers.js';
import {terrainAt,concealment} from './biomes.js';
import {TOWER_LIMIT,towerLoad,roomAt,ladderNear} from './interiors.js';
import {recordHit,drawHits} from './damage-hud.js';
import {squadmates,SWITCH_RANGE,roster as switchList,nearby,target as switchTarget,drawRoster,scrollRoster,nextSquadmate,steerRoster,hint as switchHint} from './transfer.js';
import {ControlGroups,issueCommand,middle,trainingSite,roleOrders,missionStatus} from './commander-orders.js';
import {contact,sector} from './commander-symbols.js';
import {engineMenu,soloEngine} from './engine-menu.js';
import {savedPreset} from './quality.js';
import {glass,markers} from './optic.js';
import {emplaced,houseAt,bay} from './ridge.js';
import {feet} from './ridge-physics.js';
import {scoreMarkup} from './scoreboard.js';
import {movementKeys,LookInput} from './controls.js';
import {Coop} from './coop.js';
import {isTheater,theaters} from './theaters.js';
import {MapOrders,sendTeam,mergeSelection} from './maporders.js';
import {difficulty,planningSpeed} from './difficulty.js';
import {markAt,issue,rally,handoff,releaseSquad,orders,ranks,squad} from './squad.js';
import {steer,active,radial,selectOrder,pointOrder,description,waypoints} from './wheel.js';
import {View} from './view.js';
import {readyAssets} from './library.js';
import {QUEUE_LIMIT,takeControl,atBase,armorOnly,majority,kits,equip,kitOffer,hasDressings,MG_COS,mgAngle,spot,create,tick,army,hq,bases,income,NEST_RADIUS,engineerNear,hasBuilder,canPlace,build,garrison,canRally,setRallyPoint,reason,train,ARTILLERY,artillery,shoot,reload,grenade,grenadePath,grenadePoint,trace,eye,cover,ground,travel,vault,dist,clamp,units,buildings,spec,BUILD,CAP,support,smoke,obscured,jump,changeStance,melee,closeTarget,reloadPhase,spreadFor} from './sim.js';
import {FieldMap,chart} from './fieldmap.js';
import {changeZoom,readyHands,releaseUnit,look,drive,fire,aimAngles,forwardStart} from './combat.js';
import {Sound,flyby} from './sound.js';
const $=s=>document.getElementById(s),el=$('world'),hud=$('overlay'),c=hud.getContext('2d'),mini=$('minimap'),mc=mini.getContext('2d'),sound=new Sound();
const fieldMap=new FieldMap($('fieldmap'));
const board=new MapOrders(fieldMap,icon,sound);
board.back=closeOrders;
import {colors,posts,homePoint} from './six.js';
const sideColor=i=>i<0?'#f3deaa':colors[i];
const postName=k=>posts[(s.post+k)%6];
const home=()=>s.ffa?homePoint(s.post,s.radius):{x:0,z:(s.homeSign||1)*(s.HQ-9)};
const PI=Math.PI;
const icons={
 sniper:'M14 0h3v3a10 10 0 0 1 9 8h6v3h-6a10 10 0 0 1-9 8v3h-3v-3a10 10 0 0 1-9-8H0v-3h5a10 10 0 0 1 9-8zm0 6a7 7 0 0 0-6 5h4v3H8a7 7 0 0 0 6 5v-4h3v4a7 7 0 0 0 6-5h-4v-3h4a7 7 0 0 0-6-5v4h-3z',
 rifle:'M2 20l8-8 3 1L27 2l2 2-9 9 1 2-4 3-3-1-8 7z',
 assault:'M1 9h9V6h13v2h8v3h-8v9h-4v-8h-5l-2 7H8l1-7-8 3z',
 hunter:'M13 1H18V10H27V21H5V10H13ZM1 12H4V24H1ZM28 12H31V24H28ZM10 22H14L12 25H8ZM18 22H22L24 25H20Z',
 rocket:'M1 18L26 3l3 5L5 23zm11-3 4-3 3 6-4 2z',
 plane:'M14 4Q16-2 18 4L19 9 31 14V17L19 15 18 20 22 22V24L16 23 10 24V22L14 20 13 15 1 17V14L13 9Z',
 engineer:'M2 20L16 6 14 4 18 0 30 9 26 14 21 10 7 24ZM2 3L5 1 12 8 9 11ZM17 17L21 13 30 21 27 24Z',
 mg:'M1 7H7V4H20V7H32V10H19V14H10V11H6L3 15H0ZM23 10H26L31 23H28L24 14 21 23H18Z',
 transport:'M1 5h18v12H1zm19 3h6l5 5v4H20zm2 2v3h6l-3-3zM4 19a3 3 0 1 0 6 0 3 3 0 0 0-6 0m17 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 tank:'M3 14h24l4 3-4 5H5l-5-5zm3-2 3-6h10l3 2h10v3H18v1z',
 barracks:'M1 19L11 5h10l10 14H15l-4-8-4 8zm17-2h10L20 7h-8z',
 supply:'M2 5h28v16H2z M6 8l10 6 10-6H6zm0 10h20l-10-4z',
 motor:'M1 21V10L16 2l15 8v11h-5v-9H6v9zm8 0v-7h14v7z',
 tower:'M3 2h26v7H3zm4 8h3l-3 13H4zm15 0h3l3 13h-3zM11 10h2v13h-2zm8 0h2v13h-2zm-6 2h6v2h-6zm0 4h6v2h-6zm0 4h6v2h-6z',
 cannon:'M2 22l3-6h22l3 6zM6 15l2-8h12l4 8zM18 8l12-7 2 4-12 7z',
 bunker:'M2 21l2-9h24l2 9zM1 5h30v5H1zm10 5v3h10v-3z',
 research:'M14 3h4v18h-4zm6 5 3-3 3 3v8l-3 3-3-3 2-2v-4zM9 5l3 3-2 2v4l2 2-3 3-3-3V8zm16-2 2-2 5 6v10l-5 6-2-2 4-6V9zM7 3 5 1 0 7v10l5 6 2-2-4-6V9z',
 barrage:'M3 8L20 5l10-4 2 4-11 5L6 12zm2 5h11l7 8h-5l-4-5H9l-2 6H2z',
 smoke:'M3 21A5 5 0 0 1 6 11a8 8 0 0 1 15-2 6 6 0 0 1 6 12z',
 skirts:'M4 2h24v10q-1 7-12 12Q5 19 4 12zm5 4v6l7 7 7-7V6z',
 ap:'M1 17L18 5l12-2-6 9L7 24zm5-1 1 2 12-9-1-1z',
 pop:'M9 11a5 5 0 1 1 .1 0zm14 0a5 5 0 1 1 .1 0zM0 22v-4q9-12 17 0v4zm18 0v-6l-2-2q10-6 16 4v4z'
};
function icon(name){return '<svg viewBox="0 0 32 25" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[name]+'"/></svg>'}
const write=(id,str)=>{if($(id).textContent!==String(str))$(id).textContent=str};
const html=(id,str)=>{if($(id)._html!==str){$(id).innerHTML=str;$(id)._html=str}};
const fmt=n=>Math.floor(n/60).toString().padStart(2,'0')+':'+Math.floor(n%60).toString().padStart(2,'0');
const f={screen:'title',mode:'title',map:{x:0,z:150,zoom:53},selected:[],sites:[],focus:0,pendingOrder:false,tab:0,clock:0,ads:0,kick:0,shake:0,run:false,held:false,aim:false,hover:null,place:null,hot:null,flash:0,hurt:0,hit:0,killed:false,drag:null,orders:[],messages:[],incomingHits:[],free:false};
readyHands(f);
let s=create(),v,level=1,keys=new Set(),pointer={x:0,y:0},cardState='',last=performance.now();
const movement=movementKeys(keys,f),motion=new LookInput();
const sensitivity=$('sensitivity'),tapAim=$('tapAim'),graphics=$('graphics'),showStats=$('showStats'),renderStats=$('renderStats');
function applyControls(){
 f.sensitivity=Number(sensitivity.value)/100;
 renderStats.hidden=!showStats.checked;
 if(v)v.setGraphics(graphics.value);
 write('lookValue',sensitivity.value+'%')
}
try{
 const prefs=JSON.parse(localStorage.getItem('foothold.controls')||'{}');
 if(Number.isFinite(prefs.look))sensitivity.value=prefs.look;
 tapAim.checked=prefs.tapAim===true;
 graphics.value=savedPreset(prefs);
 showStats.checked=prefs.showStats===true
}catch{}
applyControls();
sensitivity.oninput=tapAim.onchange=graphics.onchange=showStats.onchange=()=>{
 applyControls();
 try{localStorage.setItem('foothold.controls',JSON.stringify({look:+sensitivity.value,tapAim:tapAim.checked,graphics:graphics.value,showStats:showStats.checked}))}catch{}
};
let net;
function toast(text){if(!text)return;f.messages.push({text,t:3.6});f.messages=f.messages.slice(-3)}
function center(x,z){f.map.x=clamp(x,-s.X,s.X);f.map.z=clamp(z,-s.Z,s.Z)}
function resize(){
 v.resize();hud.width=innerWidth;hud.height=innerHeight
}
function clear(){
 f.pendingOrder=false;
 board.cancel();
 f.frag=null;f.wheel=null;$('squadWheel').hidden=true;document.body.classList.remove('ordering');
 motion.reset();f.autoRun=f.held=f.aim=f.run=false;f.trigger=0;f.drag=null;keys.clear();if(s.client)net.input(false,true)
}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
function lock(){
 if(document.pointerLockElement===el)return;
 f.free=false;
 try{
  if(!el.requestPointerLock)throw Error();
  let promise=el.requestPointerLock();promise?.catch(()=>{f.free=true})
 }catch{f.free=true}
}
document.addEventListener('pointerlockerror',()=>{f.free=true});
document.addEventListener('pointerlockchange',()=>{
 motion.reset();
 if(document.pointerLockElement===el){
  f.free=false;
  window.addEventListener('pointerrawupdate',rawLook,{passive:true})
 }else window.removeEventListener('pointerrawupdate',rawLook);
 if(!document.pointerLockElement&&!fieldMap.overview&&!f.wheel?.scrollOrders){clear();if(s.controlled&&f.screen==='battle'&&!f.free)pause()}
});
function openOrders(){
 clear();board.open(s);if(f.fieldGroup!=null)board.pick(fieldTeam());unlock();sound.click()
}
function closeOrders(){
 if(!fieldMap.overview)return;
 clear();board.close();sound.click();
 if(f.screen==='battle'&&s.controlled)lock()
}
let groups=new ControlGroups(),lastGroup=-1,lastTap=0;
const selection=()=>[...f.selected,...f.sites];
function panelState(panel,open){
 const dock=panel==='dock',button=$(dock?'foldDock':'foldOrders');
 if(dock){
  $('dock').hidden=!open;f.hot=null;
  button.innerHTML=(open?'Hide':'Show')+' dock <kbd>B</kbd>'
 }else{
  $('keyline').classList.toggle('folded',!open);
  button.innerHTML=open?'ORDERS <b>›</b>':'<b>‹</b> ORDERS'
 }
 button.setAttribute('aria-expanded',String(open));
 button.blur();
 try{localStorage.setItem('foothold.panel.'+panel,String(open))}catch{}
}
for(const [name,id] of [['orders','foldOrders'],['dock','foldDock']]){
 try{if(localStorage.getItem('foothold.panel.'+name)==='false')panelState(name,false)}catch{}
 $(id).onclick=()=>panelState(name,$(id).getAttribute('aria-expanded')!=='true')
}
function select(group){
 const owned=group.filter(u=>!u.side&&u.hp>0&&(!u.pilot||u===s.controlled));
 f.selected=owned.filter(u=>!u.building);f.sites=owned.filter(u=>u.building);
 f.pendingOrder=false;cardState=''
}
function frameSelection(list){
 if(!list.length)return;
 const p=middle(list);center(p.x,p.z);
 const span=Math.max(...list.map(u=>Math.max(Math.abs(p.x-u.x)*innerHeight/innerWidth,Math.abs(p.z-u.z))));
 f.map.zoom=clamp(Math.max(50,span*3.2),10,s.ffa?1120:s.large?650:340)
}
function groupSlot(i,assign,shift,erase=false){
 if(s.controlled||f.screen!=='battle')return;
 const members=groups.resolve(s)[i],slot=groups.slots[i],now=performance.now();
 const label=(i<8?'Squad ':'Group ')+(i+1);
 if(erase||assign){
  if(!erase&&!selection().length)return toast('Select troops or buildings first');
  groups.assign(i,erase?[]:selection(),shift&&!erase);
  toast(label+(erase?' cleared':' saved · '+slot.size));lastGroup=-1
 }else{
  if(!members.length)return toast(slot.size?'Group occupied by teammates':'Right-click a slot to assign your selection');
  groups.preferred=i;f.place=null;
  select(mergeSelection(selection(),members,shift,false));
  if(i===lastGroup&&now-lastTap<420)frameSelection(members);
  lastGroup=i;lastTap=now;
  if(!f.selected.length)tab(0)
 }
 sound.click()
}
const slots=Array.from({length:9},(_,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<b>'+(i+1)+'</b><small></small>';
 b.onclick=e=>{groupSlot(i,e.ctrlKey||e.altKey,e.shiftKey);b.blur()};
 b.oncontextmenu=e=>{e.preventDefault();groupSlot(i,true,false,e.shiftKey)};
 $('groups').append(b);return b
});
function drawGroups(){
 const active=selection();
 groups.resolve(s).forEach((members,i)=>{
  const b=slots[i],total=groups.slots[i].size,sites=members.filter(u=>u.building).length;
  const label=total?members.length?(sites===0?members.length+'U':sites===members.length?sites+'B':(members.length-sites)+'+'+sites):'—':'·';
  const picked=!!members.length&&members.length===active.length&&members.every(u=>active.includes(u));
  const key=label+'/'+total+'/'+picked;
  if(b._state===key)return;
  b._state=key;b.lastElementChild.textContent=label;
  b.classList.toggle('saved',!!total);b.setAttribute('aria-pressed',String(picked));
  b.title=(i<8?'Squad ':'Group ')+(i+1)+' · '+(total?(members.length-sites)+' units / '+sites+' buildings':'Empty')+' · Right-click to assign · Shift + right-click clears · Double-tap to center'
 });
 for(const b of document.querySelectorAll('[data-direct]')){
  b.disabled=!f.selected.length;
  if(b.dataset.direct==='focus')b.setAttribute('aria-pressed',String(f.pendingOrder?.action===b.dataset.direct))
 }
}
const shortcuts={KeyY:'defend',KeyC:'capture',KeyQ:'hunt',KeyT:'armor',KeyN:'infantry',KeyZ:'focus',KeyX:'halt',KeyR:'retreat'};
function direct(action,append=false,target=null){
 if(s.controlled||f.screen!=='battle')return;
 if(!f.selected.length)return toast('Select troops first');
 f.place=null;
 if(action==='focus'&&!target){
  f.pendingOrder=f.pendingOrder?.action===action?false:{action,append};return
 }
 f.pendingOrder=false;
 const result=issueCommand(s,f.selected,action,append,target);
 if(result.marks){f.orders=result.marks;sound.click()}
 toast(result.message)
}
for(const b of document.querySelectorAll('[data-direct]'))b.onclick=e=>{direct(b.dataset.direct,e.shiftKey);b.blur()};
function nearbyTruck(u){
 return army(s,u.side).filter(t=>!t.pilot&&canEmbark(s,u,t)).sort((a,b)=>dist(a,u)-dist(b,u))[0]
}
function transportOrder(t,board,group){
 if(s.client)net.send(board?'board':'unload',{truck:t.id,ids:group?.map(a=>a.id)});
 else toast(board?boardTeam(s,0,t,group):unload(s,t))
}
function enter(u,request=true,sync=false){
 if((f.screen!=='battle'&&!sync)||!u||u.building||u.side||u.hp<=0)return;
 if(s.client&&!sync){
  if(u.pilot&&u!==s.controlled){toast('Teammate in control');return}
  if(u===s.controlled)return;
  net.take(u)
 }
 clear();
 let prev=s.controlled;
 if(prev){
  if(!s.client)handoff(s,prev,u);
  releaseUnit(prev);
  el.animate([{opacity:.22},{opacity:1}],{duration:dist(prev,u)>45?270:145})
 }else f.visited=[];
 takeControl(u);
 readyHands(f);
 if(u.kind==='sniper')toast('M43   /   Right-click to scope · Scroll for 4× / 8× / 12×   ·   Hold Shift to steady   ·   V to spot');
 if(!prev||!s.squadIds?.has(u.id))f.squadIndex=groups.squadIndex(u);
 s.squadIds=groups.slots[f.squadIndex];
 f.lastPlayed=u;s.controlled=u;$('down').hidden=true;select([u]);f.place=null;f.hot=null;f.flash=f.kick=f.hit=f.ads=0;
 u.pitch=clamp(u.pitch,-.18,.18);f.mode='fp';$('tactical').hidden=true;$('first').hidden=false;
 document.body.classList.add('infp');if(request)lock();sound.click()
}
function leave(sync=false){
 if(s.client&&!sync&&s.controlled)net.take(null);
 if(fieldMap.overview){if(board.chosen.length)select(board.chosen);board.close()}
 clear();s.squadIds=undefined;f.squadIndex=-1;f.fieldGroup=null;f.detailTeam=[];f.lastFollow=null;let u=s.controlled;
 if(u){
  if(u.hp<=0){f.map.zoom=53;select([])}
  center(u.x,u.z);releaseSquad(s,u);releaseUnit(u);
  s.controlled=null
 }
 readyHands(f);f.mode='map';f.place=null;f.hot=null;f.ads=f.hurt=f.kick=f.shake=0;
 $('tactical').hidden=false;$('first').hidden=true;document.body.classList.remove('infp');unlock();sound.click()
}
function toggle(){
 if(!s.controlled&&!f.selected.length&&f.sites.length){frameSelection(f.sites);return}
 if(s.controlled){leave();return}
 enter(f.selected[0]||army(s,0).find(a=>!a.pilot))
}
let openedAt=null,nextBoardUpdate=0;
const scorePanel=$('liveScores');
function closeScores(){
 scorePanel.hidden=true;openedAt=null
}
function paintScores(final=false){
 const report=s.client?s.report:s.scores.report(s);
 html(final?'finalScores':'scoreRows',scoreMarkup(report,s.client?net.id:1,s.client?net.side:0,final));
 if(!final){write('scoreTime',fmt(s.t));nextBoardUpdate=f.clock+.25}
}
let selectedMap='saire';
const lastField={team:'saire',free:'crown'};
const originalText=$('mapBrief').textContent;
function chooseMap(id){
 selectedMap=isTheater(id)||isFFA(id)||id==='ridge'?id:'saire';
 const region=theaters[selectedMap];
 const ffa=isFFA(selectedMap),ridge=selectedMap==='ridge',caption=region?region.name.toUpperCase():ffa?arenas[selectedMap].name.toUpperCase():ridge?'OPERATION IRON RIDGE':'VAL DE SAIRE';
 $('brief').classList.toggle('iron',ridge);
 const mode=ffa?'free':'team';lastField[mode]=selectedMap;
 for(const btn of document.querySelectorAll('[data-mode]'))btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
 for(const btn of document.querySelectorAll('[data-map]')){
  btn.hidden=isFFA(btn.dataset.map)!==ffa;
  btn.setAttribute('aria-pressed',String(btn.dataset.map===selectedMap))
 }
 write('mapBrief',ffa?arenas[selectedMap].brief+' Solo against five AI or online with 2–6 commanders.':region?region.brief:ridge?'Storm the houses of Bellcourt, fight through the trenches on Hill 317 and push armor through the cider orchard. Capture two sectors to drain enemy points.':originalText);
 for(let [i,name] of (region?region.names:ffa?arenaPlan(selectedMap).flags.slice(0,3).map(p=>p.name):ridge?['Bellcourt','Hill 317','Cider orchard']:['Saint-Roch','Freight yard','Sawmill']).entries()){
  document.querySelector('#fieldPanel [data-action="'+(i+1)+'"] span').textContent=name
 }
 write('mapCaption',ridge?'IRON RIDGE':caption);write('reportMap',caption);
 document.title='Foothold Ultra V6 • '+(region?region.name:ffa?arenas[selectedMap].name:ridge?'Operation Iron Ridge':'Val de Saire');
 $('down').hidden=true;
 $('village').hidden=$('villageHelp').hidden=!ridge;
 $('frontline').innerHTML=(ffa?'FIRST PERSON':ridge?'TRENCHES':'FRONTLINE')+' <span>›</span>';
 $('frontline').title=ffa?'Deploy with your squad at HQ':region?'Lead your squad at '+region.names[1]:ridge?'Enter the trenches on Hill 317':'Lead your squad at the freight yard';
 write('centerHelp',ffa?'Lead your squad':region?'Fight at '+region.names[1]:ridge?'Push up Hill 317':'Lead a squad at B')
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 const id=lastField[b.dataset.mode];
 if(selectedMap!==id){chooseMap(id);reset(false)}
 b.blur()
};
for(const b of document.querySelectorAll('[data-map]'))b.onclick=()=>{
 if(selectedMap===b.dataset.map)return;
 chooseMap(b.dataset.map);reset(false);b.blur()
};
function reset(play=true,front=false,town=false,occupied=null,tanks=$('soloTanks').checked,online=false){
 closeScores();
 soloEngine(play&&!online);
 board.close();fieldMap.reset();f.rallyBarracks=null;f.front=front;f.town=town;
 c.clearRect(0,0,hud.width,hud.height);
 clear();groups=new ControlGroups();lastGroup=-1;s=create(level,79,0,false,selectedMap,occupied,tanks);v.loadMap(s);if(!play)previewField(s);v.reset();f.screen=play?'battle':'title';leave();
 write('unitSide','ABLE COMPANY');
 $('menu').hidden=play;$('game').hidden=!play;$('modal').hidden=true;
 f.messages=[];f.orders=[];f.map={x:0,z:s.HQ-11,zoom:53};$('down').hidden=true;setMarch(false);f.snap=null;f.drag=null;f.incomingHits=[];f.free=false;
 select([s.men[0]]);tab(0);
 if(play&&s.ffa&&!online){
  const p=home();center(p.x,p.z);f.map.zoom=62;
  sound.start();if(front)enter(s.men[0]);
  toast('South HQ   /   Five rivals. Hold two flags to drain their points.')
 }else if(play&&front){sound.start();enter(forwardStart(s,town));toast(s.ridge?(town?'A   /   Clear the ground floor. Stairs on your right.':'B   /   Left bend to the flag. F calls your squad. Space vaults the lip.'):level<0?'N   /   Send West to A and East to C. Take B with your squad.':'F   /   Follow or hold for orders       N   /   Field orders')}
 else if(play){toast('4  West     /     5  Center     /     6  East      ·      Right-click the minimap to advance');sound.start()}
 last=performance.now()
}
const guideTabs=Array.from($('guideTabs').children);
function showGuide(id){
 for(const tab of guideTabs){
  const panel=$(tab.getAttribute('aria-controls')),active=panel.id===id;
  tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  panel.hidden=!active;
  if(active)panel.scrollTop=0
 }
}
for(const [i,tab] of guideTabs.entries()){
 tab.onclick=()=>showGuide(tab.getAttribute('aria-controls'));
 tab.onkeydown=e=>{
  const n=guideTabs.length,j={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
  if(j==null)return;
  e.preventDefault();guideTabs[j].click();guideTabs[j].focus()
 }
}
function pause(manual=false){
 closeScores();
 if(f.screen==='paused'&&!s.over)return;
 if(s.client&&s.over&&f.screen==='paused')f.screen='battle';
 clear();sound.pause();f.previous=f.screen;f.screen='paused';unlock();$('modal').hidden=false;
 write('heading',manual?'Field manual'.toUpperCase():s.over?s.over.winner<0?'MATCH ENDED':s.over.winner===0?'VICTORY':'DEFEAT':'BATTLE PAUSED');
 $('restart').hidden=$('exit').hidden=manual;$('resume').hidden=!!s.over;write('resume',manual?'BACK':'RESUME');
 $('onlineMenu').hidden=!s.client;
 write('restart',s.client?(s.over?'REGROUP':'END MATCH'):'RESTART');write('exit',s.client?'LEAVE ROOM':'MAIN MENU');
 if(s.client){
  $('restart').hidden=!net.host;
  if(!s.over)write('heading',s.versus?'VERSUS  /  BATTLE LIVE':'CO-OP  /  BATTLE LIVE')
 }
 $('guide').hidden=!!s.over;
 $('pauseTime').hidden=manual||!!s.over||!!s.client;
 write('pauseTime',fmt(s.t));
 if(!s.over){
  showGuide(!manual&&s.controlled?'onFoot':'help');
  $('resume').focus({preventScroll:true})
 }
 $('finalScores').hidden=!s.over;
 $('modal').classList.toggle('result',!!s.over);
 write('summary',s.over?(s.ffa&&s.over.winner>=0?(s.client?net.owner(postName(s.over.winner)):postName(s.over.winner))+' wins   ·   ':'')+s.over.why+'   ·   '+fmt(s.t)+' in combat   ·   '+ranks[s.lead.rank].name+'   ·   '+s.lead.xp+' leadership XP':'');
 if(s.over){paintScores(true);$('finalScores').scrollTop=0}
}
function resume(){
 if(s.over)return;
 if(f.previous==='battle')sound.resume();f.screen=f.previous;$('modal').hidden=true;last=performance.now();if(s.controlled&&!fieldMap.overview)lock()
}
function tab(index){
 f.pendingOrder=false;f.tab=index;f.place=null;f.hot=null;
 for(let btn of document.querySelectorAll('[data-tab]'))btn.classList.toggle('on',+btn.dataset.tab===index);
 let list=[units,buildings,support,Object.keys(kits)][index];
 if(!s.tanks)list=list.filter(k=>!armorOnly(k)&&k!=='piercer'&&k!=='atKit');
 const catalog=index===3?kits:spec;
 html('actions',list.map(k=>'<button data-buy="'+k+'">'+icon(catalog[k].icon||k)+'<span>'+catalog[k].name+'</span><small><i class="supply"></i>'+catalog[k].price+(catalog[k].fuel?' &nbsp; <i class="fuel"></i>'+catalog[k].fuel:'')+'</small></button>').join(''))
}
function turnNest(reverse){
 if(f.screen!=='battle'||s.controlled||f.place!=='bunker')return;
 f.facing=(f.facing+(reverse?3:1))%4;sound.click()
}
$('turnNest').onclick=e=>{turnNest(e.shiftKey);e.currentTarget.blur()};
function trainingAt(kind){
 return trainingSite(f.sites,kind,f.rallyBarracks==null?null:s.bases.find(b=>b.id===f.rallyBarracks&&!b.side))
}
function kitLabel(u){
 if(!u.kit)return '';
 return ' · '+kits[u.kit].name+(u.kit!=='medic'&&hasDressings(s,u)?' + Dressings':'')
}
function buy(kind){
 f.pendingOrder=false;
 if(kits[kind]){
  const offer=kitOffer(s,0,kind);
  if(offer.error)return toast(offer.error);
  if(s.client)net.send('equip',{kind});
  else toast(equip(s,0,kind));
  sound.click();return
 }
 const site=trainingAt(kind)?.id;
 let r=reason(s,0,kind,site);if(r){toast(r);return}
 sound.click();
 if(kind==='bunker')f.facing=s.sides[0].facing??(s.homeSign===-1?2:0);
 if(spec[kind].building||kind==='barrage'){f.place=f.place===kind?null:kind;return}
 if(s.client){net.send('train',{kind,site});return}
 if(train(s,0,kind,undefined,site))toast(spec[kind].name+' queued')
}
function setMarch(fast){
 f.pendingOrder=false;board.fast=fast;
 for(const b of document.querySelectorAll('[data-march]'))b.setAttribute('aria-pressed',String((b.dataset.march==='move')===fast))
}
for(const b of document.querySelectorAll('[data-march]'))b.onclick=()=>{
 setMarch(b.dataset.march==='move');b.blur();sound.click()
};
function rallySites(){
 return !s.controlled&&!f.selected.length?f.sites.filter(canRally):[]
}
function placeRally(p,site){
 const sites=rallySites();
 if(!sites.length)return false;
 if(sites.includes(site))p=site;
 const x=clamp(p.x,-s.X,s.X),z=clamp(p.z,-s.Z,s.Z),ids=sites.map(b=>b.id);
 const barracks=sites.filter(b=>b.kind==='barracks');
 if(barracks.length===1)f.rallyBarracks=barracks[0].id;
 if(s.client)net.send('setRallyPoint',{ids,x,z});
 else toast(setRallyPoint(s,0,ids,x,z));
 sound.click();return true
}
function move(x,z,target=null,group=f.selected,append=false,fast=board.fast){
 if(!group.length){toast('Select a unit first');return}
 x=clamp(x,-s.X,s.X);z=clamp(z,-s.Z,s.Z);
 const count=sendTeam(s,group,{x,z},{fast,append,target});
 if(count<0)return toast('Route full · 12 orders');
 if(!count)return toast('Select unoccupied troops first');
 f.orders=[{x,z,t:1.35,attack:!fast}];sound.click()
}
function pickUnit(x,y,side){
 let best=1,o=null;
 for(let u of [...s.men,...s.bases]){
  if(!!u.side!==!!side||u.hp<=0||!side&&u.pilot)continue;
  let h=u.building?u.h*.53:u.kind==='tank'?1.94:1.12,p=v.project(u.x,h+feet(s,u),u.z);
  if(!p.ok)continue;
  let b=u.building?u.w*.56:u.kind==='tank'?1.93:.85,r=Math.max(19,b*innerHeight/f.map.zoom);
  const badge=v.project(u.x,feet(s,u)+(u.building?u.h+.65:u.kind==='tank'?3.49:2.07),u.z);
  const offset=f.map.zoom>159&&!u.building?4:16;
  let d=Math.min(Math.hypot(p.x-x,p.y-y)/r,Math.hypot(badge.x-x,badge.y-y-offset)/16);
  if(d<best){best=d;o=u}
 }
 return o
}
function minimap(ev){
 const {X,Z}=s;
 let r=mini.getBoundingClientRect();return {x:((ev.clientX-r.left)/r.width-.5)*2*X,z:((ev.clientY-r.top)/r.height-.5)*2*Z}
}
mini.onpointerdown=e=>{
 const p=minimap(e);
 if(e.ctrlKey&&f.selected.length&&!f.place&&[0,2].includes(e.button))return direct('defend',e.shiftKey,p);
 if(e.button===0)center(p.x,p.z);if(e.button===2&&!placeRally(p))move(p.x,p.z,null,f.selected,e.shiftKey)
};
mini.onpointermove=e=>{if(e.buttons===1&&!e.ctrlKey){let p=minimap(e);center(p.x,p.z)}};
function sniperScope(){
 return s.controlled?.kind==='sniper'&&!emplaced(s,s.controlled)
}
const dragThreshold=5;
function onDown(e){
 if(f.screen!=='battle')return;
 if(!scorePanel.hidden){closeScores();return}
 let x=e.clientX,y=e.clientY;
 if(s.controlled){
  if(fieldMap.overview){e.preventDefault();if(e.button===0)closeOrders();return}
  if(f.frag){
   if(e.button===2){f.frag=null;sound.click()}
   if(e.button===1)knife(s.controlled);
   e.preventDefault();return
  }
  if(f.wheel){e.preventDefault();if(e.button===2||e.button===0&&active(f.wheel))finishOrder(e.button===2);return}
  if(!document.pointerLockElement){
   const retry=f.free;lock();
   if(!retry&&!(e.button===2&&sniperScope()))return
  }
  if(e.button===0){
   f.held=true;f.trigger=.17;f.run=false;
   if(s.client){net.press();f.trigger=0}
   else if(fire(s,f,s.controlled))f.trigger=0
  }
  if(e.button===1){e.preventDefault();knife(s.controlled)}
  if(e.button===2){f.aim=(sniperScope()||tapAim.checked)?!f.aim:true;if(s.client)net.input()}
  return
 }
 if(f.pendingOrder){
  if(e.button===2){f.pendingOrder=false;return}
  if(e.button===0){
   const enemy=pickUnit(x,y,1);
   if(enemy)direct('focus',f.pendingOrder.append||e.shiftKey,enemy);
   else toast('Click an enemy unit or building');
   return
  }
 }
 let p=v.pick(x,y);
 if(!p)return;
 if(e.button===2){
  if(f.place){f.place=null;return}
  if(e.ctrlKey&&f.selected.length)return direct('defend',e.shiftKey,v.pickDefense(x,y,s.defenseRooms)||p);
  if(!f.selected.length&&placeRally(p,pickUnit(x,y,0)))return;
  let target=board.fast?null:pickUnit(x,y,1);
  if(!target&&f.selected.length&&!e.shiftKey){
   const site=pickUnit(x,y,0);
   if(site?.kind==='transport'&&f.selected.some(a=>!vehicle(a))){
    transportOrder(site,true,f.selected);select([site]);return
   }
   const tower=s.rooms.find(r=>{
    if(!r.tower||r.owner?.side)return false;
    const deck=v.project(r.x,r.base+r.top,r.z);
    return r.owner&&r.owner===site||roomAt(s,p)===r||deck.ok&&Math.hypot(deck.x-x,deck.y-y)<14
   });
   if(tower){
    if(s.client)net.send('garrison',{x:tower.x,z:tower.z,ids:f.selected.map(u=>u.id)});
    else toast(garrison(s,0,f.selected,tower));
    return
   }
  }
  move(target?.x??p.x,target?.z??p.z,target,f.selected,e.shiftKey);return
 }
 if(f.place&&e.button===0){
  if(f.place==='barrage'){if(artillery(s,0,p.x,p.z))f.place=null;else toast(reason(s,0,'barrage'))}
  else{
   const facing=f.place==='bunker'?f.facing:undefined;
   let r=canPlace(s,0,f.place,p.x,p.z,facing);
   if(r)toast(r);
   else if(s.client){net.send('build',{kind:f.place,x:p.x,z:p.z,facing});if(!e.shiftKey)f.place=null;sound.click()}
   else if(build(s,0,f.place,p.x,p.z,undefined,facing)){toast(spec[f.place].name+' under construction');if(!e.shiftKey)f.place=null;sound.click()}
  }
  return
 }
 if(e.button===0||e.button===1)f.drag={x,y,ctrl:e.ctrlKey,button:e.button,cx:f.map.x,cz:f.map.z,boxed:false,unit:e.button===0?pickUnit(x,y,0)?.id:null}
}
function onUp(e){
 if(e.button===0)f.held=false;if(e.button===2&&!sniperScope()&&!tapAim.checked)f.aim=false;
 if(s.client&&s.controlled)net.input();
 if(!f.drag||s.controlled||e.button!==f.drag.button)return;
 let a=f.drag,x=e.clientX,y=e.clientY;f.drag=null;
 if(a.button!==0)return;
 let group=[];
 // Crossing the drag threshold once commits to a box, even on a return trip.
 const single=!a.boxed&&Math.hypot(x-a.x,y-a.y)<dragThreshold;
 if(single){
  const u=a.unit==null?pickUnit(x,y,0):[...s.men,...s.bases].find(o=>o.id===a.unit&&o.hp>0&&!o.pilot&&!o.side);
  const ctrl=a.ctrl||e.ctrlKey;
  if(ctrl&&(!u||u.building)&&f.selected.length){
   const point=v.pickDefense(a.x,a.y,s.defenseRooms);
   if(point)direct('defend',e.shiftKey,point);
   return
  }
  if(u&&!u.building&&!ctrl&&!e.shiftKey){enter(u);return}
  if(u)group=ctrl?[...army(s,0),...bases(s,0)].filter(a=>a.kind===u.kind):[u]
 }else{
  const inBox=(p,offset=0)=>p.ok&&(p.x-a.x)*(p.x-x)<=0&&(p.y-offset-a.y)*(p.y-offset-y)<=0;
  group=[...army(s,0),...bases(s,0)].filter(u=>{
   const ground=feet(s,u);
   if(inBox(v.project(u.x,ground+1,u.z)))return true;
   return !u.building&&inBox(v.project(u.x,ground+(u.kind==='tank'?3.49:2.07),u.z),f.map.zoom>159?4:16)
  })
 }
 select(mergeSelection(selection(),group,e.shiftKey,single&&!a.ctrl&&!e.ctrlKey));if(group.length)sound.click()
}
el.addEventListener('mousedown',onDown);
window.addEventListener('mouseup',onUp);
el.ondblclick=e=>{if(f.screen==='battle'&&!s.controlled&&!f.place){const u=pickUnit(e.clientX,e.clientY,0);if(u?.building){select([u]);frameSelection([u]);tab(0)}}};
function rawLook(e){
 if(f.screen==='battle'&&s.controlled&&document.pointerLockElement===el&&!fieldMap.overview&&!f.wheel&&motion.rawMove(e)){
  look(f,s.controlled,e.movementX,e.movementY)
 }
}
window.addEventListener('mousemove',e=>{
 if(!motion.mouseMove()||f.screen!=='battle')return;
 pointer.x=e.clientX;pointer.y=e.clientY;
 if(f.drag?.button===0&&Math.hypot(pointer.x-f.drag.x,pointer.y-f.drag.y)>=dragThreshold)f.drag.boxed=true;
 let u=s.controlled;
 if(fieldMap.overview)return;
 if(u&&f.wheel?.scrollOrders){
  const w=f.wheel,prev=w.picked;
  pointOrder(w,e.clientX,e.clientY);
  if(w.picked!==prev)sound.click();
  return
 }
 if(u&&(document.pointerLockElement===el||f.free)){
  if(f.wheel){
   let w=f.wheel,prev=w.picked;
   if(w.list){steerRoster(w,e.movementX,e.movementY);return}
   steer(w,e.movementX,e.movementY);
   if(active(w)&&w.picked&&w.picked!==prev)sound.click();
   return
  }
  look(f,u,e.movementX,e.movementY)
 }else if(f.drag?.button===1){
  let r=f.map.zoom*1.12/innerHeight;
  center(f.drag.cx+(f.drag.x-e.clientX)*r,f.drag.cz+(f.drag.y-e.clientY)*r*1.23)
 }
});
window.addEventListener('contextmenu',e=>e.preventDefault());
el.addEventListener('wheel',e=>{
 e.preventDefault();if(f.screen!=='battle')return;
 if(s.controlled){
  if(sniperScope()&&f.aim&&!f.wheel&&!f.frag&&!fieldMap.overview&&!e.altKey&&e.deltaY){
   e.stopPropagation();
   if(changeZoom(f,-e.deltaY))sound.click();
   return
  }
  if((!f.wheel||f.wheel.scrollOrders)&&!fieldMap.overview&&!f.frag&&e.deltaY&&!e.altKey){
   const u=s.controlled;
   if(e.deltaY<0&&!f.wheel){
    const next=nextSquadmate(switchList(s,u),u);
    if(!next)return squadWiped();
    takeUnit(u,next);return
   }
   if(!f.wheel){
    const team=scrollTeam(u);
    if(!team.length)return toast('No available squadmates');
    f.held=f.run=f.autoRun=false;f.trigger=0;
    if(s.client)net.input();
    f.wheel={scrollOrders:true,roles:true,time:performance.now()-200,index:-1,
     team,label:f.squadIndex>=0?'SQUAD '+(f.squadIndex+1):'NEARBY',mark:markAt(s,...aimAngles(f,u))}
    unlock()
   }
   selectOrder(f.wheel,f.wheel.index+Math.sign(e.deltaY));
   sound.click();return
  }
  if(f.wheel?.scrollOrders)return;
  if(f.wheel&&e.deltaY){
   const w=f.wheel;
   if(w.list){
    scrollRoster(w,e.deltaY,performance.now());sound.click();return
   }
   if(!w.scrolled||performance.now()-w.scrolled>260){
    w.roles=!w.roles;w.scrolled=performance.now();w.picked=null;w.x=w.y=0;w.time-=200;sound.click()
   }
  }else if(!fieldMap.overview&&e.deltaY)fieldMap.zoom(e.deltaY);
  return
 }
 let a=v.pick(e.clientX,e.clientY),h=f.map.zoom,l=clamp(h*Math.exp(clamp(e.deltaY,-180,180)*.00133),10,s.ffa?1120:s.large?650:340);
 if(a)center(a.x+(f.map.x-a.x)*l/h,a.z+(f.map.z-a.z)*l/h);
 f.map.zoom=l
},{passive:false});
function knife(u){
 f.frag=null;
 if(s.client){f.held=false;net.input();net.send('knife',{unit:u.id});return}
 if(f.throwTime<=.1&&melee(s,u)){f.trigger=0;f.held=false;f.run=false}
}
const stationary=new Set();
function player(u,dt){drive(s,f,u,fieldMap.overview||active(f.wheel)?stationary:movement,dt)}
function sendOrder(id,mark){
 if(s.client){
  net.send('squad',{order:id,ids:s.squadIds?[...s.squadIds]:undefined,unit:s.controlled.id,angle:mark.yaw,pitch:mark.pitch??aimAngles(f,s.controlled)[1]});
  sound.click();return
 }
 let res=issue(s,id,mark);
 toast(res.text);
 if(res.ok){
  sound.play('release',.38,1.22,0,0,4600);sound.tone(970,1340,.046,.067,.055);
  sound.play('lock',.2,1.4,0,.14,2800)
 }else sound.tone(180,120,.09,.116)
}
function fieldTeam(){
 return f.fieldGroup==null?squad(s):groups.resolve(s)[f.fieldGroup].filter(a=>!a.building)
}
function escortMark(mark){
 const u=s.controlled;
 let best=.055,ally=u;
 for(const a of army(s,0)){
  if(a===u)continue;
  const d=dist(u,a);
  if(d>60||d>dist(u,mark)+1)continue;
  const yaw=Math.atan2(a.x-u.x,u.z-a.z)-mark.yaw;
  const pitch=Math.atan2(feet(s,a)+eye(a)*.8-feet(s,u)-eye(u),d);
  const error=Math.hypot(Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch-mark.pitch);
  if(error<best){best=error;ally=a}
 }
 return ally
}
function fieldCommand(id,w){
 if(w.scrollOrders)w.team=scrollTeam(s.controlled);
 const target=id==='escort'?(w.regroup?s.controlled:escortMark(w.mark)):id==='focus'?w.mark.target:w.mark;
 const result=issueCommand(s,w.team,id,false,target);
 toast(w.label+' · '+result.message);
 if(result.marks){f.detailTeam=w.team;sound.click()}
}
function scrollTeam(u){
 const list=squadmates(s,u);
 return s.squadIds?list:list.filter(a=>dist(u,a)<=SWITCH_RANGE||a.task?.leader===u)
}
function squadWiped(sync=false){
 leave(sync);
 f.map.zoom=53;
 toast('Squad wiped')
}
function openRoster(){
 const list=switchList(s,s.controlled);
 if(!list.length){squadWiped();return false}
 f.wheel={list,squad:f.squadIndex,time:performance.now(),index:-1,x:0,y:0};
 f.held=f.run=f.autoRun=false;f.trigger=0;
 return true
}
function finishSwitch(){
 const w=f.wheel,u=s.controlled;
 f.wheel=null;
 if(!u||f.screen!=='battle')return;
 const list=switchList(s,u);
 if(!list.length)return squadWiped();
 let next;
 if(active(w)){
  next=w.list[w.index];
  if(!next)return;
  if(!list.includes(next))return toast('Unit no longer available')
 }else{
  const seen=[...(f.visited||[]),u.id];
  next=switchTarget(s,u,v)?.a||nearby(list,u,seen);
  f.visited=seen.includes(next.id)?[u.id]:seen
 }
 takeUnit(u,next)
}
function takeUnit(u,next){
 enter(next,false);
 toast(spec[next.kind].name+' #'+next.id+' · '+Math.round(dist(u,next))+' m')
}
function finishOrder(cancel=false){
 if(f.wheel?.list){if(cancel)f.wheel=null;return}
 let w=f.wheel;f.wheel=null;
 if(w?.scrollOrders&&s.controlled&&f.screen==='battle')lock();
 if(!w||cancel||!s.controlled||f.screen!=='battle')return;
 if(!w.picked&&performance.now()-w.started<180){
  const now=performance.now();
  if(f.lastFollow&&now-f.lastFollow<400){
   const team=f.fieldGroup!=null?w.team:[...new Set([...(f.detailTeam||[]),...w.team])];
   f.lastFollow=null;fieldCommand('escort',{...w,team,regroup:true});return
  }
  f.lastFollow=now
 }
 if(w.roles){if(w.picked)fieldCommand(w.picked.id,w);return}
 let id=!active(w)?'follow':w.picked?.id;
 if(id)sendOrder(id,w.mark)
}
function throwFrag(){
 let u=s.controlled;
 if(!f.frag||u!==f.frag||fieldMap.overview||f.screen!=='battle')return;
 f.frag=null;f.tossedFrag=true;
 if(s.client){let [angle,pitch]=aimAngles(f,u);net.send('frag',{unit:u.id,angle,pitch});f.throwTime=.5;return}
 if(grenade(s,u,...aimAngles(f,u))){f.throwTime=.5;s.events.push({type:'gear',from:u})}
 else toast('Throw blocked')
}
const movementKey=code=>/^(Key[WASD]|ShiftLeft|ShiftRight)$/.test(code);
function keydown(e){
 if(f.screen==='paused'&&e.key==='Tab'){
  const items=[...$('modal').querySelectorAll('button,summary,input,select,[tabindex]')].filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
  const i=items.indexOf(document.activeElement);
  if(items.length&&(i<0||i===(e.shiftKey?0:items.length-1))){
   e.preventDefault();items.at(e.shiftKey?-1:0).focus()
  }
  return
 }
 if($('fieldPicker').open)return;
 if($('comparison').open)return;
 if(e.metaKey||!$('lobby').hidden)return;
 if(f.screen==='battle'&&f.wheel?.scrollOrders&&/^(Digit|Numpad)[1-8]$/.test(e.code)){
  e.preventDefault();
  if(!e.repeat){
   selectOrder(f.wheel,Number(e.code.at(-1))-1);
   finishOrder()
  }
  return
 }
 if(f.screen==='battle'&&s.controlled&&e.altKey&&!f.wheel?.scrollOrders&&/^Digit[0-9]$/.test(e.code)){
  e.preventDefault();if(e.repeat)return;
  const i=Number(e.code.at(-1))-1;
  f.wheel=null;
  f.fieldGroup=i<0||f.fieldGroup===i?null:i;
  const team=fieldTeam();
  if(f.fieldGroup!=null&&!team.length){f.fieldGroup=null;return toast('No available troops in group '+(i+1))}
  if(fieldMap.overview)board.pick(team);
  toast(f.fieldGroup==null?'Local squad selected':'Group '+(i+1)+' · '+team.length+' troops · Hold F for orders');
  return
 }
 if(f.screen==='battle'&&!s.controlled&&/^Digit[1-9]$/.test(e.code)){
  const i=Number(e.code.at(-1))-1;
  if(e.ctrlKey||e.altKey||groups.slots[i].size){
   e.preventDefault();
   if(!e.repeat)groupSlot(i,e.ctrlKey||e.altKey,e.shiftKey);
   return
  }
 }
 if(e.ctrlKey||e.altKey)return;
 if(e.code==='KeyL'&&f.screen==='battle'){
  e.preventDefault();
  if(e.repeat)return;
  if(!scorePanel.hidden){closeScores();return}
  openedAt=performance.now();scorePanel.hidden=false;paintScores();return
 }
 if(e.code==='Escape'&&!e.repeat){
  if(!scorePanel.hidden){closeScores();return}
  if(fieldMap.overview&&f.screen==='battle'){closeOrders();return}
  if(f.frag){f.frag=null;return}
  if(f.wheel){finishOrder(true);return}
  if(f.pendingOrder){f.pendingOrder=false;return}
  if(f.place){f.place=null;return}
  if(f.screen==='battle')pause();else if(f.screen==='paused')resume();return
 }
 if(f.screen!=='battle')return;
 if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;keys.add(e.code);
 let u=s.controlled;
 if(!fieldMap.overview&&!f.wheel&&['KeyJ','KeyU'].includes(e.code)){
  if(u&&!vehicle(u)&&e.code==='KeyJ'){
   const truck=nearbyTruck(u);
   if(!truck)return toast('Move within 4.8 m of an available truck');
   if(s.client)net.take(truck,true);
   else{enter(truck);embark(s,u,truck);s.men=s.men.filter(a=>a!==u)}
   return
  }
  const trucks=(u?[u]:f.selected).filter(t=>t.kind==='transport');
  if(!trucks.length)return toast('Select a transport truck');
  for(const t of trucks)transportOrder(t,e.code==='KeyJ',army(s,0).filter(a=>dist(t,a)<=9&&!vehicle(a)&&!a.pilot));
  return
 }
 if(!u&&['KeyO','KeyB'].includes(e.code)){
  $(e.code==='KeyO'?'foldOrders':'foldDock').click();return
 }
 if((!u||fieldMap.overview)&&['KeyG','KeyF'].includes(e.code)){setMarch(e.code==='KeyG');return}
 if(e.code==='Tab'){toggle();return}
 if(!u&&shortcuts[e.code]&&!(e.code==='KeyR'&&f.place==='bunker')){direct(shortcuts[e.code],e.shiftKey);return}
 if(s.client&&e.code==='KeyI'){$('playerStats').hidden=!$('playerStats').hidden;return}
 if(fieldMap.overview){
  if(e.code==='KeyN')closeOrders();
  else if(e.code==='KeyP')pause();
  else if(e.code==='KeyM')$('audio').click();
  else board.key(e);
  return
 }
 if(f.wheel?.list||f.wheel?.scrollOrders)return;
 if(u&&sniperScope()&&f.aim&&!f.wheel&&!f.frag&&['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(e.code)){
  if(changeZoom(f,e.code==='Equal'||e.code==='NumpadAdd'?1:-1))sound.click();
  return
 }
 if(u&&e.code==='KeyQ'&&!f.wheel&&!f.frag){
  openRoster();return
 }
 if(e.code==='KeyV'&&!ARTILLERY&&!f.wheel&&!f.frag){
  if(u?.kind==='sniper'){
   const [angle,pitch]=aimAngles(f,u);
   if(s.client){net.input();net.send('spot',{unit:u.id,angle,pitch})}
   else{const why=spot(s,u,angle,pitch,f.aim&&f.ads>.9);if(why)toast(why)}
  }else{
   const candidates=u?switchList(s,u):army(s,0);
   if(u&&!candidates.length)return squadWiped();
   const scouts=candidates.filter(a=>a.kind==='sniper');
   const scout=scouts.filter(a=>!a.pilot).sort((a,b)=>dist(a,u||f.map)-dist(b,u||f.map))[0];
   if(scout)enter(scout);else toast(u?'No nearby sniper available':scouts.length?'Sniper already in use':'Train a sniper at the Barracks')
  }
  return
 }
 if(u&&(e.code==='KeyW'||e.code==='KeyS'))f.autoRun=false;
 if(u&&s.client&&movementKey(e.code))net.input();
 if(u?.kind==='engineer'&&!f.wheel&&!f.frag&&!e.repeat&&['KeyH','KeyY'].includes(e.code)){
  if(u.deck||u.climb||u.lift){toast('Build from ground level');return}
  const kind=e.code==='KeyH'?'bunker':'tower',facing=(Math.round(u.angle/(PI/2))%4+4)%4;
  const x=u.x+6*Math.sin(u.angle),z=u.z-6*Math.cos(u.angle);
  const why=canPlace(s,0,kind,x,z,facing);
  if(why)toast(why);
  else if(s.client)net.send('build',{kind,x,z,facing});
  else if(build(s,0,kind,x,z,undefined,facing))toast(spec[kind].name+' · Stay within 10 m to build');
  return
 }
 if(u&&e.code==='KeyX'&&!f.wheel){
  f.autoRun=!f.autoRun;
  if(s.client)net.input();
  return
 }
 if(u&&e.code==='KeyF'){
  f.autoRun=false;f.frag=null;
  const roles=e.shiftKey||f.fieldGroup!=null;
  const started=performance.now();
  f.wheel={started,time:started-(roles?200:0),roles,team:fieldTeam(),label:f.fieldGroup==null?'SQUAD':'GROUP '+(f.fieldGroup+1),x:0,y:0,picked:null,mark:markAt(s,...aimAngles(f,u))};
  f.held=f.run=false;f.trigger=0;return
 }
 if(u&&/^Digit[1-8]$/.test(e.code)){
  if(f.wheel?.roles){
   const w=f.wheel;f.wheel=null;fieldCommand(roleOrders.find(o=>o.key===+e.code.slice(-1)).id,w);return
  }
  let opt=orders.find(o=>o.key===+e.code.slice(-1));
  sendOrder(opt.id,f.wheel?.mark||markAt(s,...aimAngles(f,u)));f.wheel=null;return
 }
 if(f.wheel&&!['KeyP','KeyM'].includes(e.code))return;
 if(u&&e.code==='KeyN'){openOrders();return}
 if(f.frag&&['KeyE','KeyR','Space'].includes(e.code))return;
 if(e.code==='KeyE'){
  if(u&&(u.swing||u.reload||u.vault>0||f.throwTime>.1))return;
  if(!s.sides[0].smoke){toast('Research the smoke kit at the barracks');return}
  let p=u?trace(s,u,...aimAngles(f,u),26):v.pick(pointer.x,pointer.y);
  if(!p)return;
  let group=(u?[u]:f.selected).filter(a=>!vehicle(a)).sort((a,b)=>dist(a,p)-dist(b,p));
  let soldier=group.find(a=>a.smoke<=0);
  if(!soldier)toast(group.length?'Smoke ready in '+Math.ceil(Math.min(...group.map(a=>a.smoke)))+'s':'Select infantry to throw smoke');
  else if(s.client){net.send('smoke',{soldier:soldier.id,x:p.x,z:p.z});if(u){f.tossedFrag=false;f.throwTime=.48}}
  else if(smoke(s,soldier,p.x,p.z)){if(u){f.tossedFrag=false;f.throwTime=.48};toast('Smoke screen deployed')}
  return
 }
 if(e.code==='KeyM')$('audio').click();
 if(e.code==='KeyP'){pause();return}
 if(u){
  if(e.code==='KeyR'&&f.throwTime<=.1)s.client?net.send('reload',{unit:u.id}):reload(u);
  if(e.code==='KeyB')knife(u);
  if(e.code==='Space'&&f.throwTime<=.1)s.client?net.send('jump',{unit:u.id}):jump(s,u);
  if(e.code==='KeyC'||e.code==='KeyZ'){
   const pose=e.code==='KeyC'?'cycle':'toggleProne';
   if(s.client)net.send('pose',{unit:u.id,pose});
   else changeStance(s,u,pose)
  }
  if(e.code==='KeyG'&&!vehicle(u)&&f.throwTime<=.1&&u.grenade<=0&&u.swing<=0&&u.vault<=0&&u.reload<=0){
   f.frag=u;f.tossedFrag=false;sound.play('release',.32,1.29);f.held=f.run=f.aim=false;f.trigger=0
  }
  if(e.code==='KeyT'){if(s.client)net.send('rally',{unit:u.id});else toast(rally(s));sound.click()}
  if(ARTILLERY&&e.code==='KeyV'){
   let p=trace(s,u,...aimAngles(f,u),62);
   if(!artillery(s,0,clamp(p.x,-s.X,s.X),clamp(p.z,-s.Z,s.Z)))toast(reason(s,0,'barrage'))
  }
 }else{
  if(e.code==='Space')select(army(s,0));
  if(e.code==='KeyH'){const p=home();center(p.x,p.z);f.map.zoom=53}
  if(['Digit4','Digit5','Digit6'].includes(e.code)){
   let lane=+e.code.slice(-1)-5;
   let group=army(s,0).filter(a=>(a.x<-53?-1:a.x>53?1:0)===lane);
   select(group);let at=group[0]||s.major[lane+1];center(at.x,at.z);
   f.map.zoom=65;toast(s.major[lane+1].name+'  /  '+group.length+' selected')
  }
  if(e.code==='KeyR'&&f.place==='bunker'){e.preventDefault();turnNest(e.shiftKey);return}
  if(['Digit1','Digit2','Digit3'].includes(e.code)){
   if($('dock').hidden)panelState('dock',true);
   tab(+e.code.slice(-1)-1)
  }
 }
}
window.addEventListener('keydown',keydown);
window.addEventListener('keyup',e=>{
 if(e.code==='KeyL'&&openedAt!==null){
  if(performance.now()-openedAt>=270)closeScores();
  openedAt=null
 }
 if(keys.delete(e.code)&&s.client&&s.controlled&&movementKey(e.code))net.input();
 if(e.code==='KeyQ'&&f.wheel?.list)finishSwitch();
 if(e.code==='KeyF'&&!f.wheel?.scrollOrders)finishOrder();
 if(e.code==='KeyG')throwFrag()
});
window.addEventListener('blur',()=>{if(f.screen==='battle')pause()});
function setLevel(k){
 level=k;write('difficultyHelp',difficulty[k].help);
 for(let b of document.querySelectorAll('[data-level]')){
  b.classList.toggle('on',+b.dataset.level===k);b.setAttribute('aria-pressed',String(+b.dataset.level===k))
 }
}
for(let btn of document.querySelectorAll('[data-level]'))btn.onclick=()=>{setLevel(+btn.dataset.level);btn.blur()};
setLevel(level);
for(let btn of document.querySelectorAll('[data-tab]'))btn.onclick=()=>tab(+btn.dataset.tab);
$('actions').onclick=e=>{let btn=e.target.closest('[data-buy]');if(btn)buy(btn.dataset.buy)};
$('actions').onmouseover=e=>{f.hot=e.target.closest('[data-buy]')?.dataset.buy};$('actions').onmouseleave=()=>f.hot=null;
$('cards').onclick=e=>{
 let id=Number(e.target.closest('[data-id]')?.dataset.id),u=[...s.men,...s.bases].find(u=>u.id===id);
 if(u&&e.ctrlKey)select([...army(s,0),...bases(s,0)].filter(a=>a.kind===u.kind));
 else if(u&&e.shiftKey)select(mergeSelection(selection(),[u],true,true));
 else if(u?.building){select([u]);center(u.x,u.z)}
 else if(u)enter(u)
};
$('flags').onclick=e=>{let p=s.major[+e.target.dataset.i];if(p){center(p.x,p.z);f.map.zoom=67}};
$('flags').oncontextmenu=e=>{
 let p=s.major[+e.target.dataset.i];
 if(p&&!s.controlled&&f.screen==='battle'){move(p.x,p.z,null,f.selected,e.shiftKey);toast((e.shiftKey?'Queued  /  ':board.fast?'Moving to ':'Attacking ')+p.name)}
};
$('village').onclick=()=>reset(true,true,true);$('deploy').onclick=()=>reset();$('frontline').onclick=()=>reset(true,true);$('manual').onclick=()=>pause(true);
$('all').onclick=()=>select(army(s,0));$('possess').onclick=toggle;$('pause').onclick=()=>pause();
function unfinishedSolo(){
 return !s.client&&!s.over&&(f.screen==='battle'||f.screen==='paused'&&f.previous==='battle')
}
window.addEventListener('beforeunload',e=>{
 if(!unfinishedSolo())return;
 e.preventDefault();e.returnValue=true
});
function discardBattle(action){
 return !unfinishedSolo()||confirm(action+'? You will lose this battle and its '+fmt(s.t)+' of progress.')
}
$('resume').onclick=resume;$('restart').onclick=()=>{
 if(!s.client){
  if(discardBattle('Restart from the beginning'))reset(true,f.front,f.town);
  return
 }
 if(s.over)net.send('regroup');
 else if(confirm('End this match for everyone and show the final scores?'))net.send('finish')
};
$('exit').onclick=()=>{
 if(s.client)net.quit();
 else if(discardBattle('Return to the main menu'))reset(false)
};
$('audio').onclick=()=>{sound.toggle();write('audio',sound.mute?'SOUND OFF':'SOUND ON')};
function line(ctx,x,y,X,Y,color,w=1){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=w;ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
function circle(ctx,x,y,r,color,w=1,start=0,end=PI*2){
 ctx.beginPath();ctx.arc(x,y,r,start,end);if(w===0){ctx.fillStyle=color;ctx.fill()}else{ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()}
}
function label(text,x,y,color,bg='#121a1aec',sz=12){
 c.font='bold '+sz+'px Bahnschrift, Arial';c.textAlign='center';c.textBaseline='middle';let w=c.measureText(text).width;
 c.fillStyle=bg;c.fillRect(x-w/2-6,y-10,w+12,20);c.fillStyle=color;c.fillText(text,x,y+.5)
}
function ring(x,z,r,color,width=1){
 c.beginPath();for(let i=0;i<=40;i++){let a=PI*i/20,p=v.project(x+r*Math.cos(a),s.ground(x,z)+.2,z+r*Math.sin(a));if(p.ok)c.lineTo(p.x,p.y)}
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function drawMap(){
 const {X,Z}=s;
 let a=mini.width/(2*X),b=mini.height/(2*Z),sz=X/168;
 mc.setTransform(a,0,0,b,120,135);mc.drawImage(chart(s),-X,-Z,2*X,2*Z);
 mc.fillStyle='#101b205b';mc.fillRect(-X,-Z,2*X,2*Z);
 for(let o of s.bases)if(o.hp>0){
  if(f.sites.includes(o)&&o.rallyPoint){
   const p=o.rallyPoint;
   line(mc,o.x,o.z,p.x,p.z,'#ffd66b',1.6*sz);circle(mc,p.x,p.z,4*sz,'#ffd66b',0)
  }
  if(f.sites.includes(o))circle(mc,o.x,o.z,7*sz,'white',1.5*sz);
  mc.fillStyle=colors[o.side];mc.fillRect(o.x-o.w*sz/2,o.z-o.d*sz/2,o.w*sz,o.d*sz)
 }
 for(let p of s.points){
  let col=sideColor(p.owner),r=sz*(p.aux?9:14);circle(mc,p.x,p.z,r,col,2*sz);circle(mc,p.x,p.z,r-1,'#191c18',0);
  mc.fillStyle=col;mc.textAlign='center';mc.textBaseline='middle';mc.font='bold '+(p.aux?12:18)*sz+'px Arial';mc.fillText(p.code,p.x,p.z+.57)
 }
 for(let u of s.men){
    if(f.selected[0]===u&&u.order){
   let last=u;
   for(const leg of [u.order,...(u.order.next||[])]){
    const ink=leg.move?'#80e4ff':'#ffb06e';
    line(mc,last.x,last.z,leg.x,leg.z,ink,2*sz);circle(mc,leg.x,leg.z,3.6*sz,ink,0);last=leg
   }
  }
  circle(mc,u.x,u.z,sz*(u.kind==='tank'?5:3.4),colors[u.side],0);
  if(f.selected.includes(u))circle(mc,u.x,u.z,4.6*sz,'white',1.36*sz)
 }
 for(const pin of s.intel[0])circle(mc,pin.x,pin.z,9,pin.shot?'#ff9575':'#ffda8e',2.5);
 let points=[[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]].map(p=>v.pick(...p));
 mc.beginPath();for(let p of points)if(p)mc.lineTo(p.x,p.z);mc.closePath();mc.strokeStyle='#fff6dc';mc.lineWidth=1.68;mc.stroke()
}
function firingArc(o,side=0,facing=o.facing??((side^(s.homeSign===-1))*2)){
 const a=mgAngle(facing),color=colors[side],p=v.project(o.x,feet(s,o)+.4,o.z);
 if(!p.ok)return;
 c.beginPath();c.moveTo(p.x,p.y);
 for(let i=0;i<=48;i++){
  let t=a+Math.acos(MG_COS)*(i/24-1),r=spec.bunker.range;
  let q=v.project(o.x+Math.sin(t)*r,feet(s,o)+.33,o.z-Math.cos(t)*r);
  c.lineTo(q.x,q.y)
 }
 c.closePath();c.fillStyle=color+'21';c.fill();c.strokeStyle=color+'9d';c.lineWidth=1.55;c.stroke();
 c.save();c.translate(p.x,p.y);c.rotate(a);c.beginPath();
 for(const [x,y] of [[-4,-12],[4,-12],[4,-32],[11,-32],[0,-48],[-11,-32],[-4,-32]])c.lineTo(x,y);
 c.closePath();c.strokeStyle='#121813';c.lineWidth=3;c.stroke();c.fillStyle=o.building?color:'#ffe3a1';c.fill();c.restore()
}
function tactical(){
 let hover=pickUnit(pointer.x,pointer.y,0)||pickUnit(pointer.x,pointer.y,1);
 el.style.cursor=f.place||f.pendingOrder?'crosshair':hover?'pointer':'default';
 for(let p of s.points){
  let col=sideColor(p.owner),b=v.project(p.x,feet(s,p)+7.6,p.z);
  ring(p.x,p.z,CAP,col+'bb',1.6);
  if(b.ok){
   sector(c,b.x,b.y,col,p.code,f.map.zoom>174?'':p.name.toUpperCase());
   if(p.contested||Math.abs(p.value)>0&&Math.abs(p.value)<1)line(c,b.x-39,b.y+10,b.x-39+78*Math.abs(p.value),b.y+10,colors[s.ffa?p.claim:p.value>0?0:1],4)
  }
 }
 if(['bunker','tower'].includes(f.place))for(const u of army(s,0)){
  if(u.kind==='engineer'&&!u.deck&&!u.climb&&!u.lift)ring(u.x,u.z,NEST_RADIUS,'#88d8fc',1.5)
 }
 if(f.place==='bunker'&&f.hover){
  firingArc(f.hover,0,f.facing);
  ring(f.hover.x,f.hover.z,NEST_RADIUS,hasBuilder(s,0,f.hover)?'#85efa9':'#ff886e',2)
 }
 if(f.place&&f.hover){
  if(f.place==='barrage')ring(f.hover.x,f.hover.z,8,'#ffaf67',3);
  else if(f.place==='cannon'){
   const home=hq(s,0);
   if(home)ring(home.x,home.z,spec.cannon.hqRadius,'#a8f1bb',2);
   ring(f.hover.x,f.hover.z,spec.cannon.range,'#ffd487',1.5)
  }
  else{const base=hq(s,0);if(base)ring(base.x,base.z,BUILD,'#c4ebc4',2);for(let p of s.points)if(p.owner===0)ring(p.x,p.z,21,'#c4ebc4',2)}
 }
 for(let u of [...s.bases,...s.men]){
  let base=u.building,tank=u.kind==='tank',sel=(base?f.sites:f.selected).includes(u),at=v.project(u.x,feet(s,u)+(base?u.h+.65:tank?3.49:2.07),u.z),col=colors[u.side];
  if(!f.place&&u.kind==='cannon'&&sel)ring(u.x,u.z,spec.cannon.range,'#ffd487',1.5);
  if(!f.place&&u.kind==='bunker'&&at.ok&&Math.hypot(at.x-pointer.x,at.y-pointer.y)<62)firingArc(u,u.side);
  if(base&&(sel||u===hover))ring(u.x,u.z,Math.hypot(u.w,u.d)*.54,sel?'#acdeff':'#fffced',2);
  if(!base&&(sel||u===hover)){
   ring(u.x,u.z,tank?2.6:.99,sel?'#acdeff':'#fffced',2);
   if(u.order&&sel){
    let p=v.project(u.x,feet(s,u)+.3,u.z),step=0;
    for(const leg of [u.order,...(u.order.next||[])]){
     const q=v.project(leg.x,feet(s,leg)+.3,leg.z),ink=leg.move?'#80e4ff':'#ffb06e';
     if(p.ok||q.ok){c.setLineDash([7,6]);line(c,p.x,p.y,q.x,q.y,ink,1.6);c.setLineDash([])}
     step++;
     const action=leg.mission?leg.mission.toUpperCase():leg.move?'MOVE':leg.target?'FOCUS · '+spec[leg.target.kind].name.toUpperCase():leg.capture?'CAPTURE '+leg.capture.code:'ATTACK';
     if(q.ok&&f.selected[0]===u)label((leg.next||step>1?step+'  ':'')+action,q.x,q.y,ink,'#101813df',11);
     p=q
    }
   }
  }
  if(!at.ok)continue;
  let x=Math.round(at.x),y=Math.round(at.y)-16,w=base?75:tank?33:23;
  if(u.pilot||u===f.lastPlayed){
   const ink=u.side?col:'#ffcf65';
   const mark=u.pilot?'PLAYER  '+net.name(u.pilot):'LAST PLAYED';
   label(mark,x,y-(hover===u||u.suppressed>0?46:27),ink,'#121913ef',11);
   line(c,x-5,y-14,x,y-10,ink,3);line(c,x,y-10,x+5,y-14,ink,3)
  }
  if(f.map.zoom>159&&!base&&u!==hover){
   contact(c,x,y+12,col,u.kind,sel,f.map.zoom);continue
  }
  if(base){
   let name=(s.ffa?postName(u.side)+' ':u.side?'Enemy ':'')+(u.kind==='hq'?'HQ':spec[u.kind].name)+(u.repair?' · Repairing':'')+(u.progress<1?'  '+Math.floor(u.progress*100)+'%':'');
   if(!u.side&&u.kind==='tower'&&u.progress===1){
    const room=roomAt(s,u);
    if(room)name+=' · '+towerLoad(s,room)+'/'+TOWER_LIMIT
   }
   if(!u.side&&u.fieldWork&&u.progress<1&&!engineerNear(s,0,u)){
    name+=' · Paused · Engineer needed';col='#ffbb83';ring(u.x,u.z,NEST_RADIUS,col,1.5)
   }else if(!u.side&&u.kind==='bunker'&&u.progress<1&&!hasBuilder(s,0,u)){
    name+=' · Paused · Soldier needed within '+NEST_RADIUS+' m';
    col='#ffbb83';ring(u.x,u.z,NEST_RADIUS,col,1.5)
   }
   if(!sel&&hover!==u&&f.map.zoom>159&&u.kind!=='hq'){circle(c,x,y+9,5,col,2);continue}
   label(name,x,y,sel?'#102129':col,sel?'#b2e2ff':'#121a1aec')
  }else{
   let color=sel?'#b2e2ff':u.side?'#863b2f':'#25516b';
   c.fillStyle=color;c.strokeStyle=sel?'white':col;c.lineWidth=1.2;c.beginPath();c.moveTo(x-11,y-9);c.lineTo(x+11,y-9);c.lineTo(x+11,y+4);c.lineTo(x,y+10);c.lineTo(x-11,y+4);c.closePath();c.fill();c.stroke();
   let ink=sel?'#122631':'#fff4e2';
   if(['engineer','plane','mg'].includes(u.kind)){
    c.textAlign='center';c.font='bold 11px sans-serif';c.fillStyle=ink;c.fillText(({engineer:'E',plane:'✈',mg:'MG'})[u.kind],x,y+2)
   }else if(u.kind==='transport'){
    c.fillStyle=ink;c.fillRect(x-8,y-6,10,6);c.fillRect(x+3,y-4,5,4);
    for(const dx of [-5,5])circle(c,x+dx,y+2,2,ink,0);
    if(!u.side)label('TRUCK  '+loadCount(u)+'/'+seats,x,y-23,'#ffdc94')
   }else if(u.kind==='hunter'){c.fillStyle=ink;c.fillRect(x-7,y-3,14,6);c.fillRect(x-1,y-9,2,10);circle(c,x,y,9,ink,1)}
   else if(tank){c.fillStyle=ink;c.fillRect(x-7,y-1,14,4);c.fillRect(x-4,y-4,8,3);c.fillRect(x,y-5,10,2)}
   else{
    line(c,x-5,y+3,x+5,y-5,ink,2);
    if(u.kind==='assault')line(c,x+5,y+3,x-5,y-5,ink,2);
    if(u.kind==='sniper'){circle(c,x,y-1,6.4,ink,1.4);line(c,x-5,y-6,x+5,y+4,ink,1.15)}
    if(u.kind==='rocket')circle(c,x,y-1,5,ink,1.4);
   }
   if(tank){let p=v.project(u.x+Math.sin(u.hull)*4,feet(s,u)+.1,u.z-Math.cos(u.hull)*4);if(p.ok)circle(c,p.x,p.y,2.6,col,0)}
   if(u.suppressed>0)label('PINNED',x,y-22,'#ffc18a','#742110');
   else if(u.kills>=3){c.fillStyle='#ffdf92';c.font='bold 16px Arial';c.fillText('★',x+18,y-6)}
   if(hover===u)label((u.pilot?net.name(u.pilot)+' · ':!u.side&&u.bot?'AI '+net.name(u.bot)+' · ':u.side?'Enemy ':'')+spec[u.kind].name+'  '+Math.ceil(u.hp)+' HP'+(u.task?' · '+(u.task.role==='guard'?'Holding':orders.find(o=>o.id===u.task.id).name):''),x,y-25,col)
  }
  c.fillStyle='#121511';c.fillRect(x-w/2-1,y+11,w+2,5);c.fillStyle=base&&u.progress<1?'#efd186':u.side?'#ed7967':'#b7cc80';
  c.fillRect(x-w/2,y+12,w*(base&&u.progress<1?u.progress:u.hp/u.max),3)
 }
 for(const b of f.sites)if(b.rallyPoint){
  const p=b.rallyPoint,a=v.project(b.x,feet(s,b)+.3,b.z),end=v.project(p.x,s.ground(p.x,p.z)+.2,p.z);
  const gold='#ffd66b';
  if(a.ok&&end.ok){
   c.save();c.setLineDash([6,5]);line(c,a.x,a.y,end.x,end.y,gold,2);c.restore()
  }
  if(end.ok){
   const {x,y}=end;
   circle(c,x,y,5,gold,2);line(c,x,y,x,y-26,gold,2);
   c.fillStyle=gold;c.beginPath();c.moveTo(x,y-26);c.lineTo(x+17,y-21);c.lineTo(x,y-15);c.fill();
   label('RALLY',x,y-37,gold,'#121a1aec')
  }
 }
 markers(c,s,v,null,false);
 for(let a of f.orders)ring(a.x,a.z,1+(1.35-a.t)*1.28,a.attack?'#f6846a':'#ebdf9b',2);
 for(let a of s.arty)ring(a.x,a.z,2.5,'#ffac61',1.7);
 if(f.drag?.boxed){let x=f.drag.x,y=f.drag.y;c.fillStyle='#93cdff21';c.fillRect(x,y,pointer.x-x,pointer.y-y);c.strokeStyle='#cde4e4';c.lineWidth=1;c.strokeRect(x,y,pointer.x-x,pointer.y-y)}
 drawMap()
}
function fragGuide(u,x,y){
 const g=grenadePath(s,u,...aimAngles(f,u)),d=dist(u,g),col=g.blocked?'#ffad6e':'#ffe3a0';
 for(let i=3;i<=30;i++){
  let p=grenadePoint(g,i/30),q=v.project(p.x,p.y,p.z);
  if(!q.ok)continue;
  circle(c,q.x,q.y,3.1,'#171e19b0',0);circle(c,q.x,q.y,1.96,col,0)
 }
 let q=v.project(g.x,g.y,g.z);
 if(q.ok){
  circle(c,q.x,q.y,10,'#19201bce',4);circle(c,q.x,q.y,10,col,2)
 }
 label(d<.55?'BLOCKED  /  RMB CANCEL':(g.blocked?'SHORT  ·  ':'')+Math.round(d)+' m   /   RELEASE G TO THROW   ·   RMB CANCEL',x,y+Math.min(124,innerHeight*.22),col)
}
function combatMeter(id,label,value,max,detail,fraction,tone=''){
 const el=$(id);
 html(id,'<div><b>'+label+'</b><strong>'+value+'</strong>'+(max==null?'':'<span>/ '+max+'</span>')+'</div><i></i><small>'+detail+'</small>');
 if(el.dataset.tone!==tone)el.dataset.tone=tone;
 const fill=Math.round(100*clamp(fraction,0,1));
 if(el._fill!==fill){el.style.setProperty('--fill',fill+'%');el._fill=fill}
}
function field(u){
 fieldMap.paint(s,u,f,aimAngles(f,u)[0],Math.atan(Math.tan(v.camera.fov*PI/360)*v.camera.aspect));
 let w=innerWidth,h=innerHeight,x=w/2,y=h/2,tank=u.kind==='tank'||u.kind==='hunter',a=spec[u.kind],ink='#e9e6d8';
 if(f.shock>.02||f.pressure>.025||u.hp/u.max<.31){
  let panic=clamp((.34-u.hp/u.max)*2.43,0,.56),stress=clamp(panic+f.pressure+f.ringing*.56,0,.85);
  let shade=c.createRadialGradient(x,y,h*.17,x,y,Math.hypot(w,h)*.56);
  shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(36,13,9,'+stress+')');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.fillStyle='rgba(255,235,191,'+f.shock*.32+')';c.fillRect(0,0,w,h)
 }
 if(f.hurt>0){
  let g=c.createRadialGradient(x,y,h*.19,x,y,Math.hypot(w,h)/2);g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(154,29,12,'+f.hurt+')');c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 if(tank){
  let r=h*(.82-.37*f.ads);
  c.beginPath();c.rect(0,0,w,h);c.moveTo(x+r,y);c.arc(x,y,r,0,2*PI);c.fillStyle='rgba(12,13,11,'+(.56+.44*f.ads)+')';c.fill('evenodd');
  circle(c,x,y,r,'#171914',12);
  for(let k of [-1,1]){
   line(c,x+18*k,y,x+h*.285*k,y,'#161b18',1.6);
   for(let j=1;j<8;j++)line(c,x+j*24*k,y-5,x+j*24*k,y+5,'#161b18',1.4);
   line(c,x,y,x+9*k,y+12,'#1d211b',2)
  }
 }
 for(let p of [...s.points,...s.bases.filter(b=>b.kind==='hq'&&b.side&&b.hp>0)]){
  if(!p)continue;
  let b=v.project(p.x,feet(s,p)+7.95,p.z),d=dist(p,u);
  if(b.ok&&(p.code||d<95)&&(!p.aux||d<76)&&d>7&&f.ads<.67&&Math.hypot(b.x-x,b.y-y)>48)label((p.code||'HQ')+'   '+Math.round(d)+'m',b.x,b.y,sideColor(p.side??p.owner),'#111712bd')
 }
 for(let item of s.men){
  if(item===u||f.ads>.7||obscured(s,u,item)||dist(item,u)>45||item.side&&item.hit<=0)continue;
  let b=v.project(item.x,feet(s,item)+(item.kind==='tank'?3.56:eye(item)+.47),item.z);
  if(b.ok){
   if(item.pilot)label('PLAYER  '+net.name(item.pilot),b.x,b.y-17,item.side?colors[item.side]:'#ffcf65','#121913ef',11);
   let assigned=item.task?.leader===u;
   let col=assigned?(item.suppressed>0?'#ffae75':item.inspired>0?'#ffe192':'#9ff4d8'):colors[item.side];
   if(assigned){line(c,b.x-5,b.y-10,b.x,b.y-6,col,2.6);line(c,b.x,b.y-6,b.x+5,b.y-10,col,2.6)}
   line(c,b.x-5,b.y-4,b.x,b.y,col,2.6);line(c,b.x,b.y,b.x+5,b.y-4,col,2.6)}
 }
 // Point toward the closest hostile grenade landing in blast range. The
 // marker stays outside the sights, including when the throw is behind us.
 let threat=null,range=7.4;
 for(const shell of s.shells){
  const d=dist(shell,u);
  if(shell.side>0&&d<range){range=d;threat=shell}
 }
 if(threat&&!fieldMap.overview){
  const angle=Math.atan2(threat.x-u.x,u.z-threat.z)-u.angle;
  const radius=Math.min(118,h*.17),dx=Math.sin(angle),dy=-Math.cos(angle);
  const xx=x+dx*radius,yy=y+dy*radius;
  const alert=threat.left<.6?'#ff876e':'#ffe0a3';
  c.save();c.translate(xx,yy);c.rotate(angle);
  c.fillStyle=alert;c.beginPath();c.moveTo(-8,-14);c.lineTo(0,-22);c.lineTo(8,-14);c.fill();
  c.restore();circle(c,xx,yy,12,'#210e09e0',0);circle(c,xx,yy,12,alert,2.5,-PI/2,-PI/2+2*PI*clamp(threat.left/1.48,0,1));
  c.fillStyle=alert;c.fillRect(xx-2,yy-7,4,8);c.fillRect(xx-2,yy+4,4,3);
  label('GRENADE',xx,yy+(dy>0?-26:26),alert,'#23120cde',11)
 }
 const scout=u.kind==='sniper'&&!emplaced(s,u);
 if(scout)glass(c,s,f,u,w,h);
 markers(c,s,v,u,scout&&f.ads>.7);
 if(f.ads>=.77&&!tank&&!scout)circle(c,x,y,1.52,'#ffe9bc',0);
 if(f.ads<(scout?.52:.77)&&!vehicle(u)&&(!scout||f.boltAge>1.25)&&!f.frag&&!f.run&&!u.swing&&!u.reload&&!u.vault){
  let t=clamp(spreadFor(u,false)*h*.65,4,39)+f.kick*7;
  for(let i=0;i<4;i++){
   let k=Math.cos(i*PI/2),j=Math.sin(i*PI/2);
   for(let d of [4,1.6])line(c,x+k*t,y+j*t,x+k*(t+8),y+j*(t+8),d===4?'#1a1d17ad':ink,d)
  }
 }
 if(f.frag)fragGuide(u,x,y);
 else if(!tank&&u.swing<=0&&u.meleeWait<=0&&closeTarget(s,u))label('B   KNIFE',x,y+92,'#f5d498');
 if(f.hit>0&&f.hitText)label(f.hitText,x,y+69,f.killed?'#ff9d77':'#f1e4bf');
 if(f.hit>0){
  const phase=clamp(f.hit/(f.killed?.39:.185),0,1),gap=5+4*(1-phase),len=f.killed?10:6;
  c.save();c.globalAlpha=Math.min(1,phase*2.6);
  for(let i of [-1,1])for(let j of [-1,1]){
   for(let size of [4,2])line(c,x+i*gap,y+j*gap,x+i*(gap+len),y+j*(gap+len),size===4?'#23150f99':f.killed?'#ff845e':f.head?'#ffda8a':ink,size)
  }
  c.restore()
 }
 if(u.reload>0&&!u.swing){
  circle(c,x,y+42,13,'#191a18c2',4);circle(c,x,y+42,13,'#f6e4b9',3,-PI/2,-PI/2+reloadPhase(u)*PI*2)
 }
 if(!fieldMap.overview&&f.incomingHits.length)drawHits(c,f,aimAngles(f,u)[0],x,y);
 const state=u.kind==='plane'?Math.round(u.deck)+' M AGL':u.kind==='transport'?'DRIVER':tank?'':u.climb?'CLIMBING':u.vault>0?'VAULT':u.lift>0?'AIRBORNE':u.posture==='prone'?(u.moving?'CRAWL':'PRONE'):u.crouch?'CROUCH':f.run?'SPRINT':'STAND';
 const mg=emplaced(s,u);
 if(!tank&&f.ads<.4&&!f.frag&&!fieldMap.overview&&!active(f.wheel)){
  let tip='';
  const room=roomAt(s,u);
  const hold=!vehicle(u)&&!room&&handhold(s,u);
  if(u.perch?.o.kind==='tree'||u.onRoof===2)tip=u.climb?'CLIMBING TREE':'SPACE   /   Drop from tree';
  else if(u.climb)tip='ON LADDER';
  else if(!vehicle(u)&&!ladderNear(s,u)&&windowExit(s,u))tip=u.deck?'SPACE   /   Vault out and drop':'SPACE   /   Vault through window';
  else if(u.perch||u.onRoof)tip=u.vault?'CLIMBING':'SPACE   /   Jump  ·  Walk off to drop';
  else if(hold)tip='SPACE   /   Climb '+({transport:'truck',cargo:'crates',freight:'freight car'}[hold.o.kind]||hold.o.kind)+(hold.o.kind==='transport'&&nearbyTruck(u)?'   ·   J to board':'');
  else if(!vehicle(u)&&nearbyTruck(u))tip='J   /   Board transport';
  else if(room?.tower&&!vehicle(u)){
   const n=towerLoad(s,room);
   tip=(ladderNear(s,u)?u.deck?'SPACE   /   Descend':n>=TOWER_LIMIT?'TOWER FULL':'SPACE   /   Climb ladder':
    u.deck?'TOWER   /   C to change stance':'TOWER   /   Approach ladder')+'   ·   '+n+'/'+TOWER_LIMIT
  }
  else if(room)tip=ladderNear(s,u)?'SPACE   /   '+(u.deck?'Descend':'Climb ladder'):
   (room.nest?'MG NEST':u.deck?'UPPER LEVEL':'GROUND FLOOR')+'    /    C to change stance';
  else if(s.ridge&&!mg&&Math.abs(Math.abs(u.x)-16)<3.3&&Math.abs(Math.abs(u.z)-36)<3.1)
   tip='Stand behind the MG and face downhill';
  else if(s.ridge&&bay(u.x,u.z)?.step)tip='FIRING STEP    /    C to change stance';
  else if(s.ridge&&houseAt(u.x,u.z))tip=u.deck>=3.3?'UPSTAIRS    /    Z to get below the sill':u.deck>0?'STAIRS':'GROUND FLOOR';
  if(!tip){
   const field=terrainAt(s,u);
   if(field==='grass'||field==='reeds')tip=concealment(s,u)>.15?'CONCEALED    /    Firing reveals you':'TALL GRASS    /    C to change stance · Z prone';
   if(field==='ford')tip='SHALLOWS    /    Slower movement';
   if(field==='plain')tip='OPEN PLAINS    /    Faster movement · Exposed'
  }
  if(tip)label(tip,x,109,'#f5d796')
 }
 if(mg){circle(c,x,y,2.7,'#ffe3a7',0);circle(c,x,y,12+u.heat*6,'#ffe3a7ad',1.5)}
 const bomb=u.grenade>0?'Grenade in '+Math.ceil(u.grenade)+'s':u.kit==='atKit'?'G  AT grenade · 20 m':(u.kit==='fragKit'?'G  Heavy frag':'G  Grenade')+' · vs armor ≤14 m';
 const help=scout?'<b>RMB</b> '+(f.aim?'Lower scope　 <b>Wheel</b> '+f.zoom+'×':'Scope in')+'　 <b>SHIFT</b> Steady　 <b>V</b> Spot　 '+bomb:mg?'Hold fire · Step away to release':tank?'G  Coax MG':bomb;
 const hpInfo='YOU  ·  '+a.name.toUpperCase()+kitLabel(u).toUpperCase()+(u.disabledUntil>s.t?' · TRACKS HIT':'')+(u.kills>=3?' ★':'')+(u.suppressed>0?' · SUPPRESSED':'')+(cover(s,u)?' · COVER':'')+(state?' · '+state:'')+(f.autoRun?' · AUTO':'');
 const life=u.hp/u.max;
 combatMeter('vitals',life<=.3?'LOW HEALTH':'HEALTH',Math.ceil(u.hp),u.max,hpInfo,life,life<=.3?'critical':life<=.55?'warn':'');
 if(u.kind==='transport')combatMeter('weapon','ABOARD',loadCount(u),seats,'UNARMED TRANSPORT',loadCount(u)/seats);
 else if(mg)combatMeter('weapon','AMMO','∞',null,'HILL 317 · MOUNTED MG',1);
 else{
  const low=u.ammo<=a.clip*.25;
  const status=u.swing>0?'KNIFE':u.reload>0?'RELOADING':!u.ammo?'EMPTY':u.kind==='hunter'&&(u.moving||u.settle>0)?'DEPLOYING':scout&&u.cd>0&&u.fireAge<1.6?'CYCLING BOLT':low?'LOW AMMO':'READY';
  combatMeter('weapon','AMMO',u.ammo,a.clip,a.gun+' · '+status,u.reload>0?reloadPhase(u):u.ammo/a.clip,u.reload>0?'warn':low?'critical':'')
 }
 const detail=f.fieldGroup!=null?fieldTeam():(f.detailTeam||[]).filter(a=>a.hp>0&&!a.pilot&&a!==u&&s.men.includes(a));
 const status=missionStatus(s,detail),own=u.hp<u.max&&atBase(s,u)?'Healing at HQ':'';
 const summary=[f.squadIndex>=0?'Squad '+(f.squadIndex+1):'',f.fieldGroup!=null?'Group '+(f.fieldGroup+1):'',status,own].filter(Boolean).join(' · ');
 html('squad',description(s,u)+(summary?'<div class="roleStatus">'+summary+'</div>':''));
 $('squad').style.opacity=f.ads>.6&&!active(f.wheel)?'.68':'1';
 html('fpkeys',scout?help+'　 <b>Z</b> Prone　 <b>F</b> Orders　 <b>N</b> Map　 <b>Q</b> Roster'+(f.aim?'':' · ↑ Switch · ↓ Orders')+'　 <b>TAB</b> Command':'<b>F</b> Follow　 <b>Shift + F</b> Roles　 <b>TAB</b> Command　 <b>Q</b> Roster · ↑ Switch · ↓ Orders　 <b>V</b> Sniper　 <b>N</b> Field orders　 <b>X</b> '+(f.autoRun?'Stop':'Auto-run')+'　 '+(tank?'':'<b>B</b> Knife　 ')+help+(!tank&&s.sides[0].smoke?(u.smoke>0?'　 Smoke in '+Math.ceil(u.smoke)+'s':'　 <b>E</b> Smoke'):'')+(ARTILLERY&&s.sides[0].radio?'　 <b>V</b> Artillery':''));
 if(u.kind==='plane'){
  circle(c,x,y,13,'#ffe7a8',1.5);circle(c,x,y,2,'#fff4c7',0);
  line(c,x-26,y,x-9,y,ink,2);line(c,x+9,y,x+26,y,ink,2);
  html('fpkeys','Mouse to steer and aim · W boost · S slow · A / D turn · Hold fire to strafe · R reload · Tab command')
 }else if(u.kind==='engineer'){
  html('fpkeys','Build 6 m ahead · H MG nest · Y watchtower · Stay within 10 m · R reload · Tab command')
 }else if(u.kind==='mg'){
  html('fpkeys','Hold fire to suppress · C cycle stance · Z prone · R reload · Tab command')
 }else if(u.kind==='hunter'){
  html('fpkeys','WASD move · Stop to fire · Right-click to aim · Left click to fire · Tab command')
 }else if(u.kind==='transport'){
  html('fpkeys','<b>W / S</b> Drive · Mouse to steer　 <b>J</b> Load nearby　 <b>U</b> Unload　 <b>Tab</b> Command　 <b>Q</b> Switch')
 }
 let showing=!!active(f.wheel);
 document.body.classList.toggle('ordering',showing);
 $('squadWheel').hidden=!showing;
 if(showing){
  if(f.wheel.list){
   write('squadWheel','Take control · '+(f.wheel.list[f.wheel.index]?spec[f.wheel.list[f.wheel.index].kind].name:'Select unit'));
   drawRoster(c,f.wheel,u)
  }else{
   write('squadWheel',f.wheel.picked?.name||(f.wheel.roles?'Tactical orders':'Squad orders'));
   radial(c,s,u,f.wheel)
  }
 }else if(f.ads<.66)waypoints(c,s,u,v);
 if(!showing&&!fieldMap.overview&&!f.frag){
  const t=switchTarget(s,u,v);
  if(t)switchHint(c,t)
 }
 $('lock').hidden=s.client||!!document.pointerLockElement||f.free||showing||fieldMap.overview;
}
function updateUI(){
 const a=s.sides[0],rate=income(s,0),roster=army(s,0).filter(a=>!a.pilot);
 write('stock',Math.floor(a.sup));write('fuel',Math.floor(a.fuel));write('srate','+'+Number(rate.sup.toFixed(2))+'/s');write('frate','+'+rate.fuel.toFixed(1)+'/s');
 html('pop',icon('pop')+(army(s,0).length+aboardCount(s,0))+' / '+s.limit);
 html('flags',s.major.map((p,i)=>'<button data-i="'+i+'" style="--team:'+sideColor(p.owner)+'" title="'+p.name+' · +'+p.sup+' supplies / +'+p.fuel+' fuel per second · Right-click to advance">'+p.code+'</button>').join(''));
 write('time',fmt(s.t));html('feed',f.messages.map(m=>'<div>'+m.text+'</div>').join(''));
 const {side:lead,rate:drain}=majority(s);
 const remaining=s.sides.filter(b=>!b.out).length;
 const status=a.out?'SPECTATING':lead<0?'Hold 2 sectors':lead===0?(s.ffa?'Rivals lose ':'Enemy loses ')+drain+' VP/s':
  (s.ffa?postName(lead)+' leads  ·  ':'')+'You lose '+drain+' VP/s';
 html('objective','<strong>VP</strong>'+s.sides.map((side,k)=>side.empty?'':'<span style="color:'+colors[k]+'" class="'+(side.out?'out':drain&&lead!==k?'losing':'')+'">'+(s.ffa?['S','SW','NW','N','NE','SE'][((s.post||0)+k)%6]+' ':'')+(side.out?'×':Math.ceil(side.tickets))+'</span>').join('')+'<small>'+status+(s.ffa?'  ·  '+remaining+' of '+s.sides.filter(b=>!b.empty).length+' remain':'')+'</small>');
 if(f.clock>=f.downUntil)$('down').hidden=true;
 let p=s.controlled&&s.points.find(p=>dist(s.controlled,p)<CAP);
 let text=f.place?spec[f.place].name+'  /  Left-click to place  ·  Right-click to cancel':p&&(p.owner!==0||p.contested)?p.name+(p.contested?' contested':p.value<0?'  /  Neutralizing '+Math.round((1+p.value)*100)+'%':'  /  Securing '+Math.round(p.value*100)+'%'):'';
 if(f.place==='tower')text='Watchtower · Build near HQ, a flag or within 10 m of an engineer';
 if(f.place==='cannon')text='HQ cannon · Build within 18 m of HQ · 360° defense · 92 m vehicle range';
 if(f.place==='bunker'){
  const present=f.hover&&hasBuilder(s,0,f.hover);
  text='MG nest · Engineers can build in the field · Facing '+['North','East','South','West'][f.facing]+'  /  '+(present?'Keep':'Move')+' a soldier within '+NEST_RADIUS+' m until built'
 }
 if(s.arty.some(a=>a.side>0&&a.left<2.1&&(!s.controlled||dist(a,s.controlled)<12)))text='Incoming artillery';
 if(!text&&!s.ffa&&hq(s,1)?.repair)text='Enemy HQ repairing  /  Take a sector to cut supplies';
 if(!text&&hq(s,0)?.hit>0)text='Headquarters under attack';

 if(!text&&!s.controlled&&f.selected.some(a=>a.kind==='transport'))text='J  Load nearby infantry   ·   Right-click to drive   ·   U  Unload';
 if(!text&&rallySites().length)text='Right-click to set a rally point · Right-click the base to clear';
 write('mid',f.pendingOrder?'FOCUS FIRE   /   Click an enemy   ·   Esc to cancel':text);
 $('advance').hidden=s.versus||s.level>=2||s.advanceStarted;
 if(!$('advance').hidden)write('advance',s.rules.name+'   ·   Enemy advance in '+Math.ceil(s.aiOrders)+'s');
 c.clearRect(0,0,innerWidth,innerHeight);
 if(s.controlled){field(s.controlled);return}
 tactical();drawGroups();roster.push(...bases(s,0));
 let key=(a.kits||[]).join(',')+'/'+roster.map(u=>u.id+':'+u.kit+':'+Math.round(u.hp/u.max*10)).join(';')+'/'+selection().map(u=>u.id).join();
 if(key!==cardState){
  cardState=key;let n=f.selected.length,m=f.sites.length;
  const sites=m+' building'+(m===1?'':'s');
  const troops=n+' unit'+(n===1?'':'s');
  const first=f.selected[0];
  write('sel',m?(n?troops+' + '+sites:m===1?spec[f.sites[0].kind].name:sites):
   !n?'Click to fight · Drag to select':n===1?spec[first.kind].name+kitLabel(first):troops+' selected');
  $('possess').disabled=!n&&!m&&!roster.some(u=>!u.building);
  $('possess').innerHTML=(!n&&m?'CENTER SITES':'TAKE CONTROL')+' <kbd>TAB</kbd>';
  $('cards').classList.toggle('large',roster.length>12);
  html('cards',roster.map(o=>'<button '+(o.kit?'data-kit="'+o.kit+'" ':'')+'title="'+spec[o.kind].name+kitLabel(o)+' '+o.id+'" data-id="'+o.id+'" class="'+(o.building?'site ':'')+((o.building?f.sites:f.selected).includes(o)?'picked':'')+'">'+icon(o.kind==='hq'?'motor':o.kind)+'<i style="width:'+Math.round(100*o.hp/o.max)+'%"></i></button>').join(''))
 }
 for(let b of $('actions').children){
  let k=b.dataset.buy;
  if(kits[k]){
   const offer=kitOffer(s,0,k);
   b.classList.toggle('locked',!!offer.error&&!offer.active);
   b.classList.toggle('active',!!offer.active);
   const d=kits[k],cost=offer.active?'TEAM ACTIVE':offer.blocked?'LOCKED':
    '<i class="supply"></i>'+d.price+(d.fuel?' &nbsp; <i class="fuel"></i>'+d.fuel:'')+' · once';
   const small=b.querySelector('small');if(small._cost!==cost){small.innerHTML=cost;small._cost=cost}
   continue
  }
  b.classList.toggle('locked',!!reason(s,0,k,trainingAt(k)?.id));b.classList.toggle('active',f.place===k||!!(spec[k].tech&&a[spec[k].tech]))
 }
 $('tip').hidden=!f.hot||f.place==='bunker';$('turnNest').hidden=f.place!=='bunker';
 if(f.hot){
  const site=kits[f.hot]?null:trainingAt(f.hot);
  let d=kits[f.hot]||spec[f.hot],r=kits[f.hot]?kitOffer(s,0,f.hot).error:reason(s,0,f.hot,site?.id);
  html('tip','<b>'+(r||d.name+(site?' · '+spec[site.kind].name+' #'+site.id:'')+(d.time?' · '+d.time+'s':'')).toUpperCase()+'</b>'+(d.tip||d.gun+' · '+d.hp+' HP. Trained at '+spec[d.from].name+'.'))
 }
 const sites=f.sites.length?f.sites:bases(s,0);
 const q=sites.flatMap(b=>b.progress<1?[spec[b.kind].name+' '+Math.floor(b.progress*100)+'%'+(b.fieldWork&&!engineerNear(s,0,b)?' · Needs engineer':b.kind==='bunker'&&!hasBuilder(s,0,b)?' · Paused':'')]:b.queue.length?[
  spec[b.kind].name+' '+b.queue.length+'/'+QUEUE_LIMIT+' · '+spec[b.queue[0].kind].name+' '+Math.max(0,Math.ceil(b.queue[0].left))+'s'+(b.queue[1]?' · Next '+spec[b.queue[1].kind].name:'')
 ]:[]);
 const queueDetails=f.tab===3?'':sites.filter(b=>b.queue.length).map(b=>spec[b.kind].name+' #'+b.id+' · '+b.queue.map((o,i)=>(i+1)+'. '+spec[o.kind].name).join(' / ')).join('\n');
 if($('queue').title!==queueDetails)$('queue').title=queueDetails;
 if(a.radio&&a.cool>0)q.push('Artillery '+Math.ceil(a.cool)+'s');
 const mission=missionStatus(s,f.selected);if(mission)q.unshift(mission);
 if(f.sites.length&&!q.length)q.push(f.sites.map(b=>spec[b.kind].name+' '+Math.ceil(b.hp)+' HP').join(' · '));
 if(f.tab===3){write('queue','Buy once for all eligible troops and reinforcements · No selection needed');return}
 write('queue',q.join('    /    ')||'Ready for orders   ·   '+(f.tab===1?'Build near HQ or a held sector':f.tab===2?(s.tanks?'Choose AP shells or side skirts at Tank works':'Research smoke at the barracks'):'Barracks unlocks specialist infantry'))
}
function events(){
 let at=s.controlled||f.map;
 for(let e of s.events){
  if(e.type==='msg')toast(e.text);
  if(e.type==='down'){
   write('killer',e.name?(e.direct?e.name:e.name+' · Troops'):'Enemy fire');
   write('fatal',e.weapon+(e.range!=null?'  ·  '+e.range+' m':''));
   $('down').hidden=false;f.downUntil=f.clock+4;continue
  }
  if((e.type==='shot'&&!e.flight||e.type==='impact')&&s.controlled&&e.from.side&&!e.heavy&&dist(at,e.from)>4&&f.clock>=(f.nextFly||0)){
   const pass=flyby(at,e.from,e.to,s.ground);
   if(pass.distance<2.15){
    e.fly=pass;f.nextFly=f.clock+.21;f.pressure=Math.max(f.pressure,.51-.12*pass.distance);
    f.shake=Math.max(f.shake,.0034);f.roll+=pass.side*.009
   }
  }
  if(e.type!=='msg'&&e.type!=='hit')sound.event(e,s,f);
  if(e.type==='hit'){f.hit=e.range?(e.kill?.84:.43):e.kill?.39:.185;f.hitText=e.hand&&e.kill?'KNIFE KILL':e.kill&&e.head?'HEADSHOT':e.kill?'KILL':e.head?'HEADSHOT':e.flank||'';if(e.range)f.hitText=(f.hitText||'HIT')+'   /   '+e.range+' m';f.head=e.head;f.killed=e.kill;sound.hit(e.kill)}
  if(e.type==='hurt'&&s.controlled&&(!e.victim||e.victim===s.controlled.id)){
   f.hurt=.87;
   recordHit(f,e.bearing??(e.from?Math.atan2(e.from.x-at.x,at.z-e.from.z):null))
  }
  if(e.type==='blast'||e.type==='dead'&&e.heavy){
   let d=dist(e,at);if(s.controlled&&d<25){let q=1-d/25;f.shake=Math.max(f.shake,q*.059);f.shock=Math.max(f.shock,q);f.ringing=Math.max(f.ringing,q)}
  }
  if(e.type==='dead'&&e.u?.side>0&&e.heavy)toast((e.u.kind==='tank'?'Enemy tank':'Enemy '+spec[e.u.kind].name)+' destroyed');
  if(e.type==='barrage'&&!e.side)toast('Fire mission confirmed');
  v.effect(e)
 }
 s.events=[];
 if(!s.client&&s.controlled?.hp<=0){
  if(fieldMap.overview)board.chosen=[];
  const list=switchList(s,s.controlled);
  const next=$('autoSwitch').checked&&!s.over&&!fieldMap.overview&&list[0];
  if(next){
   enter(next,false);$('down').hidden=false;f.downUntil=f.clock+1.8;
   toast('Now controlling '+spec[next.kind].name+' #'+next.id)
  }else if(!list.length)squadWiped();
  else leave()
 }
 f.selected=f.selected.filter(u=>u.hp>0&&s.men.includes(u)&&(!u.pilot||u===s.controlled));
 f.sites=f.sites.filter(b=>b.hp>0&&s.bases.includes(b));
 if(!f.selected.length)f.pendingOrder=false
}
function run(dt){
 if(!s.client&&fieldMap.overview&&f.screen==='battle')dt*=planningSpeed(s.level);
 else if(!s.client&&active(f.wheel)&&f.screen==='battle')dt*=.2;
 f.clock+=dt;
 if(f.screen==='battle'){
  for(let tag of ['flash','hit','hurt'])if(tag!=='flash'||!f.fresh)f[tag]=Math.max(0,f[tag]-dt*(tag==='hurt'?1.7:1));
  if(!f.fresh)f.kick*=Math.exp(-dt*15);f.shake*=Math.exp(-dt*12);
  if(!s.controlled){
   let r=Math.max(50,f.map.zoom)*dt*(keys.has('ShiftLeft')?1.75:.86),dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),dz=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
   center(f.map.x+dx*r,f.map.z+dz*r);f.hover=v.pick(pointer.x,pointer.y)
  }
  if(s.client)net.update(dt);
  let rest=s.client?0:dt;
  while(rest>1e-5&&!s.over){let h=Math.min(rest,1/45);tick(s,h,player);rest-=h}
  events();sound.motion(s.controlled,f,s);
  for(let l of [f.messages,f.orders])for(let i=l.length-1;i>=0;i--){l[i].t-=dt;if(l[i].t<0)l.splice(i,1)}
 }
 v.render(s,f,dt);
 if(f.screen==='battle'){
  if(!scorePanel.hidden&&f.clock>=nextBoardUpdate)paintScores();
  updateUI();f.fresh=false;if(s.over)pause()
 }
}
let sampleTime=0,sampleFrames=0;
function frame(t){
 const elapsed=(t-last)/1000;
 if(f.screen==='paused'||document.hidden||$('comparison').open){last=t;requestAnimationFrame(frame);return}
 if(f.screen==='title'&&elapsed<1/25){requestAnimationFrame(frame);return}
 last=t;
 try{
  if(f.screen==='battle'&&!fieldMap.overview)v.adapt(elapsed);
  run(clamp(elapsed,.001,.118));
  if(showStats.checked){
   sampleTime+=elapsed;sampleFrames++;
   if(sampleTime>=.6){
    renderStats.textContent=(s.client?'Online · V3':$('engineStatus').textContent)+' · '+graphics.value.toUpperCase()+' · '+Math.round(sampleFrames/sampleTime)+' FPS · '+el.width+' × '+el.height+(v.cinema?' · HDR':'');
    sampleTime=sampleFrames=0
   }
  }
 }catch(e){fail(e);return}
 requestAnimationFrame(frame)
}
function fail(e){
 console.error(e);$('error').hidden=false;
 const hint=/WebGL|graphics context/i.test(e.message)?' Open this file in desktop Chrome or Edge with graphics acceleration and WebGL 2 enabled.':'';
 write('error','Foothold could not start or continue. '+e.message+hint)
}
async function boot(){
 try{
  engineMenu();setupAtlas();previewField(s);
  let grain=document.createElement('canvas');grain.width=grain.height=160;
  let ctx=grain.getContext('2d');for(let i=0;i<25600;i++){let n=Math.floor(Math.random()*255);ctx.fillStyle='rgb('+n+','+n+','+n+')';ctx.fillRect(i%160,Math.floor(i/160),1,1)}
  $('film').style.backgroundImage='url('+grain.toDataURL()+')';
  await readyAssets();
  v=new View(el,s);v.setGraphics(graphics.value);resize();window.addEventListener('resize',resize);tab(0);
  run(.01);for(const b of document.querySelectorAll('[data-map],[data-mode]'))b.disabled=false;$('frontline').disabled=$('deploy').disabled=false;$('deploy').innerHTML='DEPLOY <span>→</span>';
  net=new Coop({
   f,keys:movement,events,toast,report:u=>sound.report(u,false,u.ammo===1),level:()=>level,map:()=>selectedMap,blocked:()=>fieldMap.overview||!!active(f.wheel),audio:()=>sound.start(),
   preview:map=>{
    soloEngine(false);
    // Build terrain, cache models and render the lobby backdrop before the match clock starts.
    if(s.map===map)return;
    chooseMap(map);reset(false);$('menu').hidden=true;v.render(s,f,.01)
   },
   start:(k,side,map,town,front,occupied,tanks)=>{chooseMap(map);setLevel(k);reset(true,false,town,occupied,tanks,true);f.messages=[];
    if(s.ffa){
     s.post=side;
     for(const obj of [...s.bases,...s.men])obj.side=(obj.side-side+6)%6;
     const p=home();center(p.x,p.z);f.map.zoom=62;
     write('unitSide',posts[side].toUpperCase()+' HQ');
     toast(posts[side]+'   /   Your army is blue. All five other posts are hostile.');return s
    }
    write('unitSide',side?'NORTH TEAM':'SOUTH TEAM');f.map.z=(side?-1:1)*(s.HQ-11);
    toast(s.ridge&&front?(town?'Bellcourt   /   Use the stairs on the right. N for orders':'Hill 317   /   Space to vault. N for orders'):(side?'North':'South')+'   /   N for orders     Tab for command     Esc for invite');return s},
   switch:u=>{
    if(u)enter(u,false,true);
    else if(s.controlled?.hp<=0&&!switchList(s,s.controlled).length)squadWiped(true);
    else leave(true)
   },exit:()=>reset(false),end:()=>pause()
  });
  last=performance.now();requestAnimationFrame(frame)
 }catch(e){fail(e)}
}
requestAnimationFrame(()=>requestAnimationFrame(boot))
