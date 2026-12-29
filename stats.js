// A browser reports only its own measurements. The room supplies the identity
// and keeps samples in memory for the current match only.
const reading=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:null;
export function recordStats(player,message,epoch,now){
 if(message.epoch!==epoch||player.perf?.epoch===epoch&&now-player.perf.at<500)return;
 const fps=reading(message.fps,1000);
 if(fps===null)return;
 player.perf={epoch,at:now,ping:reading(message.ping,60000),fps}
}
export function playerStats(players,epoch,now){
 const rows=[];
 for(const {id,perf} of players){
  if(perf?.epoch===epoch&&now-perf.at<4000)rows.push({id,ping:perf.ping,fps:perf.fps})
 }
 return rows
}
