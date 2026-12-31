import {group,box,ell,cyl,bar,bake,V,PI,iron,coal,metal} from './mesh.js';

// Local forward is -Z. The propeller spins independently of the banking body.
export function striker(side){
 const root=group(),p=group(root),rotor=group(root,0,1.35,-3.62);
 const paint=side?0x776450:0x53655b,mark=side?0xb84332:0x5286af;
 ell(p,0,1.32,.24,1.56,1.58,7.38,paint,'steel');
 cyl(p,0,1.33,-2.82,.73,1.28,paint,'steel',20,.93,PI/2);
 cyl(p,0,1.33,-3.42,.71,.17,0xb79241,'steel',20,1,PI/2);
 cyl(p,0,1.33,-3.52,.59,.07,iron,'steel',20,1,PI/2);
 ell(p,0,2,-.25,1.18,1.18,2.47,0x324750,'steel');
 for(const z of [-.88,.28])bar(p,V(-.56,2,z),V(0,2.59,z),.046,paint,'steel');
 for(const z of [-.88,.28])bar(p,V(.56,2,z),V(0,2.59,z),.046,paint,'steel');
 ell(p,0,1.96,3.01,.21,2.21,1.78,paint,'steel',.3);
 for(const k of [-1,1]){
  const wing=group(p,0,1.06,-.65);wing.rotation.z=k*.073;
  ell(wing,k*2.05,0,0,7.3,.34,2.36,paint,'steel');
  box(wing,k*2.62,.01,.04,3.45,.14,1.66,paint,'steel',0,k*-.038);
  for(let i=0;i<3;i++)cyl(wing,k*4.16,.156+i*.01,0,[.57,.39,.22][i],.018,[mark,0xefe8cf,mark][i],'steel',24);
  for(const x of [1.5,1.85])cyl(wing,k*x,0,-1.14,.059,.94,coal,'steel',8,1,PI/2);
  for(let i=0;i<5;i++)box(p,k*.69,1.4,-2.37+i*.17,.17,.13,.1,iron,'steel');
  ell(p,k*.77,1.43,2.99,3.02,.16,1.24,paint,'steel');
  box(rotor,0,k*.79,0,.135,1.59,.064,coal,'steel',0,.19);
  box(rotor,0,k*1.53,0,.14,.13,.065,0xebbf50,'steel')
 }
 ell(rotor,0,0,-.12,.63,.63,.88,metal,'steel');
 bake(p);bake(rotor);return {p:root}
}

export function cockpit(){
 const p=group();
 for(const k of [-1,1]){
  bar(p,V(k*.76,-.46,-.81),V(k*.41,.54,-.88),.035,iron,'steel');
  bar(p,V(k*.72,-.43,-.81),V(k*.39,.54,-.88),.009,0x888774,'steel');
  box(p,k*.49,-.439,-.8,.62,.055,.095,metal,'steel',0,0,k*.21);
  for(let i=0;i<10;i++)cyl(p,k*(.47+i*.022),.35-i*.063,-.817,.008,.018,metal,'steel',6,1,PI/2)
 }
 ell(p,0,-.75,-1.45,1.1,.72,1.59,0x55624d,'steel');
 box(p,0,-.56,-.88,1.06,.29,.12,iron,'steel');
 for(let i=-3;i<=3;i++){
  const x=i*.132;
  cyl(p,x,-.469,-.8,.061,.022,metal,'steel',24,1,PI/2);
  cyl(p,x,-.469,-.78,.053,.022,coal,'steel',24,1,PI/2);
  box(p,x,-.448,-.763,.004,.046,.005,0xf0ce8c,'steel',0,0,i*.39)
 }
 return bake(p,false)
}
