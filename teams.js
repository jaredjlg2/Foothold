// Room membership lives on the Worker. Players can move themselves before launch.
export const teamNames=['South','North'];
export const size=4;
export const botNames=['Kestrel','Rook','Lynx','Falcon','Hound','Wolf','Hawk','Swift'];
export const onSide=(list,k)=>list.filter(p=>p.side===k);
const valid=k=>k===0||k===1;
export class Teams {
 constructor(){
  this.people=new Map();this.bots=[];this.limit=size;
  this.addAI(1,true)
 }
 get humans(){return [...this.people.values()]}
 get all(){return this.humans.concat(this.bots)}
 count(k){return onSide(this.all,k).length}
 get ffa(){return this.limit===1}
 get capacity(){return this.ffa?6:this.limit*2}
 freeForAll(enable){
  if(enable===this.ffa)return true;
  if(enable&&this.people.size>6)return false;
  this.limit=enable?1:size;this.bots=[];
  this.humans.forEach((p,i)=>p.side=enable?i:i%2);
  if(enable)this.spread();
  if(!enable&&this.people.size===1)this.addAI(1,true);
  return true
 }
 // Spread smaller human groups before launch. Leave host-placed bots at their posts.
 spread(){
  if(!this.ffa||this.bots.length)return;
  const layout=[[],[0],[0,3],[0,2,4],[0,3,1,4],[0,3,1,4,2],[0,3,1,4,2,5]][this.people.size];
  this.humans.forEach((player,i)=>player.side=layout[i])
 }
 get versus(){return this.ffa||[0,1].every(k=>this.humans.some(p=>p.side===k))}
 get trios(){return this.limit===3}
 get ready(){return this.ffa?this.all.length>=2:this.trios?this.count(0)===3&&this.count(1)===3:!!(this.count(0)&&this.count(1))}
 get open(){return this.capacity-this.all.length+this.bots.filter(b=>b.fill).length}
 vacancy(side,playing=false){
  return this.count(side)<this.limit||(!playing&&this.bots.some(b=>b.fill&&b.side===side))
 }
 preset(enabled){
  if(enabled===this.trios||enabled&&this.people.size>6)return false;
  this.limit=enabled?3:size;
  if(!enabled){this.bots=this.bots.filter(b=>!b.fill);return true}
  // Preserve the existing picks when possible. Move the latest arrivals
  // first when the lobby started in co-op or has a four-person team.
  this.bots=[];
  for(const k of [0,1]){
   const group=onSide(this.humans,k);
   while(group.length>Math.ceil(this.people.size/2))group.pop().side=1-k
  }
  return true
 }
 addAI(side,automatic=false,fill=false){
  if((this.ffa?!Number.isInteger(side)||side<0||side>=6:!valid(side))||this.count(side)>=this.limit)return false;
  let slot=botNames.findIndex((_,i)=>!this.bots.some(b=>b.id===9+i));
  if(slot<0)return false;
  if(!automatic)this.bots.forEach(b=>b.automatic=false);
  this.bots.push({id:slot+9,side,name:botNames[slot],automatic,fill});return true
 }
 place(p,side){
  if((!this.ffa&&!valid(side))||!this.vacancy(side))return false;
  if(this.count(side)===this.limit){
   const i=this.bots.findIndex(b=>b.side===side&&b.fill);
   if(this.people.has(p.id))this.bots[i].side=p.side;
   else this.bots.splice(i,1)
  }
  this.bots=this.bots.filter(b=>!b.automatic||b.side!==side);
  p.side=side;this.people.set(p.id,p);return true
 }
 join(p,game){
  if(this.ffa){
   if(game)return false;
   const side=[0,1,2,3,4,5].find(i=>this.vacancy(i));
   if(side===undefined||!this.place(p,side))return false;
   this.spread();return true
  }
  let allowed=[0,1].filter(k=>this.vacancy(k,!!game)&&(!game||game.humanTeams.includes(k)));
  if(!allowed.length)return false;
  if(this.trios)allowed.sort((a,b)=>onSide(this.humans,a).length-onSide(this.humans,b).length||this.count(a)-this.count(b));
  else if(this.versus||game?.humanTeams.length===2)allowed.sort((a,b)=>this.count(a)-this.count(b));
  else if(this.humans[0]?.side===1)allowed.reverse();
  return this.place(p,allowed[0])
 }
 edit(id,host,m){
  if(this.ffa){
   if(id!==host)return false;
   if(m.op==='fill'&&this.all.length<6){
    for(let k=0;k<6;k++)if(!this.count(k))this.addAI(k,false,true);
    return true
   }
   if(!['removeAI','swap','addAI'].includes(m.op))return false
  }
  if(m.op==='team'){
   const p=this.people.get(m.id??id);
   if(!p||(p.id!==id&&id!==host)||!valid(m.side)||p.side===m.side)return false;
   return this.place(p,m.side)
  }
  if(id!==host)return false;
  if(m.op==='trios'&&typeof m.enabled==='boolean')return this.preset(m.enabled);
  if(m.op==='fill'&&this.trios&&this.all.length<6){
   for(const k of [0,1])while(this.count(k)<this.limit)if(!this.addAI(k,false,true))return false;
   return true
  }
  if(m.op==='swap'){
   let a=this.all.find(p=>p.id===m.a),b=this.all.find(p=>p.id===m.b);
   if(!a||!b||a.side===b.side)return false;
   [a.side,b.side]=[b.side,a.side];this.bots.forEach(p=>p.automatic=false);
   return true
  }
  if(m.op==='addAI')return this.addAI(m.side);
  if(m.op==='removeAI'&&this.bots.some(b=>b.id===m.id)){
   this.bots=this.bots.filter(b=>b.id!==m.id);this.spread();return true
  }
  if(m.op==='split'&&this.people.size>1){
   this.bots=[];this.humans.forEach((p,i)=>p.side=i%2);return true
  }
  if(m.op==='coop'&&this.people.size<=size){
   this.limit=size;this.bots=[];this.humans.forEach(p=>p.side=0);return this.addAI(1,true)
  }
  return false
 }
}
