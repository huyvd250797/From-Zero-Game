import assert from 'node:assert/strict';
import {starterScenario} from './simulate-balance.mjs';
import {validate} from '../src/game.js';
import {roadRoute} from '../src/transport.js';
import {advanceRoute} from '../src/navigation.js';
import {regionalSites,regionalRoads,regionalDistricts,portals,inCore} from '../src/regional-world.js';
import {regionalRoster,regionalResident,residentEconomy,regionalJourneyCacheSize} from '../src/regional-population.js';
import {regionalRouteCacheSize} from '../src/regional-navigation.js';
import {spawn} from '../src/world.js';

for(const days of [30,365]){
 const started=performance.now(),state=starterScenario('DIF_NORMAL',days);
 assert(validate(state));
 let activeTrips=0;
 for(const person of regionalRoster()){
  const minute=days*1440+person.shift+.25;
  const dayBefore=residentEconomy(person,minute-1440),now=regionalResident(person,minute);
  assert.equal(now.id,person.id);
  if(!now.inside)activeTrips++;
  assert(Number.isFinite(now.cash)&&now.cash>=0);
  assert.equal(now.earned-dayBefore.earned,person.dayPay);
  assert.equal(now.spent-dayBefore.spent,person.daySpend);
 }
 console.log(JSON.stringify({days,minutes:state.minutes,cash:state.cash,regionalResidents:regionalRoster().length,
  activeTrips,journeyCache:regionalJourneyCacheSize(),routeCache:regionalRouteCacheSize(),ms:Math.round(performance.now()-started)}));
}
const landmarks=regionalSites.filter(p=>p.kind==='landmark'&&!p.planned);
const furthest=landmarks.sort((a,b)=>Math.hypot(b.x-spawn.x,b.z-spawn.z)-Math.hypot(a.x-spawn.x,a.z-spawn.z));
const locations=portals.map(gate=>furthest.find(p=>gate.vertical?
 gate.city.z<100?p.z<-280&&p.x<380:p.z>600&&p.x<380:
 gate.city.x<100?p.x<-280&&p.z>0&&p.z<384:p.x>480&&p.z>0&&p.z<384));
for(const site of locations){
 assert(site);
 const pos={...spawn},point={x:site.door[0],z:site.door[1]},route=roadRoute(pos,point,'VEH_CIVIC');
 assert(route?.path.length);
 const travel=advanceRoute(pos,route.path.slice(),2500,'VEH_CIVIC');
 assert(!travel.blocked&&!inCore(pos.x,pos.z));assert.deepEqual(pos,point);
 const back=roadRoute(pos,spawn,'VEH_CIVIC');
 assert(!advanceRoute(pos,back.path.slice(),2500,'VEH_CIVIC').blocked);assert.deepEqual(pos,spawn);
 console.log(JSON.stringify({roundTrip:site.name,outwardMetres:Math.round(travel.moved)}));
}
console.log(JSON.stringify({districts:regionalDistricts.length,roads:regionalRoads.length,sites:regionalSites.length}));
