import {Match} from './match.js';
import {Scorebook} from './score.js';
import {create,rng,refresh} from './sim.js';
import {breach} from './ridge-physics.js';

export const GRACE=45000,INTERVAL=5000;
export const SAVE_KEY='battle-v1';

// Keep only changing state. Rebuild terrain, spatial indices and functions on
// recovery. One structured clone preserves orders, pilots and other shared refs.
export function saveMatch(game){
 const {s,...match}=game;
 const {scores,random,ground,biome,props,blocks,rooms,solids,sightBlocks,routeBlocks,
  defenseRooms,cells,grids,ruins,fragile,tankGates,roads,events,starts,rules,...state}=s;
 const {owners,hits,attacks,...book}=scores;
 const objects=[...s.men,...s.bases,...s.men.flatMap(u=>u.cargo||[]),...s.bases.flatMap(b=>b.queue)];
 const entries=(map,keys)=>keys.filter(k=>map.has(k)).map(k=>[k,map.get(k)]);
 return structuredClone({match,state,seed:random.state(),book,owners:entries(owners,objects),
  hits:entries(hits,objects),attacks:entries(attacks,[...s.shells,...s.rounds,...s.arty]),
  strengths:fragile.map(o=>o.strength)})
}
export function restoreMatch(save){
 const {match,state,seed,book,hits,owners,attacks,strengths}=structuredClone(save);
 const s=create(state.level,79,state.assistSide,state.versus,state.map,null,state.tanks);
 s.fragile.forEach((o,i)=>o.strength=strengths[i]);
 breach(s,state.breaches);
 Object.assign(s,state,{random:rng(seed),events:[],controlled:null});
 s.scores=Object.assign(new Scorebook(),book,{
  owners:new WeakMap(owners),hits:new WeakMap(hits),attacks:new WeakMap(attacks)
 });
 s.rooms=[];refresh(s);
 const game=Object.assign(Object.create(Match.prototype),match,{s});
 for(const p of game.players.values())stopInput(p);
 return game
}
export function stopInput(p){
 if(!p)return;
 p.keys.clear();p.ack=0;
 Object.assign(p.hands,{trigger:0,held:false,aim:false,frag:false,run:false})
}
// Do not log messages, client payloads, callsigns, invitations or resume secrets.
export function diagnostic(room,phase,error){
 const s=room.game?.s;
 const frames=String(error?.stack||'').split('\n').slice(1).filter(line=>/^\s*at /.test(line))
  .map(line=>line.replace(/https?:\/\/\S+/g,'[url]').trim().slice(0,140)).slice(0,8);
 return {event:'foothold.room.error',phase,incident:room.incident,map:room.map,
  time:Math.floor(s?.t||0),units:s?.men.length,players:room.seats.size,
  kind:error?.name||'Error',frames}
}
