import {FIRE_ORIGIN} from './fire-state.js';
import {busMotion, sampleBusMotion} from './bus-motion.js';
import {distance} from './navigation.js';
import {roadRoute} from './transport.js';
import {places} from './world.js';

const door = id => {
  const site = places.find(p => p.id === id);
  return {x: site.door[0], z: site.door[1]};
};

const routeCache = new Map();
function responseRoute(from, to, vehicle) {
  const key = `${from.x},${from.z}:${to.x},${to.z}:${vehicle}`;
  if (!routeCache.has(key)) {
    const route = roadRoute(from, to, vehicle);
    const first = route?.path[0], last = route?.path.at(-2) || from;
    const motion = first && distance(route.target, to) < .01
      ? busMotion(from, route.path, Math.atan2(first.x - from.x, first.z - from.z), Math.atan2(to.x - last.x, to.z - last.z))
      : null;
    routeCache.set(key, motion);
  }
  return routeCache.get(key);
}

function actor(incident, position, origin, vehicle, service, start, now, allowParked) {
  if (now < start) return null;
  const motion = responseRoute(origin, position, vehicle);
  if (!motion) return null;
  const duration = Math.max(2, Math.ceil(motion.seconds));
  const phase = (now - start) / duration;
  if (!allowParked && phase >= 1) return null;
  const sample = sampleBusMotion(motion, phase);
  return {...sample, key: `INCIDENT:${incident.id}:${service}:${allowParked ? 'out' : 'return'}`, id: vehicle,
    service, responding: false, priority: allowParked && phase < 1, parked: phase >= 1,
    braking: sample.braking || phase >= 1, speed: sample.speed * motion.seconds / duration,
    color: service === 'fire' ? '#c52d2f' : '#e9efed'};
}

function roadsideAccess(site) {
  const center = door(site);
  // Separate staging points prevent support vehicles stacking at the fire engine.
  const origin = FIRE_ORIGIN;
  const route = roadRoute(origin, center, 'VEH_TRUCK');
  if (!route?.path.length) return [];
  const points = route.path.slice(0, -1).reverse();
  const near = points.find(p => distance(p, center) >= 8 && distance(p, center) <= 28);
  if (!near) return [];
  const farther = points.find(p => distance(p, center) > distance(near, center) + 8 && distance(p, near) > 8);
  return farther ? [near, farther] : [near];
}

const stagingCache = new Map();
export function incidentResponseActors(state, minute = state.minutes) {
  const fire = state.cityServices?.fire;
  if (!fire) return [];
  const rows = [], active = fire.active, dispatch = state.cityServices.dispatch;
  if (active && dispatch?.kind === 'fire' && dispatch.fireId === active.id && !active.drill) {
    if (!stagingCache.has(active.site)) stagingCache.set(active.site, roadsideAccess(active.site));
    const [police, ambulance] = stagingCache.get(active.site);
    if (police) rows.push(actor(active, police, door('police'), 'VEH_LUX', 'police', dispatch.start + 1, minute, true));
    if (ambulance && (active.kind === 'rescue' || active.kind === 'explosion' || active.damage >= 20)) {
      rows.push(actor(active, ambulance, door('hospital'), 'VEH_CAR', 'ambulance', Math.max(dispatch.start + 2, active.kind === 'fire' ? active.at + 50 : 0), minute, true));
    }
  }
  const last = fire.history.find(r => r.status === 'resolved' && r.responseAt !== null && r.closed <= minute);
  // The return is reconstructed from the incident record, including after a reload.
  if (last && minute < last.closed + 120 && dispatch?.kind !== 'fire') {
    rows.push(actor(last, FIRE_ORIGIN, door(last.site), 'VEH_TRUCK', 'fire', last.closed, minute, false));
  }
  return rows.filter(Boolean);
}
