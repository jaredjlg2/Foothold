// Smooth, compact hills keep the adjacent roads, bridges and deployment pads level.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function hill(x,z,w,d){
 const t=1-(x/w)**2-(z/d)**2;
 return t>0?t*t:0
}
function upland(map,x,z){
 const a=Math.abs(x),b=Math.abs(z);
 switch(map){
  case 'saire':
   // Leave the rail cutting, river and central village on the valley floor.
   return 7*hill(x+104,b-78,57,54)+4*hill(x+51,b-103,28,33)
    -3*hill(x+67,b-49,29,48)+5*hill(x-121,b-59,45,45);
  case 'ridge':
   return 8*hill(a-159,b-83,32,67)-3*hill(a-102,b-106,41,41);
  case 'pass': {
   const crest=39*hill(a-222,b-66,76,69)+24*hill(a-57,b-176,50,77)
    +19*hill(a-119,b-32,61,59)+44*hill(a-252,b-232,88,94);
   return crest*(a>130?smooth(Math.abs(b-134)/38):1)*(1+.052*Math.sin(a*.22+b*.11)+.037*Math.cos(b*.28-a*.15))
    -6*hill(a-25,b-99,51,59)
  }
  case 'canal':
   return 9*hill(a-181,b-141,75,75)+5*hill(a-57,b-168,55,59)
    -3*hill(a-104,b-118,52,67);
  case 'fort':
   return 6*hill(x,z,67,65)+6*hill(a-101,z,37,39)-4*hill(a-57,b-54,38,32);
  case 'delta':
   return 7*hill(a-157,b-107,56,80)+4*hill(a-46,b-105,53,36)
    -2*hill(a-80,b-93,39,26);
 }
 const r=Math.sqrt(x*x+z*z),lobes=Math.sin(3*Math.atan2(x,z))**2;
 if(map==='six')return 16*lobes*hill(r-281,0,108,1)-6*hill(r-111,0,48,1)+8*hill(r,0,86,1);
 if(map==='crown')return 14*hill(r,0,94,1)+9*hill(r-117,0,33,1)*(1-.46*lobes)-4*hill(r-165,0,27,1);
 return 8*lobes*hill(r-257,0,68,1)+5*(1-lobes)*hill(r-98,0,71,1)-2*hill(r-186,0,34,1)
}

// Bake once per map. Movement, rendering, sight checks and projectiles sample
// the same profile. Keep the original fine relief for trenches and riverbeds.
const cache=new Map();
const terraces=new Set(['home','farm','church','warehouse','cabin','shed','tower','waterTower','logs','cargo','truck','freight']);
export function sculpt(s){
 const {map,ground,X,Z}=s;
 if(!cache.has(map)){
  const w=Math.ceil(X/2)+40,d=Math.ceil(Z/2)+40,stride=2*w+1;
  const grid=new Float32Array(stride*(2*d+1));
  for(let j=-d;j<=d;j++)for(let i=-w;i<=w;i++)
   grid[(j+d)*stride+i+w]=upland(map,i*2,j*2);
  // Grade a terrace around each building, tapering back to the hillside.
  for(const o of s.props){
   if(!terraces.has(o.kind))continue;
   const h=upland(map,o.x,o.z),rx=o.w/2+2,rz=o.d/2+2;
   for(let j=Math.floor((o.z-rz-10)/2);j<=(o.z+rz+10)/2;j++)
    for(let i=Math.floor((o.x-rx-10)/2);i<=(o.x+rx+10)/2;i++){
     const gap=Math.max(Math.abs(i*2-o.x)-rx,Math.abs(j*2-o.z)-rz);
     const k=(j+d)*stride+i+w;
     grid[k]+=(h-grid[k])*(1-smooth(gap/10))
    }
  }
  cache.set(map,(x,z)=>{
   const a=x*.5+w,b=z*.5+d;
   if(a<0||b<0||a>=w*2||b>=d*2)return 0;
   const i=a|0,j=b|0,k=j*stride+i,t=a-i,u=b-j;
   return (grid[k]*(1-t)+grid[k+1]*t)*(1-u)+(grid[k+stride]*(1-t)+grid[k+stride+1]*t)*u
  })
 }
 const relief=cache.get(map);
 s.ground=(x,z)=>ground(x,z)+relief(x,z)
}
