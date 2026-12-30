// Bearings are fixed in world space. Turning moves each warning around the sights.
const lifetime=1.65;
export function recordHit(f,bearing){
 if(!Number.isFinite(bearing))return;
 const hits=f.incomingHits;
 for(let i=hits.length-1;i>=0;i--){
  if(f.clock-hits[i].time>=lifetime||Math.cos(hits[i].bearing-bearing)>.9)hits.splice(i,1)
 }
 hits.push({bearing,time:f.clock});
 if(hits.length>4)hits.shift()
}

export function drawHits(c,f,yaw,x,y){
 const hits=f.incomingHits;
 while(hits.length&&f.clock-hits[0].time>=lifetime)hits.shift();
 for(const hit of hits){
  const age=f.clock-hit.time,flash=Math.max(0,1-age/.26);
  const r=Math.min(174,Math.min(x,y)*.44)+flash*6;
  c.save();c.translate(x,y);c.rotate(hit.bearing-yaw);
  c.globalAlpha=Math.min(1,(lifetime-age)/.7);
  // A tapered crescent and outward point stay readable on sky, terrain and scopes.
  c.beginPath();
  c.moveTo(-r*.36,-r*.92);
  c.quadraticCurveTo(-r*.2,-r,-12,-r);
  c.lineTo(0,-r-14);c.lineTo(12,-r);
  c.quadraticCurveTo(r*.2,-r,r*.36,-r*.92);
  c.quadraticCurveTo(0,-r*.936,-r*.36,-r*.92);
  c.closePath();
  c.lineJoin='round';c.strokeStyle='#350806eb';c.lineWidth=3;
  c.shadowColor='#210300bb';c.shadowBlur=5;c.stroke();c.shadowBlur=0;
  c.fillStyle=flash>.5?'#ff7041':'#ff3020';c.fill();
  c.beginPath();c.moveTo(-8,-r+1);c.lineTo(0,-r-8);c.lineTo(8,-r+1);
  c.lineWidth=2.5;c.strokeStyle='#fff1cf';c.stroke();c.restore()
 }
}
