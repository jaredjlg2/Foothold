// The simulation owns attribution. No score or identity comes from a client action.
const blank=()=>({kills:0,direct:0,assists:0,losses:0,deaths:0,damage:0,caps:0,trained:0,built:0});
export const points=r=>10*r.kills+5*r.assists+25*r.caps+5*r.trained+10*r.built+Math.floor(r.damage/10);
export class Scorebook{
 constructor(solo=false){
  this.rows=[];this.active=new Map();
  this.owners=new WeakMap();this.attacks=new WeakMap();this.hits=new WeakMap();
  this.captures=[0,0];this.solo=solo;
  if(solo){this.join(1,0,'Commander');this.join(9,1,'Enemy command',true)}
 }
 join(id,side,name,ai=false){
  const row={id,side,name:name||(ai?'AI '+(id-8):'Player '+id),ai,left:false,...blank()};
  this.rows.push(row);this.active.set(id,row)
 }
 leave(id){
  const row=this.active.get(id);if(!row)return;
  row.left=true;this.active.delete(id)
 }
 lone(side){
  let result=null;
  for(const r of this.active.values())if(r.side===side){
   if(result)return null;
   result=r
  }
  return result
 }
 assign(obj,id,side){
  const owner=id?this.active.get(id):this.lone(side);
  if(owner&&owner.side===side)this.owners.set(obj,owner)
 }
 owner(u){
  if(!u)return null;
  if(this.solo)return this.active.get(u.side?9:1);
  const leader=u.pilot||u.task?.leader?.pilot||u.bot;
  if(leader)return this.active.get(leader);
  const order=this.owners.get(u);
  return order&&!order.left?order:this.lone(u.side)
 }
 launched(s,attack,u){
  // Save the attacker at release, including a grenade still in flight on takeover.
  this.attacks.set(attack,{row:this.owner(u),direct:!!u.pilot||s.controlled===u})
 }
 damage(s,v,by,amount,attack){
  const shot=attack&&this.attacks.get(attack);
  const r=shot?shot.row:this.owner(by);
  const direct=shot?shot.direct:!!by&&(!!by.pilot||s.controlled===by);
  if(r&&r.side!==v.side){
   r.damage+=amount;
   if(!v.building){
    let hits=this.hits.get(v);
    if(!hits)this.hits.set(v,hits=new Map());
    hits.set(r,s.t)
   }
  }
  if(v.hp>0||v.building)return;
  const loser=this.owner(v);
  if(loser){loser.losses++;if(v.pilot||v===s.controlled)loser.deaths++}
  if(r&&r.side!==v.side){r.kills++;if(direct)r.direct++}
  for(const [other,at] of this.hits.get(v)||[])if(other!==r&&s.t-at<=10)other.assists++;
  this.hits.delete(v)
 }
 capture(side,troops){
  this.captures[side]=(this.captures[side]??0)+1;
  const owners=new Set(troops.map(u=>this.owner(u)));
  for(const r of owners)if(r&&r.side===side)r.caps++
 }
 finish(work,unit){
  const r=this.owners.get(work);
  if(!r)return;
  if(unit){r.trained++;this.owners.set(unit,r)}
  else r.built++
 }
 report(s){
  return {
   teams:s.sides.map((side,k)=>({tickets:Math.ceil(side.tickets),kills:side.kills,losses:side.lost,caps:this.captures[k]??0,...(s.ffa?{out:!!side.out}:{}),held:s.major.filter(p=>p.owner===k).length})),
   players:this.rows.map(r=>({...r,score:points(r),damage:Math.floor(r.damage)}))
  }
 }
}
