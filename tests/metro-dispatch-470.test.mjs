import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatchStatus} from '../src/metro-dispatch.js';
import {fresh,validate} from '../src/game.js';
import {newMetro,metroTick,metroReport,setMetroRealtime,trainPose,metroIssues} from '../src/metro.js';
import {STATIONS} from '../src/metro-layout.js';
function boundary(seats,count,wait,extra=[]){const manifest=Array.from({length:count},(_,i)=>'RES_'+i);const t={id:'t',manifest:[...manifest,...extra.map(j=>j.owner)],waitStartedAt:1430};const journeys=[...manifest.map(owner=>({owner,trainId:'t',stage:'aboard'})),...extra];return dispatchStatus(t,journeys,1430+wait,seats);}
test('strict 60% boundary uses completed unique NPCs and actual seats',()=>{
 for(const [seat,count,expected] of [[100,59,false],[100,60,false],[100,61,true],[60,36,false],[60,37,true],[101,60,false],[101,61,true]])assert.equal(boundary(seat,count,19).loadReady,expected);
 const p=boundary(100,35,19,[{owner:'player',trainId:'t',stage:'aboard'},{owner:'boarding',trainId:'t',stage:'boarding'}]);assert.equal(p.onboardNpcCount,35);assert(!p.eligible);
 assert(!boundary(0,20,19).loadReady);assert.equal(boundary(0,20,19).configError,'INVALID_SEAT_CAPACITY');
 for(const count of [0,35,60]){assert(!boundary(100,count,19+59/60).eligible);assert(boundary(100,count,20).timeReady);}
 assert(boundary(100,61,10).eligible);assert(!boundary(100,59,10).eligible);assert(boundary(100,59,20).eligible);
});
function stopped(at=1430){const s=fresh('Dispatch',undefined,at);s.metro=newMetro(at);metroTick(s);const t=s.metro.fleet[0];Object.assign(t,{phase:'dwelling',s:STATIONS[0].platforms[0].stop,target:0,doors:1,until:0,waitStartedAt:at,visit:1,trip:1});s.metro.nextDeparture=at+9999;return s;}
test('midnight, pause and reload preserve wait; old timetable cannot bypass gate',()=>{
 let s=stopped();setMetroRealtime(s);
 s.minutes=1449;metroTick(s,1449,.5);assert.equal(s.metro.fleet[0].phase,'dwelling');assert.equal(metroReport(s.metro).fleet[0].dispatch.elapsedGameMinutes,19);
 s=validate(JSON.parse(JSON.stringify(s)));assert(s);const start=s.metro.fleet[0].waitStartedAt;
 metroTick(s,1449,0);assert.equal(s.metro.fleet[0].waitStartedAt,start);assert.equal(s.metro.fleet[0].phase,'dwelling');
 s.minutes=1450;metroTick(s,1450,.5);assert.equal(s.metro.fleet[0].phase,'closing');
});
test('safety incident holds an eligible train and departure commits only once after clear',()=>{
 const s=stopped(350);s.metro.incident={until:390,reason:'test'};
 for(let i=0;i<25;i++){s.minutes++;metroTick(s);}
 assert.equal(s.metro.fleet[0].phase,'dwelling');assert.equal(s.metro.fleet[0].s,STATIONS[0].platforms[0].stop);
 s.metro.incident=null;for(let i=0;i<5;i++){s.minutes++;metroTick(s);}
 const events=s.metro.history.filter(e=>e.kind==='departure');assert.equal(events.length,1);assert.equal(events[0].note.reason,'WAIT_20');assert.deepEqual(metroIssues(s.metro),[]);
});
test('movement is independent of 24/30/45/60 FPS and game clock rate',()=>{
 const rows=[];
 for(const fps of [24,30,45,60])for(const scale of [1,16]){
  const s=stopped(350),t=s.metro.fleet[0];Object.assign(t,{phase:'running',doors:0,target:1,speed:0});setMetroRealtime(s);const origin=t.s;
  for(let frame=0;frame<fps*8;frame++){const minute=350+(frame+1)/fps*scale;s.minutes=Math.floor(minute);metroTick(s,minute,1/fps);}
  rows.push(t.s-origin);assert(t.speed<=2.1);const before=structuredClone(t);for(let i=0;i<20;i++)trainPose(t,s.metro,.8);assert.deepEqual(t,before);
 }
 assert(Math.max(...rows)-Math.min(...rows)<1e-7,JSON.stringify(rows));
});
