import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../match.js';
import {army,grenade,create,tick,train,build,refresh} from '../sim.js';
import {Scorebook,points} from '../score.js';
import {scoreMarkup} from '../scoreboard.js';
const match=()=>new Match(1,false,[{id:1,side:0,name:'Able'},{id:2,side:0,name:'Baker'},{id:3,side:1,name:'Charlie'}],[]);
function run(m,t){for(let i=0;i<Math.ceil(t*30);i++)m.step(1/30)}
const stats=(m,id)=>m.s.scores.report(m.s).players.find(r=>r.id===id&&!r.left);
test('a thrown grenade stays with its player through takeover and counts only effective damage',()=>{
 const m=match(),s=m.s,[u]=army(s,0),[v]=army(s,1);
 s.props=[];refresh(s);
 Object.assign(u,{x:0,z:18});Object.assign(v,{x:0,z:0,hp:14});
 m.claim(m.players.get(1),u);m.claim(m.players.get(3),v);
 assert.ok(grenade(s,u,0,0));
 m.claim(m.players.get(1),null);m.claim(m.players.get(2),u);
 s.shells[0].left=.01;run(m,.03);
 assert.equal(stats(m,1).damage,14);assert.equal(stats(m,1).kills,1);
 assert.equal(stats(m,1).direct,1);assert.equal(stats(m,1).score,11);
 assert.equal(stats(m,2).kills,0);assert.equal(stats(m,3).deaths,1);assert.equal(stats(m,3).losses,1)
});
test('only recent assistants score, once each, and a reused seat starts fresh',()=>{
 const book=new Scorebook(),s={t:2};
 for(let i=1;i<=4;i++)book.join(i,0,'Player '+i);
 const victim={side:1,hp:10};
 const hit=(id,amount)=>book.damage(s,victim,{side:0,pilot:id},amount);
 hit(1,25);s.t=14;hit(2,12);hit(2,10);hit(3,14);
 victim.hp=0;hit(4,2);
 assert.deepEqual(book.rows.map(r=>r.assists),[0,1,1,0]);
 book.leave(4);book.join(4,1,'New pilot');
 assert.equal(book.rows[3].left,true);assert.equal(points(book.active.get(4)),0)
});
test('commanded troops get one capture per commander and their kills follow new orders',()=>{
 const m=match(),s=m.s,[a,b,c]=army(s,0),p=s.major[0];
 const order=(id,units)=>m.action(id,{op:'order',ids:units.map(u=>u.id),x:p.x,z:p.z});
 order(1,[a,b]);order(2,[c]);
 for(let [i,u] of [a,b,c].entries()){u.x=p.x+i;u.z=p.z}
 p.value=.999;run(m,.03);
 assert.equal(stats(m,1).caps,1);assert.equal(stats(m,2).caps,1);
 assert.equal(s.scores.captures[0],1);
 order(2,[b]);
 const [v]=army(s,1);s.shells.push({x:v.x,z:v.z,left:0,u:b});v.hp=1;
 run(m,.03);assert.ok(stats(m,2).kills>0);assert.equal(stats(m,2).direct,0);
 assert.equal(stats(m,1).kills,0)
});
test('completed units and buildings score for the buyer, rejected orders and queues do not',()=>{
 const m=match();
 m.action(1,{op:'train',kind:'rifle'});
 m.action(2,{op:'build',kind:'barracks',x:13,z:157});
 m.action(1,{op:'build',kind:'barracks',x:13,z:157});
 assert.equal(stats(m,1).score,0);assert.equal(stats(m,2).score,0);
 run(m,10);assert.equal(stats(m,1).trained,1);assert.equal(stats(m,2).built,1);
 assert.equal(stats(m,1).score,5);assert.equal(stats(m,2).score,10)
});
test('solo credit follows the whole army and restarts clear both teams',()=>{
 const s=create(0);s.aiBuy=s.aiOrders=Infinity;
 assert.ok(train(s,0,'rifle'));assert.ok(build(s,0,'barracks',13,157));
 for(let i=0;i<200;i++)tick(s,.05);
 assert.equal(s.scores.report(s).players[0].score,15);
 assert.deepEqual(create(0).scores.rows.map(points),[0,0])
});
test('the final standings escape callsigns, show North first for North and mark top score',()=>{
 const m=match(),s=m.s;const me=s.scores.active.get(3);
 me.name='<img src=x>';me.caps=1;
 const html=scoreMarkup(s.scores.report(s),3,1,true);
 assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img src=x&gt;'));
 assert.ok(html.indexOf('NORTH')<html.indexOf('SOUTH'));assert.ok(html.includes('★'));
 assert.equal((html.match(/class="mine"/g)||[]).length,1)
});
test('every commander has separate personal, troop and total kills on both boards, without double scoring',()=>{
 const m=match(),s=m.s,book=s.scores;
 function kill(by,side){book.damage(s,{side,hp:0},by,1)}
 const troop={side:0};book.assign(troop,1,0);
 kill({pilot:1,side:0},1);kill(troop,1);kill(troop,1);
 kill({pilot:2,side:0},1);kill({pilot:2,side:0},1);
 kill({side:1},0);
 const report=book.report(s);
 assert.equal(stats(m,1).score,30);
 for(const [id,side] of [[1,0],[3,1]])for(const final of [true,false]){
  const html=scoreMarkup(report,id,side,final);
  for(const [name,direct,troops] of [['Able',1,2],['Baker',2,0],['Charlie',0,1]]){
   const row=html.split('<b>'+name+'</b>')[1].split('</tr>')[0];
   assert.ok(row.includes('<td data-stat="direct">'+direct+'</td>'));
   assert.ok(row.includes('<td data-stat="troops">'+troops+'</td>'));
   assert.ok(row.includes('<td data-stat="kills">'+(direct+troops)+'</td>'))
  }
 }
});
