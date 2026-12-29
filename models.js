import * as T from 'three';
import {PI,V,group,box,ell,cyl,bar,path,bake,metal,coal,iron,wood,olive,canvasTan,cloth,crate} from './mesh.js';
const dark=0x212322,skin=0xbf8867,strap=0x514933,green=0x626344;
export function soldier(side,kind){
 let p=group(),chest=group(p,0,.89,0),legs=[],knees=[],shirt=side?0x656961:0x88815a,helmet=side?0x494e4b:0x565c3e,pants=side?0x4f514b:0x5d543a;
 ell(chest,0,.29,0,.548,.77,.36,shirt);
 cyl(chest,0,.147,.012,.214,.26,shirt,'body',9,.96).scale.z=.161;
 ell(chest,0,.582,-.052,.5,.235,.272,shirt);
 cyl(chest,0,.648,-.075,.081,.205,skin);
 ell(chest,0,.771,-.087,.259,.337,.252,skin);
 ell(chest,0,.729,-.112,.202,.208,.21,skin);
 box(chest,0,.756,-.216,.042,.064,.045,skin);
 ell(chest,0,.87,-.073,.355,.282,.346,helmet);
 cyl(chest,0,.831,-.084,.188,.058,helmet,'body',16,.87).scale.z=.203;
 cyl(chest,0,.845,-.085,.171,.026,0x444432,'body',16);
 for(let k of [-1,1]){
  ell(chest,k*.058,.793,-.207,.046,.014,.012,coal);
  path(chest,[[.13*k,.829,-.149],[.104*k,.658,-.157],[0,.636,-.174]],.011,dark);
  bar(chest,V(.14*k,.6,-.181),V(.13*k,.1,-.168),.035,strap);
  box(chest,.158*k,.14,-.155,.133,.165,.105,0x514a32);
  box(chest,.158*k,.19,-.204,.137,.053,.027,0x857654);
  let hand=k===1?V(.104,.415,-.357):V(.066,.487,-.673),elbow=k===1?V(.352,.296,.018):V(-.264,.223,-.26);
  bar(chest,V(k*.222,.57,-.07),elbow,.108,shirt,'body',9,.83);ell(chest,k*.218,.553,-.08,.226,.222,.224,shirt);
  bar(chest,elbow,hand,.094,shirt,'body',9,.66);ell(chest,elbow.x,elbow.y,elbow.z,.181,.18,.18,shirt);
  ell(chest,hand.x,hand.y,hand.z,.122,.12,.165,skin);
  let leg=group(p,.125*k,.9,0),thigh=group(leg);
  ell(thigh,0,-.219,-.012,.228,.58,.235,pants);ell(thigh,0,-.437,-.025,.194,.228,.204,pants);
  box(thigh,k*.081,-.15,0,.076,.169,.176,pants);bake(thigh);
  let knee=group(leg,0,-.419,-.015);ell(knee,0,-.15,.012,.172,.39,.192,pants);
  cyl(knee,0,-.322,.017,.081,.229,side?dark:strap,'body',8,1.1);
  ell(knee,0,-.411,-.048,.177,.147,.349,0x31291e);bake(knee);
  legs.push(leg);knees.push(knee)
 }
 for(let k of [-1,1]){
  box(chest,k*.102,.373,.334,.043,.425,.018,0x58452f);
  box(chest,k*.102,.381,.348,.052,.052,.013,0x998259);
  ell(chest,k*.228,.166,.012,.089,.131,.139,0x746541);
  bar(chest,V(k*.044,.515,-.169),V(k*.196,.44,-.11),.017,0x68623e);
  box(chest,k*.161,.142,-.212,.039,.037,.015,0x9d9169)
 }
 box(chest,0,.145,-.156,.123,.067,.041,0x817356);
 cyl(chest,0,.889,-.081,.164,.025,side?0x404642:0x404731,'body',16,.98);
 box(chest,0,.323,.19,.363,.401,.231,strap);
 box(chest,0,.451,.282,.371,.162,.078,0x736346);
 cyl(chest,0,.196,.296,.066,.44,0x908163,'body',9,1,0,PI/2);
 for(let x of [-.106,.106])box(chest,x,.327,.325,.027,.351,.025,0x44372a);
 if(kind==='rocket'){
  cyl(chest,.167,.6,-.39,.071,1.42,metal,'body',12,1,PI/2);
  cyl(chest,.167,.6,-1.11,.085,.09,coal,'body',12,1,PI/2);
 }else{
  let auto=kind==='assault';
  box(chest,.11,.49,-.385,.092,.11,.736,auto?iron:wood,'body',.08);
  cyl(chest,.11,.558,-.786,.024,auto?.36:.681,coal,'body',8,1,PI/2);
  if(auto)box(chest,.11,.386,-.51,.06,.288,.081,coal)
 }
 bake(chest);return {p,chest,legs,knees}
}
function emblem(parent,side,x,y,z,k){
 let p=group(parent,x,y,z);p.rotation.y=k*PI/2;
 if(side){box(p,0,0,0,.46,.122,.021,0xc9c6b7);box(p,0,0,0,.122,.46,.021,0xc9c6b7)}
 else for(let i=0;i<5;i++){let a=i*2*PI/5;box(p,.095*Math.sin(a),.095*Math.cos(a),0,.134,.26,.018,0xd9d4b8,'body',0,0,-a)}
}
export function armor(side){
 let p=group(),body=group(p),turret=group(p,0,1.87,0),gun=group(p,0,2.12,0);
 let c=side?0x696960:0x646847,light=side?0x86847b:0x747957;
 box(body,0,.855,0,2.5,1.05,4.71,c,'steel');
 box(body,0,1.447,.27,2.86,.841,4.57,c,'steel');
 box(body,0,1.39,-2.038,2.79,.91,.75,c,'steel',-.546);
 for(let k of [-1,1]){
  box(body,k*1.34,.672,0,.66,.94,4.23,dark);
  for(let j of [-1,1]){
   cyl(body,k*1.36,.735,j*2.05,.612,.675,iron,'body',14,1,0,PI/2);
   cyl(body,k*1.711,.735,j*2.05,.442,.049,c,'steel',10,1,0,PI/2);
   cyl(body,k*1.752,.735,j*2.05,.221,.071,metal,'steel',10,1,0,PI/2);
   for(let i=0;i<9;i++){let a=i*PI/8;box(body,k*1.36,.735+.62*Math.cos(a),j*(2.06+.62*Math.sin(a)),.735,.09,.171,0x48463b,'body',a*j)}
  }
  for(let i=0;i<6;i++){
   let z=-1.52+i*.616;
   cyl(body,k*1.66,.502,z,.324,.208,coal,'body',12,1,0,PI/2);
   cyl(body,k*1.78,.5,z,.264,.113,light,'steel',10,1,0,PI/2);
   cyl(body,k*1.843,.502,z,.122,.075,metal,'steel',8,1,0,PI/2);
  }
  for(let j=0;j<19;j++){
   box(body,k*1.36,.124,-2+j*.223,.733,.119,.188,0x48463b);
   box(body,k*1.36,1.293,-2+j*.223,.731,.121,.186,iron)
  }
  box(body,k*1.46,1.417,0,.549,.14,5.38,light,'steel');
  box(body,k*1.38,1.601,.54,.266,.332,1.73,c,'steel');
  for(let j=0;j<11;j++)cyl(body,1.53*k,1.65,-1.91+.364*j,.033,.04,0x8b8874,'body',6,1,0,PI/2);
  cyl(body,k*.984,1.785,-2.11,.139,.196,iron,'steel',10,1,PI/2);
  cyl(body,k*.984,1.785,-2.215,.107,.022,0xe4cc94,'body',10,1,PI/2);
  box(body,k*.81,1.865,1.985,1.07,.126,.846,metal,'steel');
  for(let j=0;j<6;j++)box(body,k*.81,1.946,1.69+j*.113,.99,.043,.051,coal);
  bar(body,V(.793*k,1.19,-2.56),V(.795*k,1.46,-2.44),.068,iron);
  emblem(turret,side,k*1.187,.381,.016,k);
  box(turret,k*.931,.421,.797,.38,.522,.472,c,'steel');
 }
 cyl(turret,0,.062,0,1.15,.223,metal,'steel',16);
 cyl(turret,0,.38,0,1.244,.71,c,'steel',side?8:16,.903).scale.z=1.51;
 if(!side)ell(turret,0,.464,.025,2.46,.79,2.96,c,'steel');
 box(turret,0,.474,1.079,1.565,.513,.74,c,'steel');
 cyl(turret,.45,.762,.312,.412,.154,light,'steel');
 cyl(turret,.45,.877,.312,.338,.09,c,'steel');
 box(turret,-.512,.763,-.06,.5,.131,.545,c,'steel');
 cyl(turret,-.69,1.589,.873,.021,2.471,dark);
 box(turret,-.22,.823,.92,.123,.33,.112,iron);box(turret,-.22,1.013,.693,.123,.131,.907,metal,'steel');
 cyl(turret,-.22,1.011,-.029,.04,.825,coal,'steel',10,1,PI/2);
 for(let i=0;i<5;i++)box(turret,(i-2)*.225,.477,1.47,.19,.34,.232,cloth);
 box(gun,0,.092,-1.27,1.194,.682,.467,light,'steel');
 cyl(gun,0,.117,-1.6,.283,.553,c,'steel',16,.73,PI/2);
 cyl(gun,0,.117,-3.101,.113,2.918,c,'steel',16,1.25,PI/2);
 cyl(gun,0,.117,-4.45,.145,.326,metal,'steel',16,1,PI/2);
 cyl(gun,0,.117,-4.618,.096,.016,coal,'body',12,1,PI/2);
 for(let k of [-1,1]){
  box(body,k*.88,1.09,2.583,.38,.54,.19,0x514c35,'steel');box(body,k*.88,1.4,2.58,.19,.061,.091,metal);
  box(body,k*1.117,1.415,2.537,.174,.106,.07,0x6b3026);
  for(let i=0;i<7;i++)box(body,k*(.13+.078*i),1.193,2.56,.047,.42,.059,coal)
 }
 for(let i=0;i<7;i++)cyl(body,0,1.739,2.635-i*.088,.036,1.861,wood,'wood',7,1,0,PI/2);
 return {p,body:bake(body),turret:bake(turret),gun:bake(gun)}
}
// First-person geometry has a separate projection so the stock never clips into scenery.
export function weapon(kind){
 let p=group(),smg=kind==='assault',launcher=kind==='rocket',tank=kind==='tank',walnut=0x814324,steel=0x41454a,rim=0x64696b;
 let tube=(x,y,z,r,l,c=steel)=>cyl(p,x,y,z,r,l,c,'steel',20,1,PI/2);
 if(tank){
  tube(0,0,-1.76,.148,3.17,olive);tube(0,0,-3.27,.173,.281,metal);
  for(let j of [-.72,-.77,-2.36])tube(0,0,j,.15,.032,metal);
  box(p,0,-.43,-.8,4,.362,1.1,olive,'steel');return bake(p,false)
 }
 if(launcher){
  tube(.079,-.024,-.52,.085,1.16,0x535941);tube(.079,-.024,-1.074,.097,.102,iron);
  for(let z of [-.21,-.51,-.88])tube(.079,-.024,z,.094,.031,0x383a31);
  box(p,-.017,-.011,-.54,.085,.042,.05,metal,'steel');
  for(let k of [-1,1])box(p,k*.036,.05,-.55,.005,.112,.013,iron);
  for(let h of [.023,.047,.071,.095])box(p,0,h,-.55,.078,.003,.009,rim)
 }else{
  if(!smg){
   box(p,0,-.043,-.49,.074,.077,.614,walnut,'wood');
   ell(p,0,-.037,-.475,.093,.089,.79,walnut,'wood');
   tube(0,-.01,-.857,.012,.223);tube(0,-.03,-.833,.01,.178);
   for(let z of [-.496,-.776]){box(p,0,-.031,z,.08,.072,.024,steel,'steel');tube(0,-.006,z,.032,.025)}
   cyl(p,0,-.011,-.678,.028,.326,walnut,'wood',18,1,PI/2);
   ell(p,0,-.082,-.121,.106,.158,.32,walnut,'wood',-.38)
  }else{
   tube(0,-.012,-.67,.016,.37,iron);tube(0,-.012,-.831,.022,.082);
   for(let i=0;i<18;i++)tube(0,-.012,-.511-i*.009,.022,.005,metal);
   box(p,0,-.09,-.405,.052,.21,.078,iron,'steel',-.09);
   box(p,0,-.068,-.584,.068,.071,.258,walnut,'wood');ell(p,0,-.071,-.546,.08,.083,.254,walnut,'wood');
  }
  box(p,0,-.016,-.337,.076,.065,.334,steel,'steel');
  box(p,0,.011,-.308,.066,.023,.214,iron,'steel');
  for(let k of [-1,1]){
   box(p,.035*k,.016,-.319,.009,.011,.296,rim,'steel');
   box(p,.043*k,-.026,-.28,.006,.025,.161,iron,'steel');
   for(let z of [-.205,-.253,-.384])cyl(p,k*.047,-.029,z,.005,.009,rim,'steel',9,1,0,PI/2)
  }
  box(p,0,.021,-.365,.044,.008,.098,coal);tube(0,.018,-.33,.016,.087,rim);
  cyl(p,.061,.006,-.368,.009,.049,iron,'steel',12,1,0,PI/2);
  cyl(p,.085,.006,-.368,.014,.019,steel,'steel',16,1,0,PI/2);
  let front=smg?-.786:-.914;
  box(p,0,.021,front,.008,.061,.012,iron,'steel');
  for(let k of [-1,1]){
   box(p,k*.022,.017,front,.006,.069,.02,steel,'steel',0,0,-k*.16);
   box(p,k*.028,.031,-.256,.009,.05,.049,steel,'steel');
   cyl(p,k*.037,.024,-.253,.023,.012,iron,'steel',24,1,0,PI/2);
   for(let i=0;i<12;i++)box(p,k*.042,.024+.0214*Math.cos(i*PI/6),-.253+.0214*Math.sin(i*PI/6),.014,.003,.004,rim,'steel',i*PI/6);
  }
  tube(0,.019,-.254,.012,.047);
  let ring=new T.Mesh(new T.TorusGeometry(.014,.0038,8,32));ring.position.set(0,.052,-.247);ring.userData={tint:iron,kind:'steel'};p.add(ring);
  box(p,0,.047,front,.005,.009,.009,0xb09f76)
 }
 let sleeve=0x706746;
 bar(p,V(-.26,-.298,-.048),V(-.057,-.139,-.513),.087,sleeve,'cloth',14,.73);
 bar(p,V(-.092,-.155,-.447),V(-.064,-.136,-.512),.069,0x72694d,'cloth',16,.8);
 ell(p,-.039,-.106,-.539,.134,.129,.151,0x553826,'wood',-.41);
 for(let j=0;j<4;j++){
  bar(p,V(.011,-.111,-.598+j*.025),V(.048,-.069,-.6+j*.025),.017,0x704c31,'body',9,.89);
  ell(p,.048,-.067,-.603+j*.025,.034,.05,.033,0x5e402c)
 }
 bar(p,V(-.064,-.07,-.482),V(-.051,-.026,-.558),.019,0x634327);
 ell(p,.053,-.134,-.181,.114,.164,.169,0x4b3526);
 return bake(p,false)
}
