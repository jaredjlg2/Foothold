// Rendering follows the room clock. The room alone decides where a unit can move,
// which shots hit and when a pilot can switch soldiers.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export class NetMotion{
 serial=0;
 samples=new WeakMap();
 pending=[];
 pilot=null;
 reset(u){
  this.pilot=u;this.pending.length=0;
  this.cx=this.cz=this.dx=this.dz=0;
  if(u)this.samples.delete(u)
 }
 input(u){
  if(this.pilot!==u)this.reset(u);
  const seq=++this.serial;
  // Remove corrections already applied so each entry describes just local travel.
  this.pending.push({seq,x:u.x-this.cx,z:u.z-this.cz});
  if(this.pending.length>64)this.pending.shift();
  return seq
 }
 frame(s,unit,ack,now){
  const t=s.t;
  let elapsed=now-this.arrival;
  const reset=!this.anchor||elapsed>.32||t<this.latest||t-this.latest>.25||!!s.countdown;
  if(reset){
   this.delay=this.target=.045;this.playhead=-Infinity;
   this.anchor=t;this.samples=new WeakMap()
  }else{
   // Buffer only remote motion. One late packet raises the reserve quickly.
   // Decay it slowly so bursts don't repeatedly freeze and catch up.
   const late=Math.max(0,elapsed-(t-this.latest));
   this.target=Math.max(.045,this.target-.004*Math.max(0,elapsed),Math.min(.11,.045+late*.82));
   const expected=this.anchor+elapsed;
   // Follow sustained changes in arrival time without copying packet jitter.
   this.anchor=expected+clamp((t-expected)*.12,-.006,.006)
  }
  this.arrival=now;this.latest=t;
  const u=s.controlled;
  if(this.pilot!==u)this.reset(u);
  if(u&&u===unit){
   if(reset||u.vault||u.netSnap){
    this.reset(u);u.x=u.goalX;u.z=u.goalZ
   }else{
    // Compare the authoritative result with where we were for that input.
    // Continue to show movement made since then, even on a long round trip.
    const i=this.pending.findIndex(m=>m.seq===ack);
    if(i>=0){
     const sent=this.pending[i];this.pending.splice(0,i+1);
     this.dx=u.goalX-sent.x-this.cx;this.dz=u.goalZ-sent.z-this.cz
    }else if(!this.pending.length||!ack){
     this.dx=u.goalX-u.x;this.dz=u.goalZ-u.z
    }
   }
  }
  for(let a of s.men){
   if(a===u)continue;
   let list=this.samples.get(a);
   if(!list||a.netSnap||a.vault){
    list=[];this.samples.set(a,list)
   }
   if(list.length&&list.at(-1).t===t)list.pop();
   list.push({t,x:a.goalX,z:a.goalZ,walk:a.walk,angle:a.angle,pitch:a.pitch});
   if(list.length>8)list.shift()
  }
 }
 draw(s,dt,now){
  if(!Number.isFinite(this.latest))return;
  // Adjust the playback delay over several frames without rewinding soldiers.
  this.delay+=clamp(this.target-this.delay,-dt*.02,dt*.08);
  const time=this.playhead=Math.max(this.playhead,Math.min(this.latest+.075,this.anchor+now-this.arrival-this.delay));
  for(let a of s.men){
   if(a===s.controlled){
    if(a!==this.pilot||a.vault)continue;
    const k=1-Math.exp(-dt*9);
    const x=this.dx*k,z=this.dz*k;
    this.cx+=x;this.cz+=z;this.dx-=x;this.dz-=z;a.x+=x;a.z+=z;
    continue
   }
   const list=this.samples.get(a);
   if(!list?.length)continue;
   if(list.length===1){a.x=a.goalX;a.z=a.goalZ;continue}
   let i=list.length-1;
   while(i>1&&list[i-1].t>time)i--;
   const p=list[i-1],q=list[i],span=q.t-p.t;
   const f=clamp((time-p.t)/span,0,1+Math.min(1.25,.075/span));
   a.x=p.x+(q.x-p.x)*f;a.z=p.z+(q.z-p.z)*f;
   a.walk=p.walk+(q.walk-p.walk)*f;
   // Interpolate teammates and opponents through the short arc, never the local
   // camera. Do not extrapolate a flick beyond the last known aim direction.
   if(a.pilot&&Number.isFinite(p.angle)&&Number.isFinite(q.angle)){
    const turn=q.angle-p.angle,blend=Math.min(1,f);
    a.angle=p.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
    a.pitch=p.pitch+(q.pitch-p.pitch)*blend
   }
  }
 }
}
