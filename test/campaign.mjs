// Repeatable balance check. Run from Foothold with node test/campaign.mjs.
// Optional relative path lets a developer compare an unpacked earlier version.
const root=process.argv[2]||'..';
const {create,army,build,bases,train,tick,command,dist}=await import(root+'/sim.js');
const {forwardStart}=await import(root+'/combat.js');
const {laneOf}=await import(root+'/maporders.js');
const seeds=[79,1,2,3,4,5,6,7,8,9].slice(0,Number(process.argv[3]||5));
const levels=(process.argv[4]||'0,1,2').split(',').map(Number);
const modes=(process.argv[5]||'opening,resupply').split(',');
const dt=1/(Number(process.argv[6])||20);
function run(level,front,seed,mode){
 const s=create(level,seed),deployed=new Set();
 if(front)s.controlled=forwardStart(s);
 const active=mode==='resupply',start=active?12:20;
 let tanks=0,frags=0,firstLoss=null,maxForce=0,at90=0,firstExtra=null;
 let last=-1,next=0,shell;
 for(let i=0;i<300/dt&&!s.over;i++){
  const t=Math.floor(i*dt);
  if(t!==last){
   last=t;
   if(active){
    if(t===4)build(s,0,'barracks',13,157);
    if(t===9)build(s,0,'supply',-18,158);
    if(t>=24&&t%6===0&&!bases(s,0,'motor').length)build(s,0,'motor',13,167);
    if(t>=24&&t%16===8){
     if(!train(s,0,'tank'))train(s,0,['rocket','rifle','assault'][next++%3])
    }
   }
   if(t===start){
    for(let [j,p] of s.major.entries()){
     const a=army(s,0).filter(u=>u!==s.controlled&&laneOf(u)===j);
     command(s,a,p.x,p.z);for(let u of a)deployed.add(u.id)
    }
   }
   if(active&&t>start&&t%12===0){
    let fresh=army(s,0).filter(u=>u!==s.controlled&&!deployed.has(u.id));
    if(fresh.length){
     const score=p=>+(p.owner===0)*10+army(s,0).filter(a=>dist(a,p)<30||a.order&&dist(a.order,p)<7).length;
     let p=[...s.major].sort((a,b)=>score(a)-score(b))[0];
     command(s,fresh,p.x,p.z);for(let u of fresh)deployed.add(u.id)
    }
   }
   const red=army(s,1),armor=red.filter(u=>u.kind==='tank').length;
   if(armor>1&&firstExtra==null)firstExtra=t;
   tanks=Math.max(tanks,armor);maxForce=Math.max(maxForce,red.length);
   if(!firstLoss&&s.sides[0].lost)firstLoss=t;
   if(t===90)at90=s.major.filter(p=>p.owner===0).length;
  }
  if(s.shells.length&&s.shells.at(-1)!==shell){
   shell=s.shells.at(-1);if(shell.u.side)frags++
  }
  tick(s,dt);s.events.length=0
 }
 return {seed,won:s.over?.winner===0,lost:s.over?.winner===1,secs:Math.round(s.t),flags:at90,kills:s.sides[0].kills,casualties:s.sides[0].lost,army:maxForce,armor:tanks,secondTank:firstExtra,frags,trained:s.sides[1].trained,hq:s.over?.why.startsWith('Headquarters')}
}
for(const level of levels)for(const mode of modes){
 let games=[];
 for(const front of [false,true])for(let seed of seeds)games.push(run(level,front,seed,mode));
 const sum=k=>games.reduce((n,v)=>n+Number(v[k]||0),0);
 const avg=k=>+(sum(k)/games.length).toFixed(1);
 const win=sum('won'),loss=sum('lost');
 console.log(root,level,mode,'W/L/open',win,loss,games.length-win-loss,'HQ',sum('hq'),'flags90',avg('flags'),'K/D',avg('kills'),avg('casualties'),'red max',avg('army'),'armor',avg('armor'),'frags',avg('frags'),'trained',avg('trained'));
 if(process.env.SHOW_GAMES)console.table(games)
}
