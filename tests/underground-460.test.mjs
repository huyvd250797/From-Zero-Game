import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validate} from '../src/game.js';
import {newMetro} from '../src/metro.js';
import {undergroundEngine,undergroundCall,undergroundTick} from '../src/underground.js';
import {STATIONS,RAIL,railPose} from '../src/underground-layout.js';
import {spaces,spacesAt,heightOverlaps} from '../src/world-spaces.js';
test('M2 uses the shared engine and preserves M1 state during an end to end paid trip',()=>{
 const s=fresh('M2 QA',undefined,350);s.metro=newMetro(s.minutes);const old=structuredClone(s.metro);
 s.underground=undergroundEngine.newMetro(s.minutes);s.pos={...STATIONS[0].entry};const cash=s.cash;
 assert(undergroundCall(s,'buyMetroTicket',STATIONS[0].id,STATIONS[5].id));
 assert(!undergroundCall(s,'buyMetroTicket',STATIONS[0].id,STATIONS[5].id));
 assert(undergroundCall(s,'enterMetro'));
 for(let i=0;i<900;i++){s.minutes++;undergroundTick(s);assert.deepEqual(undergroundEngine.metroIssues(s.underground),[]);assert(validate(s));}
 assert.equal(s.underground.journey,null);assert.deepEqual(s.pos,STATIONS[5].entry);
 assert.equal(s.cash,cash-13000);assert.deepEqual(s.metro,old);
});
test('space lookup requires Y and rail endpoints are continuous',()=>{
 assert.equal(spaces.length,12);assert.equal(spacesAt({x:144,y:0,z:96}).length,0);
 assert.equal(spacesAt({x:144,y:-5,z:96})[0].floor,'B1');
 assert(!heightOverlaps({minY:0,maxY:2},{minY:-12,maxY:-9}));
 const a=railPose(0),b=railPose(RAIL.length-.0001);assert(Math.hypot(a.x-b.x,a.z-b.z)<.001);
});
