import {roads,onRoad} from './front.js';
import {ridgeRoads} from './ridge.js';
import {spoke} from './six.js';

const cache=new Map();
const key=(x,z)=>Math.floor(x/2)+1024*Math.floor(z/2);
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const wetKey=(x,z)=>Math.floor(x/16)+128*Math.floor(z/16);

// Each drainage channel uses local coordinates along and across the valley.
// Its winding centre and water level are shared by terrain, water and movement.
function basin(x,z,dx,dz,length,r,ground,turn=1){
 const R=r*.81,y=ground(x,z)-.32;
 const bend=t=>(dz===0?Math.sign(z):turn)*4.8*Math.sin(t*.066)*smooth((t-r*.6)/14);
 const point=(t,b=0)=>({x:x+t*dx-b*dz,z:z+t*dz+b*dx});
 const level=t=>{
  if(t<=r)return y;
  const p=point(t,bend(t));
  return y+(ground(p.x,p.z)-.32-y)*smooth((t-r)/22)
 };
 const width=t=>(5.1+.65*Math.sin(t*.13))*Math.sqrt(clamp((length-t)/6));
 const bank=(t,k)=>R*Math.sqrt(Math.max(0,1-(t/r)**2))*(1+.105*Math.sin(t*.42+k)+.056*Math.cos(t*.74-k));
 function shore(a,b){
  const t=(a-x)*dx+(b-z)*dz,v=(b-z)*dx-(a-x)*dz;
  if(t< -r-6||t>length+5||Math.abs(v)>R*1.17+6)return;
  const lake=Math.hypot(t/r,v/(R*(1+.105*Math.sin(t*.42+Math.sign(v))+.056*Math.cos(t*.74-Math.sign(v))))),creek=Math.hypot(v-bend(t),Math.max(0,t-length))-width(t);
  const edge=Math.min((lake-1)*R,t>0?creek:Infinity);
  if(edge>5)return;
  return {edge,t,depth:Math.max(.53*smooth((1.2-edge)/4),1.65*smooth((1-lake)*2.9))}
 }
 return {x,z,dx,dz,length,r,R,y,bend,point,level,width,bank,shore}
}
function createLandscape(s){
 const rivers=[],cells=new Map(),ground=s.ground,deep=[];
 if(s.ffa){
  for(let i=0;i<6;i++){
   const near=s.map==='six'?209:s.radius*.59;
   const turn=s.map!=='six'&&i%2?-1:1;
   const {x,z}=spoke(i+.25*turn,near),dir=spoke(i+.25*turn,1);
   rivers.push(basin(x,z,dir.x,dir.z,s.map==='six'?214:s.radius+64-near,s.map==='six'?20:15,ground,turn))
  }
 }else{
  const [x,z,r]=({fort:[134,127,15],delta:[-83,47,14],saire:[151,98,14],ridge:[79,160,17],pass:[98,134,16],canal:[94,204,20]})[s.map];
  for(const k of [-1,1])rivers.push(basin(x,k*z,1,0,s.X-x+24,r,ground))
 }
 for(const b of rivers){
  const end=b.point(b.length),pad=b.r+8;
  for(let i=Math.floor((Math.min(b.x,end.x)-pad)/16);i<=Math.floor((Math.max(b.x,end.x)+pad)/16);i++)
   for(let j=Math.floor((Math.min(b.z,end.z)-pad)/16);j<=Math.floor((Math.max(b.z,end.z)+pad)/16);j++)cells.set(i+128*j,b);
  // Ground navigation follows an inset ellipse, leaving wadeable margins.
  for(let j=-b.r;j<=b.r;j+=2){
   let lo=Infinity,hi=-Infinity;
   for(let i=-b.r;i<=b.r;i++){
    if((b.shore(b.x+i,b.z+j)?.depth||0)<1.02)continue;
    lo=Math.min(lo,i);hi=Math.max(hi,i)
   }
   if(lo<=hi)deep.push({kind:'lake',x:b.x+(lo+hi)/2,z:b.z+j,w:hi-lo+1,d:2.02,h:-1})
  }
 }
 const water=(x,z)=>cells.get(wetKey(x,z))?.shore(x,z);
 const surface=(fn,x,z)=>{
  const b=cells.get(wetKey(x,z)),p=b?.shore(x,z);
  if(!p)return fn(x,z);
  const y=b.level(p.t);
  if(p.edge<=0)return y-p.depth;
  const bank=y+.48*smooth(p.edge/2)-p.depth;
  return bank+(fn(x,z)-bank)*smooth((p.edge-2)/3)
 };
 const fields=new Map(),network=s.roads??(s.ridge?ridgeRoads:roads);
 const objects=s.props.filter(o=>o.kind!=='tree'&&o.kind!=='river'&&!o.air);
 const open=(x,z)=>Math.abs(x)<s.X-5&&Math.abs(z)<s.Z-5&&
  !(s.ridge&&(Math.abs(x)<49&&Math.abs(z)<65||Math.abs(x+104)<26&&Math.abs(z)<52)||s.map==='canal'&&Math.abs(z)<15||
    s.map==='saire'&&(Math.abs(x-57)<10||Math.abs(x+16)<6))&&
  !onRoad(x,z,1.1,network)&&!objects.some(o=>Math.abs(o.x-x)<o.w/2+1.6&&Math.abs(o.z-z)<o.d/2+1.6);
 function patch(cx,cz,w,d,type){
  for(let x=Math.floor((cx-w)/2)*2+1;x<=cx+w;x+=2)for(let z=Math.floor((cz-d)/2)*2+1;z<=cz+d;z+=2){
   if(((x-cx)/w)**2+((z-cz)/d)**2>1+.12*Math.sin(x*.54+Math.abs(z)*.45)||!open(x,z)||water(x,z)||s.map==='pass'&&ground(x,z)>26)continue;
   fields.set(key(x,z),{x,z,type})
  }
 }
 if(s.ffa){
  for(let k=0;k<6;k++){
   for(const [angle,dist,r,kind] of [[.72,199,30,'plain'],[.25,122,16,'grass'],[.69,290,20,'grass'],[.76,391,20,'grass'],[.25,69,11,'grass'],[.42,175,12,'grass']]){
    const scale=s.radius/435,p=spoke(k+(s.map!=='six'&&k%2?-angle:angle),dist*scale);patch(p.x,p.z,r*scale,r*scale,kind)
   }
  }
 }else for(const k of [-1,1]){
  const a=s.X/168,b=s.Z/196;
  for(const [x,z] of [[-130,100],[43,119],[122,46],[-47,48]])patch(x*a,z*b*k,23*a,17*b,'plain');
  for(const [x,z] of [[-122,22],[-83,37],[-51,99],[-28,62],[25,37],[73,57],[87,16],[120,101],[-49,137],[40,148],[129,24],[22,91]]){
   patch(x*a,z*b*k,Math.min(18,13*a),Math.min(14,9*b),'grass')
  }
 }
 // Reeds mark the shallow bank. Keep fords open and avoid roads.
 for(const b of rivers)for(let t=-b.r;t<b.length;t+=2)for(const k of [-1,1]){
  const v=t<b.r?b.bank(t,k):b.width(t);
  const p=b.point(t,(t<b.r?0:b.bend(t))+k*(v+1));
  const x=Math.floor(p.x/2)*2+1,z=Math.floor(p.z/2)*2+1;
  if(open(x,z)&&Math.sin(t*.27+k)>-.62&&Math.abs(b.shore(x,z)?.edge)<2.25)fields.set(key(x,z),{x,z,type:'reeds'})
 }
 return {rivers,fields,deep,water,surface}
}
export function landscape(s){
 if(!cache.has(s.map))cache.set(s.map,createLandscape(s));
 const b=s.biome=cache.get(s.map),base=s.ground;
 s.ground=(x,z)=>b.surface(base,x,z);
 s.props=s.props.filter(o=>o.kind!=='tree'||(!b.water(o.x,o.z)&&b.fields.get(key(o.x,o.z))?.type!=='plain'))
}
export function terrainAt(s,u){
 if(!s.biome||u.deck||u.building)return;
 const p=s.biome.water(u.x,u.z);
 if(p?.depth>.08)return p.depth>=1.02?'lake':'ford';
 const type=s.biome.fields.get(key(u.x,u.z))?.type;
 if(type&&s.bases?.some(o=>Math.abs(o.x-u.x)<o.w/2&&Math.abs(o.z-u.z)<o.d/2))return;
 return type
}
export function paceAt(s,u){
 const type=terrainAt(s,u),tank=u.kind==='tank';
 if(type==='ford')return tank?.72:.59;
 if(type==='grass'||type==='reeds')return tank?1:.91;
 if(type==='plain')return 1.07;
 return 1
}
// Foliage breaks visual contact, never a projectile. A shot gives away the position.
export function concealment(s,u){
 if(u.building||u.kind==='tank'||u.lift>0||u.deck||u.fireAge<1.25)return 0;
 const type=terrainAt(s,u);
 if(type!=='grass'&&type!=='reeds')return 0;
 return (u.posture==='prone'?.65:u.crouch?.4:.1)*(u.moving?.42:1)
}
export function hiddenByGrass(s,a,b,d){
 if(d<12)return false;
 const strength=concealment(s,b);
 return strength>.15&&d>(a.kind==='sniper'?88:38)*(1-strength)*(a.deck?1.6:1)
}
