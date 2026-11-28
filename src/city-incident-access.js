import {places} from './world.js';
import {distance, routeLength} from './navigation.js';
import {entersRoadRestriction, urbanRoadRoute} from './urban-routing.js';

export function dailyIncidentRestrictions(state, day) {
  const fire = state?.cityServices?.fire;
  if (!fire) return [];
  const midnight = day * 1440;
  const rows = fire.active ? [fire.active, ...fire.history] : fire.history;
  return rows.filter(r => r.kind !== 'rescue' && r.at < midnight + 1440
    && (r.closed ?? midnight + 1440) > midnight).map(r => {
    const site = places.find(p => p.id === r.site);
    return {id: r.id, site: r.site, start: Math.max(0, r.at - midnight),
      end: Math.min(1440, (r.closed ?? midnight + 1440) - midnight), center: {x: site.door[0], z: site.door[1]}, radius: 7};
  }).sort((a, b) => a.start - b.start || a.id - b.id);
}

function routeGate(leg, restriction) {
  let previous = leg.a;
  let travelled = 0;
  for (let index = 0; index < leg.path.length; index++) {
    const point = leg.path[index];
    const length = distance(previous, point);
    const dx = point.x - previous.x, dz = point.z - previous.z;
    const x = previous.x - restriction.center.x, z = previous.z - restriction.center.z;
    const c = x*x + z*z - restriction.radius**2;
    const dot = x*dx + z*dz;
    const discriminant = dot*dot - length*length*c;
    if (length > .0001 && c >= -.00001 && discriminant > 0) {
      const t = (-dot - Math.sqrt(discriminant)) / (length*length);
      if (t >= 0 && t <= 1) {
        return {index, pos: {x: previous.x + dx*t, z: previous.z + dz*t}, distance: travelled + length*t};
      }
    }
    travelled += length;
    previous = point;
  }
  return null;
}

// Insert a wait at the actual point of entry to the restricted access zone.
// Later visits are shifted; closing a restriction preserves the already-travelled section.
export function applyIncidentRestrictions(schedule, restrictions) {
  let result = schedule;
  for (const restriction of restrictions) {
    const routeIndex = result.findIndex(leg => leg.length > 0 && leg.path
      && leg.end > restriction.start && leg.start < restriction.end
      && distance(leg.a, restriction.center) >= restriction.radius
      && (() => {
        const gate = routeGate(leg, restriction);
        const time = gate && leg.start + (leg.end - leg.start) * gate.distance / leg.length;
        return gate && time >= restriction.start && time < restriction.end;
      })());
    if (routeIndex < 0) continue;
    const leg = result[routeIndex], gate = routeGate(leg, restriction);
    const arrival = leg.start + (leg.end - leg.start) * gate.distance / leg.length;
    const reroute = leg.vehicle !== 'walk' && !entersRoadRestriction(leg.b, leg.b, restriction)
      ? urbanRoadRoute(gate.pos, leg.b, leg.vehicle, restriction) : null;
    const before = {...leg, path: [...leg.path.slice(0, gate.index), gate.pos], b: gate.pos, end: arrival, length: gate.distance};
    if (reroute) {
      const end = arrival + reroute.length * (leg.end - leg.start) / leg.length;
      const detour = {...leg, a: gate.pos, path: reroute.path, start: arrival, end, length: reroute.length,
        reason: 'Đổi tuyến để tránh khu vực PCCC'};
      result = [...result.slice(0, routeIndex), before, detour,
        ...result.slice(routeIndex + 1).map(row => ({...row, start: row.start + end - leg.end, end: row.end + end - leg.end}))];
      continue;
    }
    const delay = restriction.end - arrival;
    const remaining = leg.path.slice(gate.index);
    const after = {...leg, a: gate.pos, path: remaining, start: restriction.end, end: leg.end + delay,
      length: routeLength(gate.pos, remaining)};
    const wait = {a: gate.pos, b: gate.pos, start: arrival, end: restriction.end, place: leg.place,
      label: 'Chờ mở đường tại hiện trường', reason: 'PCCC đang hạn chế lối vào',
      waitingVehicle: leg.vehicle !== 'walk' ? leg.vehicle : null};
    result = [...result.slice(0, routeIndex), before, wait, after,
      ...result.slice(routeIndex + 1).map(row => ({...row, start: row.start + delay, end: row.end + delay}))];
  }
  return result;
}
