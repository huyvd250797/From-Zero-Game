import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh, validate} from '../src/game.js';
import {places, walkable} from '../src/world.js';
import {cityStatistics} from '../src/city-evolution.js';
import {distance} from '../src/navigation.js';
import {citizenRoster, citizenSchedule, citizenInspector, occupancyAt, scheduledCitizens} from '../src/scheduled-citizens.js';
import {residentParking} from '../src/mobility-parking.js';
import {applyIncidentRestrictions} from '../src/city-incident-access.js';
import {FIRE_ORIGIN, createFireIncident, closeFireIncident} from '../src/fire-state.js';
import {requestEmergency, beginFireResponse, emergencyActor} from '../src/city-services.js';
import {incidentResponseActors} from '../src/incident-response-actors.js';
import {signalPhase} from '../src/traffic.js';

const roster = citizenRoster(0);
const plans = new Map(roster.map(c => [c.id, citizenSchedule(c, 0)]));
const at = (segments, predicate) => [...segments].find(([, rows]) => rows.some(predicate));

test('population reaches 497 residents initially with unique IDs and continuous routes on weekdays and weekends', () => {
  assert.equal(roster.length + cityStatistics(0).named, 497);
  for (const day of [0, 2, 30, 365]) {
    const minute = day * 1440 + 500;
    const census = scheduledCitizens(minute);
    assert.equal(census.length, cityStatistics(minute).ambient);
    assert.equal(new Set(census.map(row => row.id)).size, census.length);
    assert(census.every(row => walkable(row.pos.x, row.pos.z)));
  }
});

test('reserved parking is exclusive and shared by the commute and the parked representation', () => {
  const s = fresh();
  const [id, itinerary] = at(plans, row => row.label.startsWith('Đã đỗ xe'));
  const exit = itinerary.find(row => row.label.startsWith('Đã đỗ xe'));
  const citizen = roster.find(row => row.id === id);
  assert.equal(distance(exit.a, citizen.parking.work.pos), 0);
  const current = citizenInspector(exit.start + .001, id, s).current;
  assert.equal(current.vehicleId, null);
  assert.equal(current.inside, false);
  const cars = residentParking(s, exit.start + .001);
  assert.equal(distance(cars.find(car => car.owner === id).pos, exit.a), 0);
  assert.equal(new Set(cars.map(car => car.owner)).size, cars.length);
  const work = itinerary.find(row => row.start >= exit.end && row.inside);
  assert(occupancyAt(work.start + .01, work.place, s).some(row => row.id === id));
});

test('school pickup pairs meet at the same time and travel home together', () => {
  const [id, agenda] = at(plans, row => row.label === 'Đưa con về nhà');
  const parent = roster.find(c => c.id === id);
  const child = roster.find(c => c.district === parent.district && c.index === 14);
  const a = agenda.find(row => row.label === 'Đưa con về nhà');
  const b = plans.get(child.id).find(row => row.label === 'Về nhà cùng người thân');
  assert.equal(a.start, b.start);
  assert.deepEqual(a.path, b.path);
  assert.deepEqual(citizenInspector(a.start + .5, parent.id).current.pos, citizenInspector(a.start + .5, child.id).current.pos);
});

test('resident purchase is recorded once after a completed visit and reproducible across reloads', () => {
  const s = fresh();
  const [id, agenda] = at(plans, row => row.purchase);
  const purchase = agenda.find(row => row.purchase);
  assert.equal(citizenInspector(purchase.start + .01, id, s).receipt, null);
  s.minutes = Math.ceil(purchase.end);
  const a = citizenInspector(s.minutes, id, s);
  assert.equal(a.inventory[purchase.purchase], 1);
  assert(a.receipt.expense > 0 && a.cash < a.budget);
  assert.deepEqual(citizenInspector(s.minutes, id, validate(JSON.parse(JSON.stringify(s)))), a);
});

test('resident cars pause at existing junction signals', () => {
  const waits = [...plans.values()].flat().filter(row => row.label === 'Dừng chờ đèn giao thông');
  assert(waits.length > 20);
  for (const row of waits) {
    const axis = row.signalAxis;
    assert.notEqual(signalPhase(row.start, axis), 'green');
    assert.equal(signalPhase(row.end, axis), 'green');
    assert.deepEqual(row.a, row.b);
  }
});

test('closure holds incoming residents outside the boundary and restarts at the same position', () => {
  const a = {x: 0, z: 0}, b = {x: 20, z: 0}, restriction = {center: b, radius: 5, start: 100, end: 140};
  const leg = {a, b, path: [b], place: 'shop', vehicle: 'walk', start: 100, end: 120, length: 20};
  const [before, hold, after] = applyIncidentRestrictions([leg], [restriction]);
  assert.equal(hold.start, 115);
  assert.equal(hold.end, 140);
  assert.deepEqual(before.b, hold.a);
  assert.deepEqual(after.a, hold.a);
  assert.equal(distance(hold.a, b), 5);
  assert.equal(after.end, 145);
});

test('resolved dispatch removes the restriction and the fire truck returns via a valid route after reload', () => {
  const s = fresh();
  s.minutes = 500;
  const incident = createFireIncident(s.cityServices, s.minutes, 'shop');
  assert(requestEmergency(s, 'fire', incident.id));
  s.minutes = s.cityServices.dispatch.arrive;
  assert(beginFireResponse(s, [emergencyActor(s)]));
  s.minutes += 12;
  assert(closeFireIncident(s.cityServices, s.minutes, 'resolved'));
  const result = validate(JSON.parse(JSON.stringify(s)));
  assert(result);
  const route = Array.from({length: 120}, (_, i) => incidentResponseActors(result, result.minutes + i)
    .find(a => a.service === 'fire')?.pos).filter(Boolean);
  const [x, z] = places.find(p => p.id === 'shop').door;
  assert.deepEqual(route[0], {x, z});
  assert(route.length > 3);
  assert(route.every((p, i) => !i || distance(p, route[i - 1]) < 15));
  assert(distance(route.at(-1), FIRE_ORIGIN) < 12);
});
