// The movement mask is shared by local simulation, prediction and the server input encoder.
export function movementKeys(physical,hands){
 return {has(key){
  return physical.has(key)||!!hands.autoRun&&(key==='KeyW'||key==='ShiftLeft'&&!hands.aim)
 }}
}

// Browsers send a compatibility mousemove after one or more pointerrawupdate events.
// Consume one stream per batch. Preserve mousemove on browsers without raw input,
// in unlocked windows and when a device sends only zeroes in the raw stream.
export class LookInput{
 reset(){this.raw=false}
 rawMove(e){
  if(e.pointerType!=='mouse'||!(e.movementX||e.movementY))return false;
  this.raw=true;return true
 }
 mouseMove(){
  const used=this.raw;this.raw=false;return !used
 }
}

// Sample active play only. Leave the HUD at native resolution and change the
// scene in discrete steps, with slower recovery to avoid repeated reallocations.
export class RenderBudget{
 level=0;
 healthy=0;
 frames=0;
 time=0;
 get scale(){return [1,.86,.74,.64][this.level]}
 sample(dt){
  if(dt<=0||dt>.25)return false;
  this.time+=dt;this.frames++;
  if(this.time<.9)return false;
  const fps=this.frames/this.time,prev=this.level;
  this.frames=this.time=0;
  if(fps<49)this.level=Math.min(3,this.level+(fps<30?2:1));
  this.healthy=fps>=57&&this.level?this.healthy+1:0;
  if(this.healthy>=9){this.level--;this.healthy=0}
  return this.level!==prev
 }
}
