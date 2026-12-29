// Ordered WebSockets deliver all frames or disconnect. Each side has its own
// baseline, built after snapshot() has filtered orders and team-only events.
// Keep transient combat effects and input acknowledgments in every packet.
export class UnitStream{
 reset(){this.last=this.players=this.baseKey=this.bases=null;this.age=0}
 encode(frame){
  const rows=frame.men,prev=this.last;
  // Queues may change in place. Compare the serialized bases, never references.
  const baseKey=JSON.stringify(frame.bases),sameBases=baseKey===this.baseKey;
  const previous=this.players;
  this.baseKey=baseKey;this.players=frame.players;this.last=rows;
  if(!prev||frame.over||this.age>=29||rows.length!==prev.length||
     rows.some((row,i)=>row[0]!==prev[i][0]||row.length!==prev[i].length)){
   this.age=0;return frame
  }
  const changes=[];
  for(let i=0;i<rows.length;i++){
   const row=rows[i],old=prev[i];
   let edit;
   for(let j=1;j<row.length;j++){
    const v=row[j];
    // Jump paths and order objects can be edited in place by the simulation.
    if(v===old[j]&&(v===null||typeof v!=='object'))continue;
    // Packets contain immutable copies of queued destinations. A route that
    // has not changed should not be resent at every simulation update.
    if(Array.isArray(v)&&Array.isArray(old[j])&&JSON.stringify(v)===JSON.stringify(old[j]))continue;
    if(!edit){edit=[i];changes.push(edit)}
    edit.push(j,v)
   }
  }
  this.age++;
  const packet={...frame,men:undefined,changes};
  if(sameBases)delete packet.bases;
  // Keep acknowledgments on every update. Only repeat the roster when
  // someone switches units, joins, leaves or has active squad orders.
  if(previous.length===frame.players.length&&frame.players.every((p,i)=>{
   const q=previous[i];
   return !p.order&&!q.order&&p.id===q.id&&p.side===q.side&&p.unit===q.unit&&p.rev===q.rev
  })){
   packet.acks=frame.players.map(p=>p.ack);delete packet.players
  }
  return packet
 }
 decode(data){
  if(data.men){this.last=data.men;this.players=data.players;this.bases=data.bases;return data}
  if(!this.last||!Array.isArray(data.changes))throw Error('No unit baseline');
  const rows=this.last.slice();
  for(const edit of data.changes){
   const i=edit[0],row=rows[i]=rows[i].slice();
   for(let j=1;j<edit.length;j+=2)row[edit[j]]=edit[j+1]
  }
  if(data.acks){
   data.players=this.players.map((p,i)=>p.ack===data.acks[i]?p:{...p,ack:data.acks[i]});
   delete data.acks
  }
  if(!data.bases)data.bases=this.bases;
  this.last=rows;this.bases=data.bases;this.players=data.players;
  data.men=rows;delete data.changes;
  return data
 }
}
