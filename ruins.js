// A ruined lot is scenery. Only its individual wall runs are solid.
// Use these same rectangles for rendering, maps, navigation and ballistics.
export function ruinWalls(lot){
 if(lot.kind!=='debris')return [lot];
 const {x,z}=lot,halfX=Math.min(5.4,lot.w*.44),halfZ=Math.min(5.7,lot.d*.45);
 const t=.58,flip=(Math.floor(x*13+z*7)&1)?1:-1;
 const depth=z<0?-1:1;
 const parts=[];
 function wall(cx,cz,w,d,h){
  parts.push({kind:'wall',ruin:true,x:x+cx*flip,z:z+cz*depth,w,d,h})
 }
 // Two open crossing lanes. A tall chimney corner steps down to firing cover.
 const gapX=halfX>=4.6?2.25:1.4,gapZ=1.4;
 const span=halfX-gapX,run=halfZ-t-gapZ;
 const crown=Math.min(4.3,lot.h);
 const back=-halfZ+t/2,front=-back;
 wall(-halfX+.46,back,.92,t,crown);
 wall(-halfX+.92+(span-.92)/2,back,span-.92,t,2.43);
 wall(-halfX+t/2,-halfZ+t+run*.26,t,run*.52,2.97);
 wall(-halfX+t/2,-gapZ-run*.24,t,run*.48,1.12);
 wall(halfX-span/2,back,span,t,1.06);
 wall(halfX-t/2,-halfZ+t+run/2,t,run,1.85);
 wall(-halfX+span/2,front,span,t,.97);
 wall(halfX-span/2,front,span,t,1.16);
 wall(halfX-t/2,halfZ-t-run*.31,t,run*.62,2.52);
 wall(halfX-t/2,gapZ+run*.19,t,run*.38,.88);
 return parts
}
