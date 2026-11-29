import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {newMetro,metroTick,metroResidents,metroIssues,buyMetroTicket,enterMetro} from '../src/metro.js';
import {undergroundEngine,undergroundTick,undergroundCall} from '../src/underground.js';
import {regionalRoster,regionalResident} from '../src/regional-population.js';
import {transitNetwork,metroRoutePreview} from '../src/transit-network.js';
import {STATIONS} from '../src/metro-layout.js';
test('existing M1 and M2 citizens walk from home, board actual trains, alight and return without double occupancy',()=>{
 let s=fresh('Real passengers',undefined,399);s.metro=newMetro(399);s.underground=undergroundEngine.newMetro(399);
 const stages={M1:new Set(),M2:new Set()},ids=new Set(),known=new Set(regionalRoster().map(n=>n.id));let aboardReload=false;
 for(let minute=0;minute<3300;minute++){
  s.minutes++;metroTick(s);undergroundTick(s);
  const active=[];
  for(const [line,m,engine] of [['M1',s.metro,{metroIssues}],['M2',s.underground,undergroundEngine]]){
   assert.deepEqual(engine.metroIssues(m),[]);
   for(const n of [m.npc,...m.npcs||[]].filter(Boolean)){
    assert(known.has(n.id));active.push(n.id);ids.add(n.id);stages[line].add(n.journey?.stage||n.stage);
    if(n.journey?.stage==='aboard'){
     assert.equal(m.fleet.filter(t=>t.manifest.includes(n.id)).length,1);
     assert.equal(regionalResident(regionalRoster().find(p=>p.id===n.id),s.minutes).place,null);
     if(!aboardReload){const copy=validate(JSON.parse(JSON.stringify(s)));assert(copy);assert.deepEqual(copy.metro,JSON.parse(JSON.stringify(s.metro)));s=copy;aboardReload=true;}
    }
   }
  }
  assert.equal(active.length,new Set(active).size);
  const tickets=[s.metro,s.underground].flatMap(m=>[m,...[m.npc,...m.npcs||[]].filter(Boolean)]).map(p=>p.ticket?.id).filter(Boolean);assert.equal(tickets.length,new Set(tickets).size);
 }
 assert.equal(ids.size,8);assert(aboardReload);
 for(const line of ['M1','M2'])for(const stage of ['from-home','entering','waiting','boarding','aboard','alighting','exiting','working','home'])assert(stages[line].has(stage),line+':'+stage);
 assert(s.metro.boarded>0&&s.underground.boarded>0);
 const rows=[...metroResidents(s),...undergroundCall(s,'metroResidents')];assert.equal(new Set(rows.map(n=>n.id)).size,rows.length);
});
test('read-through network preserves train IDs and preview has valid paths and separately priced legs',()=>{
 const s=fresh('Network',undefined,400);s.metro=newMetro(400);s.underground=undergroundEngine.newMetro(400);s.pos={...STATIONS[0].entry};
 const before=JSON.stringify(s),network=transitNetwork(s);
 assert.equal(network.vehicles.filter(v=>v.mode==='M1').length,4);assert(network.stops.some(p=>p.id==='M2-S03'&&p.mode==='metro-underground'));
 const preview=metroRoutePreview(s,STATIONS[7].entry);assert(preview.options.length>0);
 for(const option of preview.options){assert.equal(option.fare,option.legs.reduce((n,l)=>n+l.fare,0));assert(option.legs[0].path.length>0);assert(option.minutes>0);}
 assert.equal(JSON.stringify(s),before,'Preview cannot debit wallet or move actors');
 s.minutes=40;assert.equal(metroRoutePreview(s,STATIONS[7].entry).reason,'METRO_CLOSED');
});

test('save rejects invalid added citizen stage, negative fare spending and cross-owned journeys',()=>{
 const s=fresh('Save identity',undefined,400);s.metro=newMetro(400);s.minutes=401;metroTick(s);assert(s.metro.npcs.length>0);assert(validate(JSON.parse(JSON.stringify(s))));
 for(const change of [n=>n.stage='warp',n=>n.transportSpent=-1,n=>n.journey={owner:'player',stage:'entering',since:s.metro.second,origin:STATIONS[0].id,destination:STATIONS[1].id,dir:1,trainId:null}]){
  const bad=JSON.parse(JSON.stringify(s));change(bad.metro.npcs[0]);assert.equal(validate(bad),null);
 }
});

test('player cannot enter M1 and M2 simultaneously even at their shared entrance',()=>{
 const s=fresh('One location',undefined,400);s.metro=newMetro(400);s.underground=undergroundEngine.newMetro(400);s.pos={...STATIONS[1].entry};
 assert(buyMetroTicket(s,STATIONS[1].id,STATIONS[7].id));assert(enterMetro(s));
 assert.equal(undergroundCall(s,'buyMetroTicket','M2-S03','M2-S06'),false);assert.equal(s.underground.journey,null);
});

test('actual V4.6.0 moving save loads both old speed profiles without resetting position, identity or wallet',async()=>{
 const {readFile}=await import('node:fs/promises');const raw=JSON.parse(await readFile(new URL('./fixtures/save-v460-rail-running.json',import.meta.url),'utf8'));
 const cash=raw.cash,at=raw.minutes,origins=[raw.metro,raw.underground].map(m=>m.fleet.map(t=>({id:t.id,s:t.s})));
 assert.equal(raw.metro.fleet[0].speed,2.8);assert.equal(raw.underground.fleet[0].speed,2.8);
 const s=validate(raw);assert(s);assert.equal(s.cash,cash);assert.equal(s.minutes,at);
 assert.deepEqual([s.metro,s.underground].map(m=>m.fleet.map(t=>({id:t.id,s:t.s}))),origins);
 s.minutes++;metroTick(s);undergroundTick(s);assert(s.metro.fleet[0].speed<=2.1);assert(s.underground.fleet[0].speed<=2.1);assert.equal(s.cash,cash);assert(validate(JSON.parse(JSON.stringify(s))));
 for(const [i,m] of [s.metro,s.underground].entries())for(const [j,t] of m.fleet.entries()){assert.equal(t.id,origins[i][j].id);assert(Math.abs(t.s-origins[i][j].s)<=2.1);}
});
