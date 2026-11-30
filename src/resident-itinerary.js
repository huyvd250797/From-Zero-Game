import {reserveVirtualSlot} from './underground-parking.js';
import {parkingTargets} from './driving.js';
import {sidewalkRoute} from './mobility.js';
import {distance, routeLength, segmentClear} from './navigation.js';
import {roadAt} from './road-rules.js';
import {walkable} from './world.js';
import {collectionFootprint} from './vehicle-collection.js';
import {config} from './master-data.js';

export const MINUTES_PER_DAY = 1440;
export const personalVehicle = id => !!id && !['walk', 'BUS', 'TAXI'].includes(id);

export function walkingLeg(a, b) {
  const route = sidewalkRoute(a, b);
  if (!route || distance(route.target, b) > .01) return null;
  const length = routeLength(a, route.path);
  return {a, b, path: route.path, length, vehicle: 'walk',
    duration: Math.max(.01, length * config.realSecondsPerMinute / 1.55)};
}

// Reserved positions are shared by both the commute and the parked-vehicle renderer.
export function reserveResidentParking(citizens, anchor) {
  const reserved = [];
  for (const c of citizens) {
    if (!personalVehicle(c.vehicle)) continue;
    const home = findSpace(c.vehicle, anchor(c.home), reserved, c.home);
    if (!home) continue;
    const work = findSpace(c.vehicle, anchor(c.job), [...reserved, home], c.job);
    c.parking = {home, work};
    reserved.push(home);if(work)reserved.push(work);
    const leisure=findSpace(c.vehicle,anchor(c.rest),reserved,c.rest);
    if(leisure){c.parking.leisure=leisure;reserved.push(leisure);}
  }
}

function findSpace(id, door, reserved, building) {
  const virtual=reserveVirtualSlot(id,building,reserved);
  if(virtual && walkingLeg(door,virtual.pos))return virtual;
  reserved=reserved.filter(p=>!p.virtual);
  const lot = parkingTargets(id, door, reserved)
    .find(slot => slot.distance <= 28 && walkingLeg(door, slot.target));
  if (lot) return {id, pos: lot.target, lot: lot.id};

  // Private frontage can only be used if the entire vehicle fits off the carriageway.
  const [halfWidth, halfLength] = collectionFootprint(id) || (id === 'VEH_BIKE' ? [.4, 1] : [.52, 1.2]);
  for (const radius of [3.5, 5, 7, 9, 11]) {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const pos = {x: door.x + Math.cos(angle) * radius, z: door.z + Math.sin(angle) * radius};
      if (reserved.some(p => distance(p.pos, pos) < 3.6) || !segmentClear(door, pos)) continue;
      const corners = [-1, 0, 1].flatMap(x => [-1, 0, 1]
        .map(z => ({x: pos.x + x * halfWidth, z: pos.z + z * halfLength})));
      if (corners.every(p => walkable(p.x, p.z) && !roadAt(p)) && walkingLeg(door, pos)) {
        return {id, pos, lot: null};
      }
    }
  }
  return null;
}

export function atPlace(place, point, start, end, status, inside) {
  return {a: point, b: point, place: place.id, start, end, label: status, inside};
}

export function appendLegs(rows, legs, start, place, label) {
  let end = start;
  for (const leg of legs) {
    const next = end + leg.duration;
    rows.push({...leg, start: end, end: next, place: place.id, label: leg.label || label});
    end = next;
  }
  return end;
}

export function commuteDuration(legs) {
  return legs.reduce((sum, leg) => sum + leg.duration, 0);
}

// Job changes happen while the resident is home. Preserve every owned vehicle's
// home slot; only its future workplace reservation can change.
export function reserveChangedWorkParking(citizens,anchor){
 const reserved=[];for(const c of citizens){if(c.parking?.home)reserved.push(c.parking.home);if(c.parking?.leisure)reserved.push(c.parking.leisure);if(c.parking?.work&&!c.changedWorkplace)reserved.push(c.parking.work);}
 for(const c of citizens)if(c.changedWorkplace&&personalVehicle(c.vehicle)){const home=c.parking?.home||findSpace(c.vehicle,anchor(c.home),reserved,c.home);if(!home){c.parking=null;continue;}if(!c.parking?.home)reserved.push(home);const slot=findSpace(c.vehicle,anchor(c.job),reserved,c.job);c.parking={...c.parking,home,work:slot};if(slot)reserved.push(slot);}
}
