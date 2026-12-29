// Compare 12 s openings with a stationary, silent human leader and the real AI.
// Seeds 1–10, Regular. Every run gets fresh map state and an identical initial aim.
import {create,tick} from '../sim.js';
import {issue,markAt} from '../squad.js';
import {forwardStart} from '../combat.js';
let rows=[];
for(let order of ['none','hold','left','right','suppress','cover','focus','follow','move']){
 let row={order,lost:0,kills:0,xp:0,leaderSurvived:0};
 for(let seed=1;seed<=10;seed++){
  let s=create(1,seed),u=s.controlled=forwardStart(s);
  if(order!=='none')issue(s,order,markAt(s,u.angle,u.pitch));
  for(let j=0;j<480;j++){tick(s,.025);s.events.length=0}
  row.lost+=s.sides[0].lost;row.kills+=s.sides[0].kills;
  row.xp+=s.lead.xp;row.leaderSurvived+=Number(u.hp>0)
 }
 rows.push(row)
}
console.table(rows);
