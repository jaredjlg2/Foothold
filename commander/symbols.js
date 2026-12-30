// Keep the anchor at the actual projected unit, even at strategic zoom.
export function contact(c,x,y,color,kind,selected,zoom){
 c.save();
 c.translate(x,y);
 const scale=selected?1.04:Math.max(.48,Math.min(.85,145/zoom));
 c.scale(scale,scale);
 c.fillStyle='#101a1ef5';
 c.strokeStyle=selected?'#fff9db':color;
 c.lineWidth=1.5;
 c.beginPath();
 c.roundRect(-7,-5,14,10,1);
 c.fill();c.stroke();
 c.strokeStyle=color;
 c.beginPath();
 if(kind==='tank')c.ellipse(0,0,4.5,2.6,0,0,Math.PI*2);
 else if(kind==='sniper'){
  c.arc(0,0,2.6,0,Math.PI*2);c.moveTo(-5,0);c.lineTo(5,0)
 }else if(kind==='rocket'){
  c.moveTo(-4,3);c.lineTo(0,-3);c.lineTo(4,3)
 }else{
  c.moveTo(-5,3);c.lineTo(5,-3);
  if(kind==='assault'){c.moveTo(-5,-3);c.lineTo(5,3)}
 }
 c.stroke();
 if(selected){
  c.fillStyle='#fff9db';c.beginPath();c.moveTo(-4,-11);c.lineTo(4,-11);c.lineTo(0,-7);c.fill();
 }
 c.restore();
}

export function sector(c,x,y,color,code,name){
 c.save();c.translate(Math.round(x),Math.round(y));
 c.font='600 11px Bahnschrift, Arial';
 c.textBaseline='middle';c.textAlign='center';
 const w=name?Math.ceil(c.measureText(name).width)+16:0;
 c.translate(-w/2,0);
 c.fillStyle='#0c1519ed';c.fillRect(-13,-12,26+w,24);
 c.fillStyle=color;c.fillRect(-11,-10,22,20);
 if(name)c.fillText(name,12+w/2,1);
 c.fillStyle='#10191a';c.font='bold 14px Bahnschrift, Arial';c.fillText(code,0,1);
 c.restore();
}
