import {rampLeg} from './underground-parking.js';
import {SCHOOLS} from './school-life-data.js';
import {sites, places, districts, nearestWalkable} from './world.js';
import {distance, routeLength} from './navigation.js';
import {busJourney, reserveBusJourney, sampleJourney} from './mobility.js';
import {roadRoute} from './transport.js';
import {config, record} from './master-data.js';
import {MOBILITY_COST, MOBILITY_SPEED} from './resident-mobility.js';
import {cityDistricts, cityYear, scheduledPopulation, MAX_DISTRICT_RESIDENTS} from './city-evolution.js';
import {quote} from './economy.js';
import {schedule as openingHours} from './life.js';
import {MINUTES_PER_DAY, personalVehicle, walkingLeg, reserveResidentParking,
  atPlace, appendLegs, commuteDuration,reserveChangedWorkParking} from './resident-itinerary.js';
import {dailyIncidentRestrictions, applyIncidentRestrictions} from './city-incident-access.js';
import {scheduleTrafficSignals} from './resident-signals.js';

const hash = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 0);
const house = b => ['BTY_HOUSE', 'BTY_ROOM', 'BTY_APARTMENT'].includes(b.type) || ['house', 'rowhouse'].includes(b.style);
const outdoor = b => ['BTY_PARK', 'BTY_SPORT', 'BTY_FARM'].includes(b.type);
const nearest = (rows, point) => [...rows].sort((a, b) => distance(a, point) - distance(b, point) || a.id.localeCompare(b.id));
const anchors = new WeakMap();
const budgets = {student: 65000, budget: 95000, middle: 170000, affluent: 360000};
const shops = places.filter(b => ['BTY_SHOP', 'BTY_MALL'].includes(b.type));
const foodStops = places.filter(b => ['BTY_CAFE', 'BTY_SHOP'].includes(b.type));
const jobs = places.filter(b => ['BTY_OFFICE', 'BTY_FACTORY', 'BTY_WAREHOUSE', 'BTY_SHOP',
  'BTY_BANK', 'BTY_CAFE', 'BTY_CLINIC', 'BTY_HOSPITAL', 'BTY_MALL', 'BTY_FARM'].includes(b.type));
const schools = SCHOOLS.map(s => places.find(b => b.id === s.id));
const leisure = places.filter(b => ['BTY_PARK', 'BTY_CAFE', 'BTY_SHOP', 'BTY_LIBRARY', 'BTY_MALL', 'BTY_SPORT'].includes(b.type));
let roster, cohortYear = -1, cohort = [];
const routes = new Map(), plans = new Map(), restrictedPlans = new WeakMap();

function anchor(building) {
  if (!anchors.has(building)) {
    const [x, z] = building.door || [building.x, building.z + building.d / 2 + 1.3];
    anchors.set(building, nearestWalkable(x, z));
  }
  return anchors.get(building);
}

export function residentCapacity(building) {
  return Math.max(4, Math.floor(building.w * building.d / (house(building) ? 10 : 5)));
}

function selectAssigned(preferred, choices, assignments) {
  const location = [preferred, ...choices].find(b => (assignments.get(b.id) || 0) < residentCapacity(b));
  if (!location) return preferred;
  assignments.set(location.id, (assignments.get(location.id) || 0) + 1);
  return location;
}

function buildRoster() {
  const homes = sites.filter(house), rows = [], homeAssignments = new Map(), jobAssignments = new Map();
  for (const district of districts) {
    const local = homes.filter(b => b.district === district.id);
    const center = {x: (district.minX + district.maxX) / 2, z: (district.minZ + district.maxZ) / 2};
    const nearby = nearest(homes, center);
    const pool = local.length ? local : nearby.slice(0, 6);
    for (let index = 0; index < MAX_DISTRICT_RESIDENTS; index++) {
      const id = `BG_${district.id}_${index}`, h = hash(id);
      const child = index === 15 ? rows.at(-1) : null;
      const home = selectAssigned(child?.home || pool[index % pool.length], [...pool, ...nearby], homeAssignments);
      const student = [0, 3, 6, 14, 19].includes(index), teacher = index === 4 || index === 17;
      const schoolIndex = (hash(district.id) + index) % schools.length;
      const school = schools[schoolIndex];
      const nearJobs = nearest(jobs, home);
      const job = student || teacher ? school : selectAssigned(nearJobs[h % 4], nearJobs, jobAssignments);
      const rest = nearest(leisure, home)[h % 3];
      const age = student ? [5, 8, 13, 16, 19, 21][schoolIndex] : 25 + h % 35;
      const wealth = student ? 'student' : index % 7 === 1 ? 'affluent' : index % 3 === 0 ? 'middle' : 'budget';
      const vehicle = index === 3 ? 'BUS' : index === 8 ? 'TAXI' : student && age < 11 ? 'walk'
        : wealth === 'affluent' ? ['VEH_K5', 'VEH_FORTUNER', 'VEH_VF8', 'VEH_VF7', 'VEH_LUX'][h % 5]
        : wealth === 'middle' ? ['VEH_CITY', 'VEH_VIOS', 'VEH_K3', 'VEH_CIVIC', 'VEH_VF6'][h % 5]
        : index % 4 === 2 ? 'VEH_BIKE' : student ? 'walk' : 'VEH_MOTO';
      const role = student ? 'Học sinh / sinh viên' : teacher ? 'Giáo viên' : 'Cư dân';
      const npc = {id, name: `${role} ${index + 1}`, gender: h % 2 ? 'female' : 'male', age,
        behavior: student ? 'study' : 'work', color: student ? '#e3e8ef' : teacher ? '#d4b9a2'
          : ['#8e9da7', '#b69b83', '#709e83', '#a58baa'][h % 4], wealth,
        occupation: student ? 'Học tập' : teacher ? 'Giảng dạy' : job.name};
      rows.push({id, district: district.id, index, npc, home, job, rest, vehicle, student, teacher,
        depart: student ? 420 + h % 75 : index === 9 ? 690 + h % 45 : index === 7 ? 540 + h % 90 : 420 + h % 105,
        end: student ? 840 + h % 120 : index === 9 ? 1170 + h % 60 : index === 7 ? 1080 + h % 90 : 960 + h % 120});
    }
  }
  for (const district of districts) {
    const child = rows.find(c => c.district === district.id && c.index === 14);
    const parent = rows.find(c => c.district === district.id && c.index === 15);
    if (child.npc.age >= 18 || child.home !== parent.home) continue;
    const go = cachedRoute(anchor(parent.job), anchor(child.job), 'walk');
    const back = cachedRoute(anchor(child.job), anchor(child.home), 'walk');
    if (!go || !back) continue;
    const parentHours = openingHours(parent.job.id);
    const schoolHours = openingHours(child.job.id);
    const meet = Math.min(child.end + 25, schoolHours?.closes || 1020);
    const parentEnd = Math.min(parent.end, parentHours?.closes || 1440, meet - go.duration);
    if (parentEnd < Math.max(parent.depart, parentHours?.opens || 0) + 60 || meet + back.duration >= 1440) continue;
    parent.pickup = {school: child.job, go, back, meet, parentEnd};
    child.pickup = {back, meet};
    child.vehicle = parent.vehicle = 'walk';
  }
  reserveResidentParking(rows.sort((a, b) => a.index - b.index || a.id.localeCompare(b.id)), anchor);
  return rows;
}

function cachedRoute(a, b, vehicle) {
  const key = `${a.x},${a.z}:${b.x},${b.z}:${vehicle}`;
  if (!routes.has(key)) {
    let leg;
    if (vehicle === 'walk') leg = walkingLeg(a, b);
    else {
      const route = roadRoute(a, b, vehicle);
      if (route && distance(route.target, b) < .01) {
        const length = routeLength(a, route.path);
        const speed = Math.min(MOBILITY_SPEED[vehicle] || 17, (route.speedLimit || 30) / 3.6);
        leg = {a, b, path: route.path, length, vehicle, duration: Math.max(.01, length * config.realSecondsPerMinute / speed)};
      }
    }
    routes.set(key, leg || null);
    if (routes.size > 5500) routes.delete(routes.keys().next().value);
  }
  return routes.get(key);
}

function commute(c, from, to, mode, reversed, off) {
  const a=anchor(from),b=anchor(to);
  if(mode==='TAXI'){const ride=cachedRoute(a,b,mode);if(ride)return [ride];}
  else if(c.parking && personalVehicle(mode) && mode===c.vehicle){
    const destination=off?'leisure':'work',start=c.parking[reversed?destination:'home'],end=c.parking[reversed?'home':destination];
    if(start&&end){const walk=cachedRoute(a,start.pos,'walk'),ride=cachedRoute(start.portal?.mouth||start.pos,end.portal?.mouth||end.pos,mode),finish=cachedRoute(end.pos,b,'walk');
      if(walk&&ride&&finish)return [{...walk,label:'Đi bộ lấy xe'},...(start.virtual?[rampLeg(start,mode,false)]:[]),ride,...(end.virtual?[rampLeg(end,mode,true)]:[]),{...finish,label:reversed?'Đi bộ về nhà':'Đã đỗ xe · Đi bộ vào công trình'}];}
  }
  const walk=cachedRoute(a,b,'walk');return walk?[walk]:null;
}

const stay = (place, start, end, label) => atPlace(place, anchor(place), start, end, label, !outdoor(place));
const stayHome = c => [stay(c.home, 0, MINUTES_PER_DAY, 'Ở nhà')];
const price = (time, id) => quote(time, record(id).price);
const supplies = ['ITM_RICE', 'ITM_EGG', 'ITM_VEG'];

function errand(c, rows, base, choices, start, end, visitDuration, label, returnLabel, purchase) {
  const target = nearest(choices, base).find(b => b.id !== base.id);
  if (!target) return null;
  const go = cachedRoute(anchor(base), anchor(target), 'walk'), back = cachedRoute(anchor(target), anchor(base), 'walk');
  if (!go || !back) return null;
  const first = start + go.duration, last = first + visitDuration;
  const hours = openingHours(target.id);
  if (last + back.duration >= end || hours && (first < hours.opens || last > hours.closes)) return null;
  appendLegs(rows, [go], start, target, purchase ? 'Đi mua nhu yếu phẩm' : 'Đi ăn trưa');
  rows.push({...stay(target, first, last, label), purchase});
  return appendLegs(rows, [back], last, base, returnLabel);
}

function busSchedule(c, day, destination) {
  const dayStart = day * MINUTES_PER_DAY;
  const out = busJourney(anchor(c.home), anchor(destination), dayStart + 360);
  if (!out || out.end >= dayStart + 780) return null;
  const back = busJourney(anchor(destination), anchor(c.home), dayStart + Math.max(c.end, out.end - dayStart + 90));
  if (!back || back.end >= dayStart + MINUTES_PER_DAY) return null;
  const label=c.student?'Đang học':c.teacher?'Đang giảng dạy':'Đang làm việc';
  const rows=[stay(c.home,0,out.start-dayStart,'Ở nhà'),{a:anchor(c.home),start:out.start-dayStart,end:out.end-dayStart,journey:out,place:destination.id,label:'Đi học / làm'}];
  let current=out.end-dayStart;const departure=back.start-dayStart,lunch=660+hash(c.id)%85;
  if(!c.student&&!c.unemployed&&current<lunch){const visit=[];const end=errand(c,visit,destination,foodStops,lunch,departure,25,'Ăn trưa','Trở lại nơi làm việc');if(end!==null){rows.push(stay(destination,current,lunch,label),...visit);current=end;}}
  rows.push(stay(destination,current,departure,label),{a:anchor(destination),start:departure,end:back.end-dayStart,journey:back,place:c.home.id,label:'Về nhà'},stay(c.home,back.end-dayStart,MINUTES_PER_DAY,'Ở nhà'));
  return rows;
}

function regularSchedule(c, dest, off, mode, day=0) {
  let out = commute(c, c.home, dest, mode, false, off), back = commute(c, dest, c.home, mode, true, off);
  if (!out || !back) return !off&&!c.pickup&&!c.unemployed&&budgets[c.npc.wealth]>=14000?busSchedule(c,day,dest)||stayHome(c):stayHome(c);
  const drives = legs => legs.some(leg => leg.vehicle === mode && personalVehicle(mode));
  const usesMode=legs=>legs.some(leg=>leg.vehicle===mode&&mode!=='walk');
  const transportCost = legs => legs.reduce((cost, leg) => cost + leg.length * (MOBILITY_COST[leg.vehicle] || 0), 0);
  if (!off&&!c.pickup&&!c.unemployed&&mode!=='walk'&&mode!=='BUS'&&distance(c.home,dest)>=15&&(!usesMode(out)||!usesMode(back)||transportCost([...out,...back])>budgets[c.npc.wealth]*.6)){
    const bus=busSchedule(c,day,dest);if(bus)return bus;
  }
  if (drives(out) !== drives(back) || transportCost([...out, ...back]) > budgets[c.npc.wealth] * .6) {
    out = commute(c, c.home, dest, 'walk', false, off);
    back = commute(c, dest, c.home, 'walk', true, off);
    if (!out || !back) return stayHome(c);
  }

  const hours = openingHours(dest.id) || {opens: 0, closes: MINUTES_PER_DAY};
  const depart = Math.max(0, Math.max(hours.opens, off ? 540 + hash(c.id) % 180 : c.depart) - commuteDuration(out));
  const arrive = depart + commuteDuration(out);
  const leave = Math.min(hours.closes, MINUTES_PER_DAY - commuteDuration(back), off ? 1020 + hash(c.id) % 100 : c.pickup?.parentEnd ?? c.end);
  if (leave <= arrive) return stayHome(c);
  const label = off ? 'Sinh hoạt' : c.student ? 'Đang học' : c.teacher ? 'Đang giảng dạy' : 'Đang làm việc';
  const rows = [stay(c.home, 0, depart, 'Ở nhà')];
  let current = appendLegs(rows, out, depart, dest, off ? 'Đi sinh hoạt' : c.student ? 'Đi học' : 'Đi làm');

  const lunch = 660 + hash(c.id) % 85;
  if (!off && !c.student && !c.unemployed && current < lunch) {
    const visit = [];
    const end = errand(c, visit, dest, foodStops, lunch, leave, 25, 'Ăn trưa', 'Trở lại nơi làm việc');
    if (end !== null) {
      rows.push(stay(dest, current, lunch, label), ...visit);
      current = end;
    }
  }
  rows.push(stay(dest, current, leave, label));
  if (!off && c.pickup && c.pickup.meet >= leave) {
    const {school, go, back, meet} = c.pickup;
    if (school) {
      const atSchool = appendLegs(rows, [go], leave, school, 'Đi đón con');
      if (atSchool < meet) rows.push(atPlace(school, anchor(school), atSchool, meet, 'Chờ đón con', false));
    } else if (leave < meet) rows.push(stay(dest, leave, meet, 'Chờ người nhà đón'));
    const atHome = appendLegs(rows, [back], meet, c.home, school ? 'Đưa con về nhà' : 'Về nhà cùng người thân');
    rows.push(stay(c.home, atHome, MINUTES_PER_DAY, 'Ở nhà'));
    return rows;
  }
  current = leave;

  if (c.npc.age>=13) {
    const lastDeparture = MINUTES_PER_DAY - commuteDuration(back);
    const end = errand(c, rows, dest, shops, current, lastDeparture, 12, 'Mua nhu yếu phẩm', 'Quay lại điểm xuất phát', supplies[(hash(c.id)+day)%supplies.length]);
    if (end !== null) current = end;
  }
  const homeAt = appendLegs(rows, back, current, c.home, 'Về nhà');
  rows.push(stay(c.home, homeAt, MINUTES_PER_DAY, 'Ở nhà'));
  return rows;
}

export function citizenSchedule(c, day) {
  const weekday = new Date(Date.UTC(config.startYear, 0, 1) + day * 86400000).getUTCDay();
  const off = weekday === 0 || weekday === 6, dest = c.unemployed?c.home:off ? c.rest : c.job;
  const mode = distance(c.home, dest) < 15 ? 'walk' : (c.travelModeOverride||c.vehicle);
  const key = `${c.id}:${c.job.id}:${c.parking?.work?.pos.x},${c.parking?.work?.pos.z}:${!!c.unemployed}:${c.depart}:${c.end}:${mode}:${c.pickup?.meet??''}:${c.pickup?.parentEnd??''}:${day%3}:${off}:${c.parking?.work?.slotId||''}`;
  const dailyKey=key+':bus:'+day;
  if(plans.has(dailyKey))return plans.get(dailyKey);
  if(plans.has(key))return plans.get(key);
  const direct=mode==='BUS'&&!off?busSchedule(c,day,dest):null;
  const regular=direct||regularSchedule(c,dest,off,mode,day);
  const timed=regular.some(l=>l.journey);
  const result=timed?regular:scheduleTrafficSignals(regular,day);
  // Bus journeys use absolute departure times; normal road itineraries retain the existing bounded periodic cache.
  // A failed bus route is also day-specific: service availability can change tomorrow.
  plans.set(timed||mode==='BUS'?dailyKey:key,result);
  if(plans.size>5000)plans.delete(plans.keys().next().value);
  return result;
}

export function pickupForWork(c,job){if(!c.pickup?.school||job.id===c.job.id)return c.pickup;const go=cachedRoute(anchor(job),anchor(c.pickup.school),'walk');if(!go)return null;const hours=openingHours(job.id)||{opens:0,closes:1440},parentEnd=Math.min(c.end,hours.closes,c.pickup.meet-go.duration);if(parentEnd<Math.max(c.depart,hours.opens)+60)return null;return {...c.pickup,go,parentEnd};}
const laborRosters=new WeakMap();
export function citizenRoster(minutes,state) {
  roster ??= buildRoster();
  const year = cityYear(minutes);
  if (year !== cohortYear) {
    const counts = new Map(cityDistricts(minutes).map(d => [d.id, scheduledPopulation(d)]));
    cohort = roster.filter(c => c.index < counts.get(c.district));
    cohortYear = year;
  }
  const e=state?.realEconomy,active=e?.citizenWallets?roster.filter(c=>Object.hasOwn(e.citizenWallets,c.id)):cohort;if(!e?.employmentRevision)return active;const histories=new Map();let effectiveAt=0;for(const c of active){const w=e.citizenWallets?.[c.id],h=w?.employmentHistory?.filter(h=>h.at<=minutes).at(-1);if(h){histories.set(c.id,h);effectiveAt=Math.max(effectiveAt,h.at);}}if(!effectiveAt)return active;let cached=laborRosters.get(e);if(cached?.revision===effectiveAt&&cached.year===year)return cached.rows;
  const rows=active.map(c=>{const w=histories.get(c.id);if(!w)return {...c};const job=places.find(p=>p.id===w.worksiteId)||c.home;return {...c,job,npc:{...c.npc,occupation:w.unemployed?'Đang tìm việc':job.name},end:!c.pickup&&w.shiftMinutes?Math.min(c.end,Math.max(c.depart,openingHours(job.id)?.opens||0)+w.shiftMinutes):c.end,changedWorkplace:job.id!==c.job.id,unemployed:!!w.unemployed,pickup:pickupForWork(c,job)};});reserveChangedWorkParking(rows,anchor);laborRosters.set(e,{revision:effectiveAt,year,rows});return rows;
}

const busRecovery = new WeakMap();
function sampleCitizenBus(journey, minute, id) {
  let current = journey, sample = sampleJourney(current, minute);
  for (let attempt = 0; sample.missed && attempt < 2; attempt++) {
    const retryAt = Math.ceil(sample.missedAt) + 1;
    if (minute < retryAt) return {...sample, rebooked: attempt > 0};
    let retry = busRecovery.get(current);
    if (retry?.at !== retryAt) {
      const replacement = busJourney(sample.pos, journey.target, retryAt);
      const walk = replacement ? null : cachedRoute(sample.pos, journey.target, 'walk');
      const walking = walk && {kind: 'walk', target: walk.b, start: retryAt, end: retryAt + walk.duration,
        legs: [{...walk, kind: 'walk', target: walk.b, start: retryAt, end: retryAt + walk.duration}]};
      retry = {at: retryAt, journey: replacement || walking};
      busRecovery.set(current, retry);
    }
    if (!retry.journey) return sample;
    current = retry.journey;
    reserveBusJourney(current, id);
    sample = {...sampleJourney(current, minute), rebooked: true};
  }
  return sample;
}

function activeSegment(rows, minute, absolute, id) {
  let index = rows.findIndex(s => minute >= s.start && minute < s.end);
  if (index < 0) index = rows.length - 1;
  const previous = rows[index - 1];
  if (previous?.journey && !sampleCitizenBus(previous.journey, absolute, id).done) return previous;
  return rows[index];
}

function routePosition(seg, minute) {
  const progress = Math.max(0, Math.min(1, (minute - seg.start) / (seg.end - seg.start)));
  const travelled = seg.length * progress;
  let remaining = travelled, previous = seg.a, yaw = 0;
  for (const point of seg.path) {
    const length = distance(previous, point);
    if (length > 1e-7) {
      yaw = Math.atan2(point.x - previous.x, point.z - previous.z);
      if (remaining <= length) {
        const ratio = remaining / length;
        return {pos: {x: previous.x + (point.x - previous.x) * ratio,
          z: previous.z + (point.z - previous.z) * ratio}, yaw, distance: travelled};
      }
      remaining -= length;
    }
    previous = point;
  }
  return {pos: seg.b, yaw, distance: travelled};
}

function sample(c, seg, minute, absolute) {
  const base = {id: c.id, npc: c.npc, ambient: true, homeDistrict: c.district, place: seg.place, active: true};
  if (seg.journey) {
    reserveBusJourney(seg.journey, c.id);
    const v = sampleCitizenBus(seg.journey, absolute, c.id), onBus = ['bus', 'bus-stop'].includes(v.kind);
    return {...base, pos: v.pos, yaw: v.yaw, moving: !v.done && v.speed > 0, inside: false,
      status: onBus ? 'Đang đi xe buýt' : v.kind === 'wait' ? 'Chờ xe buýt' : seg.label,
      reason: v.missed ? 'Lỡ chuyến xe buýt' : v.rebooked ? 'Đã cập nhật hành trình sau khi lỡ chuyến' : v.kind === 'wait' ? 'Chờ đúng tuyến tại trạm' : null,
      travelVisitId:onBus?`${v.line}:${v.dir}:${v.trip}`:null,vehicleId: onBus ? 'BUS' : null, busPassenger: onBus, vehicleDistance: v.distance || 0,
      activity: onBus ? 'ride' : 'walk', mode: onBus ? 'ride' : v.speed > 0 ? 'walk' : 'idle',
      phase: (v.distance || 0) * 4.8, blend: 1, walkRate: v.speed > 0 ? 1 : 0};
  }

  const moving = seg.length > 0, v = moving ? routePosition(seg, minute) : {pos: seg.a, yaw: seg.yaw || 0, distance: 0};
  const vehicleId = seg.waitingVehicle || (moving && seg.vehicle !== 'walk' ? seg.vehicle : null);
  const activity = moving ? (vehicleId ? 'ride' : 'walk') : seg.purchase ? 'shop'
    : seg.label === 'Đang học' ? 'read' : seg.label === 'Ăn trưa' ? 'eat' : seg.inside && seg.label.startsWith('Đang') ? 'work' : 'rest';
  return {...base, pos: v.pos, yaw: v.yaw, moving, inside: !!seg.inside, place: seg.place,
    parkingRamp:seg.parkingRamp||null,parkingDepth:seg.parkingRamp?(seg.parkingRamp==='in'?1:0)*Math.max(0,Math.min(1,(minute-seg.start)/(seg.end-seg.start)))+(seg.parkingRamp==='out'?1-Math.max(0,Math.min(1,(minute-seg.start)/(seg.end-seg.start))):0):0,
    status: seg.label, reason: seg.reason || null, travelVisitId:vehicleId==='TAXI'?`${c.id}:${Math.floor(absolute/1440)}:${seg.start}:${seg.place}`:null,travelDistance:seg.length,vehicleId, vehicleDistance: v.distance, activity,
    mode: moving ? activity : ['shop', 'eat', 'read', 'work'].includes(activity) ? activity : 'idle',
    phase: v.distance * 4.8, blend: moving ? 1 : 0, walkRate: moving ? 1 : 0};
}

function withRestrictions(rows, restrictions, key) {
  if (!restrictions.length || rows.some(leg => leg.journey)) return rows;
  let cached = restrictedPlans.get(rows);
  if (cached?.key !== key) {
    cached = {key, rows: applyIncidentRestrictions(rows, restrictions)};
    restrictedPlans.set(rows, cached);
  }
  return cached.rows;
}

const parkingTimelineCache=new WeakMap();
function parkingAt(c,schedule,minute){
 let timeline=parkingTimelineCache.get(schedule);
 if(!timeline||timeline.parking!==c.parking){const events=[];for(const leg of schedule){if(leg.vehicle!==c.vehicle||!leg.b)continue;for(const slot of Object.values(c.parking).filter(Boolean)){if(slot.virtual?leg.parkingRamp==='in'&&leg.parkingSlot===slot.slotId:distance(leg.b,slot.pos)<.01)events.push({at:leg.end,slot});}}timeline={parking:c.parking,events};parkingTimelineCache.set(schedule,timeline);}
 let parked=c.parking.home;for(const event of timeline.events){if(event.at>minute)break;parked=event.slot;}return parked;
}
function sampleCitizen(c, day, minute, minutes, restrictions, key) {
  const schedule = withRestrictions(citizenSchedule(c, day), restrictions, key);
  const segment = activeSegment(schedule, minute, minutes, c.id);
  const row = sample(c, segment, minute, minutes);
  if (c.parking) {
    row.ownedVehicle = c.vehicle;
    const parked=parkingAt(c,schedule,minute);
    row.parkingPos = parked.pos;
    row.parkingLot = parked.lot;
    row.parkingVirtual=!!parked.virtual;row.parkingSlot=parked.slotId||null;
  }
  return row;
}

let snapshotCache, restrictionCache;
function restrictionsAt(day, state) {
  const fire = state?.cityServices?.fire;
  if (!fire) return {rows: [], key: ''};
  if (restrictionCache?.day === day && restrictionCache.active === fire.active && restrictionCache.history === fire.history) return restrictionCache;
  const rows = dailyIncidentRestrictions(state, day);
  restrictionCache = {day, active: fire.active, history: fire.history, rows,
    key: rows.map(r => `${r.site}:${r.start}:${r.end}`).join('|')};
  return restrictionCache;
}

let frameSnapshot;
export function scheduledCitizens(minutes, state) {
  const day = Math.floor(minutes / MINUTES_PER_DAY), minute = minutes - day * MINUTES_PER_DAY;
  const restriction=restrictionsAt(day,state),rows=restriction.rows,key=restriction.key+':labor:'+(state?.realEconomy?.employmentRevision||0);
  if (state && frameSnapshot?.minute === minutes && frameSnapshot.state === state && frameSnapshot.key === key) return frameSnapshot.rows;
  const citizens = citizenRoster(minutes,state).map(c => {const wallet=state?.realEconomy?.citizenWallets?.[c.id],actual=wallet?.mobilityDay===day&&wallet.travelModeOverride?{...c,travelModeOverride:wallet.travelModeOverride}:c;const n=sampleCitizen(actual, day, minute, minutes, rows, key);if(c.unemployed&&n.activity==='work')return {...n,activity:'job_search',mode:'idle',status:'Tìm việc phù hợp',unemployed:true};if(state?.realEconomy?.citizenWallets?.[c.id]?.employmentHold&&n.activity==='work')return {...n,activity:'employment_hold',mode:'idle',status:'Chờ doanh nghiệp thanh toán lương',employmentHold:true};return n;});
  if (state) frameSnapshot = {minute: minutes, state, key, rows: citizens};
  return citizens;
}

export function citizenInspector(minutes, id, state) {
  const c = citizenRoster(minutes,state).find(row => row.id === id);
  if (!c) return null;
  const day = Math.floor(minutes / MINUTES_PER_DAY), minute = minutes - day * MINUTES_PER_DAY;
  const {rows, key} = restrictionsAt(day, state);
  const override=state?.realEconomy?.citizenWallets?.[id];
  const actual=override?.mobilityDay===day&&override.travelModeOverride?{...c,travelModeOverride:override.travelModeOverride}:c;
  const itinerary = withRestrictions(citizenSchedule(actual, day), rows, key);
  const current = sampleCitizen(actual, day, minute, minutes, rows, key);
  const purchase = itinerary.find(leg => leg.purchase && leg.end <= minute);
  const budget = budgets[c.npc.wealth];
  const transport = Math.min(budget, Math.ceil(itinerary.reduce((sum, leg) =>
    sum + (leg.end <= minute ? (leg.length || 0) * (MOBILITY_COST[leg.vehicle] || 0) : 0), 0)));
  const expense = purchase ? price(minutes, purchase.purchase) : 0;
  const bought = !!purchase && transport + expense <= budget;
  const wallet=state?.realEconomy?.citizenWallets?.[id];
  if(wallet)return {current,home:c.home.name,work:c.job.name,budget:wallet.budget,cash:state.realEconomy.accounts['NPC:'+id]?.balance??0,inventory:{...wallet.inventory},receipt:wallet.lastReceipt?{item:record(wallet.lastReceipt.item).name,expense:wallet.lastReceipt.amount}:null,itinerary:itinerary.filter(leg=>leg.end>leg.start&&leg.start<MINUTES_PER_DAY),earned:wallet.earned,spent:wallet.spent,arrears:wallet.arrears,reason:wallet.reason||null};
  return {current, home: c.home.name, work: c.job.name, budget, cash: budget - transport - (bought ? expense : 0),
    inventory: bought ? {[purchase.purchase]: 1} : {},
    receipt: bought ? {item: record(purchase.purchase).name, expense} : null,
    itinerary: itinerary.filter(leg => leg.end > leg.start && leg.start < MINUTES_PER_DAY)};
}

export function occupancyAt(minutes, id, state) {
  const {key} = restrictionsAt(Math.floor(minutes / MINUTES_PER_DAY), state);
  if (snapshotCache?.minute !== minutes || snapshotCache.key !== key) {
    snapshotCache = {minute: minutes, key, rows: scheduledCitizens(minutes, state)};
  }
  return snapshotCache.rows.filter(n => n.place === id && n.inside);
}

export function schoolOccupancy(minutes, id, state) {
  const rows = occupancyAt(minutes, id, state);
  return {students: rows.filter(n => n.npc.behavior === 'study').length,
    teachers: rows.filter(n => n.npc.occupation === 'Giảng dạy').length};
}
