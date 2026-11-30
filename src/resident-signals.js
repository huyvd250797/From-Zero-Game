import {distance} from './navigation.js';
import {pedestrianCrossings} from './junction-layout.js';
import {intersections, SIGNAL_CYCLE, GREEN} from './traffic.js';
import {config} from './master-data.js';

let stopLines;
function crossings() {
  return stopLines ??= pedestrianCrossings().filter(c => c.incoming && !c.roundabout
    && intersections.some(i => !i.roundabout && distance(i, c.junction) < .2));
}

function stopsOnPath(leg) {
  const results = [];
  let a = leg.a;
  for (let index = 0; index < leg.path.length; index++) {
    const b = leg.path[index];
    for (const c of crossings()) {
      if (distance(a, c) > distance(a, b) + 12) continue;
      const signed = p => (p.x - c.junction.x) * c.dx + (p.z - c.junction.z) * c.dz - c.stopDistance;
      const from = signed(a), to = signed(b);
      if (from <= .01 || to >= 0) continue;
      const fraction = from / (from - to);
      const pos = {x: a.x + (b.x - a.x) * fraction, z: a.z + (b.z - a.z) * fraction};
      if (Math.abs(-(pos.x - c.x) * c.dz + (pos.z - c.z) * c.dx) >= c.width / 2) continue;
      results.push({index, fraction, pos, axis: Math.abs(c.dz) > Math.abs(c.dx) ? 'x' : 'z'});
    }
    a = b;
  }
  return results.sort((a, b) => a.index - b.index || a.fraction - b.fraction);
}

const phases = new WeakMap();
function splitAtSignals(leg, day) {
  if(leg.parkingRamp)return [leg];
  let stops = phases.get(leg.path);
  if (!stops) {
    stops = stopsOnPath(leg);
    phases.set(leg.path, stops);
  }
  if (!stops.length) return [leg];
  const rate = (leg.end - leg.start) / leg.length;
  const pieces = [];
  let start = leg.start, pos = leg.a, index = 0;
  let remaining = leg.length;
  for (const stop of stops) {
    const path = [...leg.path.slice(index, stop.index), stop.pos];
    const length = path.reduce((sum, p, i) => sum + distance(i ? path[i - 1] : pos, p), 0);
    const arrival = start + length * rate;
    const clock = (day * 1440 + arrival) * config.realSecondsPerMinute;
    const phase = ((clock + (stop.axis === 'x' ? 0 : 10)) % SIGNAL_CYCLE + SIGNAL_CYCLE) % SIGNAL_CYCLE;
    if (phase < GREEN) continue;
    const departure = arrival + (SIGNAL_CYCLE - phase + .001) / config.realSecondsPerMinute;
    pieces.push({...leg, a: pos, b: stop.pos, path, length, start, end: arrival},
      {a: stop.pos, b: stop.pos, start: arrival, end: departure, place: leg.place, label: 'Dừng chờ đèn giao thông',
        reason: 'Chưa tới pha đèn xanh', waitingVehicle: leg.vehicle, signalAxis: stop.axis,
        yaw: Math.atan2(stop.pos.x - (path.at(-2) || pos).x, stop.pos.z - (path.at(-2) || pos).z)});
    pos = stop.pos;
    start = departure;
    index = stop.index;
    remaining -= length;
  }
  if (!pieces.length) return [leg];
  return [...pieces, {...leg, a: pos, path: leg.path.slice(index), length: Math.max(0, remaining),
    start, end: start + remaining * rate}];
}

export function scheduleTrafficSignals(rows, day) {
  const result = [];
  let delay = 0;
  for (const row of rows) {
    const start = row.start + delay;
    if (!row.path) {
      // Arrival delays shorten an activity with a fixed end before shifting the next route.
      if (row.purchase) {
        result.push({...row, start, end: row.end + delay});
      } else if (row.end > start) {
        result.push({...row, start});
        delay = 0;
      } else if (row.waitingVehicle) {
        result.push({...row, start, end: start + row.end - row.start});
      } else delay = start - row.end;
      continue;
    }
    const current = {...row, start, end: row.end + delay};
    const pieces = current.vehicle === 'walk' || current.length <= 0 ? [current] : splitAtSignals(current, day);
    result.push(...pieces);
    delay = pieces.at(-1).end - row.end;
  }
  return result.at(-1)?.end === 1440 ? result : rows;
}
