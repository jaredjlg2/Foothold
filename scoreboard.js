import {posts,colors,relativeSide} from './six.js';
// Both teams use world-side IDs here, even for a North player's mirrored HUD.
const safe=name=>String(name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const other=[['assists','Assists'],['losses','Losses'],['damage','Damage'],['caps','Caps'],['trained','Trained'],['built','Built']];
const header='<thead><tr><th rowspan="2" scope="col">Commander</th><th rowspan="2" scope="col" data-stat="score">Score</th>'+
 '<th class="killGroup" colspan="3" scope="colgroup">Kills</th>'+
 other.map(([,label])=>'<th rowspan="2" scope="col">'+label+'</th>').join('')+
 '</tr><tr><th scope="col" data-stat="direct">1st person</th><th scope="col" data-stat="troops">Troops</th><th scope="col" data-stat="kills">Total</th></tr></thead>';
const cell=(key,value)=>'<td data-stat="'+key+'">'+value+'</td>';
const troopKills=r=>r.kills-r.direct;
export function scoreMarkup(report,id,side,final=false){
 if(!report)return '<div class="scoreNote">Waiting for the first match update…</div>';
 const ffa=report.teams.length===6;
 const mine=r=>r.id===id&&!r.left&&!r.ai;
 const me=report.players.find(mine);
 const high=Math.max(0,...report.players.map(r=>r.score));
 function team(k){
  const t=report.teams[k],home=k===side;
  const players=report.players.filter(r=>ffa||r.side===k).sort((a,b)=>b.score-a.score||a.id-b.id);
  const row=r=>{
   const out=ffa&&report.teams[r.side].out;
   const tag=out?'OUT':r.left?'LEFT':r.ai?'AI':mine(r)?'YOU':'P'+r.id;
   const star=final&&high>0&&r.score===high?'<i title="Top score">★</i>':'';
   const extra=ffa?'<small style="color:'+colors[relativeSide(r.side,side,6)]+'">'+posts[r.side]+' · '+(report.teams[r.side].tickets??0)+' VP</small>':'';
   return '<tr class="'+(mine(r)?'mine':out||r.left?'gone':'')+'"><th scope="row"><span>'+tag+'</span><b>'+safe(r.name)+'</b>'+star+extra+'</th>'+
    cell('score',r.score)+cell('direct',r.direct)+cell('troops',troopKills(r))+cell('kills',r.kills)+
    other.map(([key])=>cell(key,r[key])).join('')+'</tr>'
  };
  if(ffa)return '<section class="scoreTeam home"><header><strong>COMMANDER STANDINGS</strong><span>Free-for-all · '+report.teams.filter(t=>!t.out).length+' '+(report.teams.filter(t=>!t.out).length===1?'HQ':'HQs')+' standing</span></header><table>'+header+'<tbody>'+players.map(row).join('')+'</tbody></table></section>';
  return '<section class="scoreTeam '+(home?'home':'away')+'">'+
   '<header><strong>'+(k?'NORTH':'SOUTH')+'</strong>'+(home?'<small>YOUR TEAM</small>':'')+
   '<span>'+(t.tickets??0)+' VP &nbsp; · &nbsp; '+t.held+'/3 held &nbsp; · &nbsp; '+t.caps+' captures &nbsp; · &nbsp; '+t.kills+' kills &nbsp; · &nbsp; '+t.losses+' lost</span></header>'+
   '<table>'+header+
   '<tbody>'+players.map(row).join('')+'</tbody></table></section>'
 }
 const personal=me?'<div class="scorePersonal"><strong>YOUR RECORD</strong><span><b>'+me.direct+'</b> first-person kills</span><span><b>'+troopKills(me)+'</b> troop kills</span><span><b>'+me.deaths+'</b> personal deaths</span></div>':'';
 return team(side)+(ffa?'':team(1-side))+personal+
  '<div class="scoreNote">Points &nbsp; +10 per kill &nbsp; · &nbsp; +5 assist &nbsp; · &nbsp; +1 per 10 damage &nbsp; · &nbsp; +25 capture &nbsp; · &nbsp; +5 trained &nbsp; · &nbsp; +10 built</div>'
}
