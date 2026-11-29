import test from 'node:test';import assert from 'node:assert/strict';
import {climateAt,forecast,weatherSpeedFactor,weatherResident,weatherNeeds,wetLeisureDay,busWeatherFactor} from '../src/dynamic-climate.js';
import {MobileGovernor,mobileBudget,effectiveGraphics} from '../src/mobile-budget.js';
import {graphicsPrefs} from '../src/graphics.js';import {fresh,validate} from '../src/game.js';
import {busServices,busServiceForDay,scheduledBuses,nextDeparture,sampleLeg,reserveBusJourney,resetBusDemand} from '../src/mobility.js';
import {npcs,npcSchedule} from '../src/social.js';import {record} from '../src/master-data.js';
import {renderScale} from '../src/performance.js';
test('climate deterministic and forecast matches actual simulation',()=>{for(let d=0;d<366;d+=3)for(const w of forecast(d*1440+330,6)){assert.deepEqual(w,climateAt(w.minutes));assert(w.temperature>=15&&w.temperature<=40);assert(w.humidity>=40&&w.humidity<=99);assert(w.visibility>=0&&w.visibility<=100);}assert.equal(forecast(420).length,6);});
test('weather affects speed, pedestrians and outdoor needs but not protected occupants',()=>{assert(weatherSpeedFactor({rain:1,wetness:1,fog:.2})<.6);assert.equal(weatherSpeedFactor({}),1);const n={id:'npc',pos:{x:1,z:1}};assert(weatherResident(n,{rain:.6}).umbrella);assert(!weatherResident({...n,vehicleId:'VEH_CAR'},{rain:1}).umbrella);const s=fresh(),m=Array.from({length:1000},(_,i)=>i*30).find(i=>climateAt(i).rain>.65);const hygiene=s.hygiene;assert(!weatherNeeds(s,m,{vehicle:true}));assert.equal(s.hygiene,hygiene);weatherNeeds(s,m);assert.equal(s.hygiene,hygiene-1);assert(validate(s));});
test('forecast changes outdoor leisure plan on storm day',()=>{let changed=0;for(let d=1;d<40&&!changed;d++){if(!wetLeisureDay(d*1440))continue;const s=fresh();s.minutes=d*1440;for(const n of npcs){if(!['BTY_PARK','BTY_SPORT'].includes(record(n.leisure)?.type))continue;const rows=npcSchedule(n.id,s);if(rows.some(r=>r.label==='Ở gần nhà'&&r.start>600&&r.end<1440))changed++;}}assert(changed>0);});
test('storm timetable is slower and consistent between actual bus and stop schedule',()=>{const day=Array.from({length:40},(_,i)=>i).find(d=>busWeatherFactor(d)<1);assert(day>0);const s=busServices()[0],wet=busServiceForDay(s,day);assert(wet.duration>s.duration);const start=day*1440+360,l=wet.legs[0],dep=nextDeparture(s,1,start);assert.equal(dep.depart,start+wet.offsets[1]);resetBusDemand();reserveBusJourney({kind:'bus',start,legs:[{kind:'bus',line:s.id,dir:s.dir,trip:start,from:l.from,to:l.to}]},'player');const minute=start+l.duration/2,actor=scheduledBuses(minute).find(v=>v.line===s.id&&v.dir===s.dir&&v.trip===start);assert(actor);const sample=sampleLeg({...l,start,end:start+l.duration},minute);assert.deepEqual(actor.pos,sample.pos);assert(actor.speed<=30/3.6*.75+1e-6);});
test('mobile modes default safely, cap pixels, effects and FPS without overwriting prefs',()=>{const p=graphicsPrefs({quality:3,eco:true},true),e=effectiveGraphics(p);assert.equal(p.mobileMode,'balanced');assert.equal(e.quality,1);assert.equal(p.quality,3);assert(!e.effects.shadow&&!e.effects.bloom);for(const mode of ['cool','balanced','smooth'])for(let pressure=0;pressure<=2;pressure++){const b=mobileBudget(mode,pressure),scale=renderScale(430,932,Math.min(3,b.dpr),4096,b.pixels);assert(430*932*scale**2<=b.pixels+1e-6);assert(b.fps<=45);assert(b.ambient<=12);}});
test('sustained overload reduces budget; recovery uses hysteresis and ignores long suspended frames',()=>{const g=new MobileGovernor();for(let i=0;i<180;i++)g.sample(70,40,30);assert.equal(g.pressure,2);for(let i=0;i<100;i++)g.sample(2000,1,20);assert.equal(g.pressure,2);for(let i=0;i<300;i++)g.sample(50,3,20);assert.equal(g.pressure,1);for(let i=0;i<300;i++)g.sample(50,3,20);assert.equal(g.pressure,0);});

test('Ultra delivers the same full-quality renderer settings on mobile and desktop',()=>{
 const mobile=effectiveGraphics(graphicsPrefs({quality:3},true));
 const desktop=effectiveGraphics(graphicsPrefs({quality:3},false));
 assert.deepEqual(mobile,desktop);
 assert.equal(mobile.quality,3);
 assert.equal(mobile.adaptive,false);
 assert.equal(mobile.mobileMode,'desktop');
});
