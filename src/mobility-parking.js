import {roadAt} from './road-rules.js';
import {scheduledCitizens} from './scheduled-citizens.js';
import {collectionModel,collectionFootprint} from './vehicle-collection.js';
import {npcWorld,npcSchedule} from './social.js';
import {parkingTargets} from './driving.js';
import {parkedVehicles} from './transport-state.js';
import {distance,segmentClear} from './navigation.js';
import {walkable} from './world.js';
let lastState, lastPopulation, lastFire, lastHistory, lastMinute, lastKey, last = [];

export function residentParking(state, minute = state.minutes) {
  const own = parkedVehicles(state);
  const key = own.map(v => `${v.id}:${v.pos.x},${v.pos.z}`).join('|');
  const fire = state.cityServices?.fire;
  if (lastState === state && lastPopulation === state.population?.day && lastMinute === minute
    && lastFire === fire?.active && lastHistory === fire?.history && lastKey === key) return last;

  const rows = [];
  for (const n of scheduledCitizens(minute, state)) {
    if (!n.ownedVehicle || !n.parkingPos || n.vehicleId===n.ownedVehicle || (!n.parkingVirtual && own.some(v => distance(v.pos, n.parkingPos) < 2.4))) continue;
    rows.push({...parkedResident(n, n.ownedVehicle, n.parkingPos, n.parkingLot),virtual:!!n.parkingVirtual,slotId:n.parkingSlot});
  }
  for (const n of npcWorld(Math.floor(minute), state)) {
    if (n.vehicleId || n.moving) continue;
    const vehicle = npcSchedule(n.id, state).find(l => l.vehicle && l.vehicle !== 'walk' && l.length > 0)?.vehicle;
    if (!vehicle) continue;
    const base = n.parkingPos || n.pos;
    const occupied = [...own, ...rows.filter(v=>!v.virtual)];
    const slot = parkingTargets(vehicle, base, occupied).find(s => s.distance <= 12 && segmentClear(base, s.target));
    const pos = slot?.target || legacySpace(vehicle, base, occupied);
    if (pos) rows.push(parkedResident(n, vehicle, pos, slot?.id || null));
  }
  lastState = state;
  lastPopulation = state.population?.day;
  lastMinute = minute;
  lastFire = fire?.active;
  lastHistory = fire?.history;
  lastKey = key;
  last = rows;
  return rows;
}

function parkedResident(n, id, pos, lot) {
  const model = collectionModel(id);
  return {id, moving:false, parked:true, engineOn:false, key: n.id, owner: n.id, pos, yaw: 0, color: model?.color || n.npc.color, finish: model?.finish, lot};
}

function legacySpace(id, base, occupied) {
  const [hw, hl] = collectionFootprint(id) || (id === 'VEH_CAR' ? [.78, 1.6] : [.45, 1.1]);
  for (const [dx, dz] of [[3,0],[-3,0],[0,3],[0,-3],[4,3],[-4,-3],[4,-3],[-4,3]]) {
    const p = {x: base.x + dx, z: base.z + dz};
    if (occupied.some(v => distance(v.pos, p) < 3.4) || !segmentClear(base, p)) continue;
    if ([-1, 1].every(x => [-1, 1].every(z => walkable(p.x + x * hw, p.z + z * hl)&&!roadAt({x:p.x+x*hw,z:p.z+z*hl})))) return p;
  }
  return null;
}
export function availableParking(state,id,pos=state.pos){return parkingTargets(id,pos,[...parkedVehicles(state),...residentParking(state).filter(v=>!v.virtual)]);}
export function visibleResidentVehicles(state,npcs,renderer,minute,eco=false){const visible=p=>{const q=renderer.project(p.x,1,p.z);return q.x>=-55&&q.x<=renderer.width+55&&q.y>=-55&&q.y<=renderer.height+55;},limit=eco?8:[8,12,18,24][renderer.quality??1],sort=(a,b)=>distance(a.pos,renderer.camera)-distance(b.pos,renderer.camera);const moving=npcs.filter(n=>n.vehicleId&&!n.busPassenger&&visible(n.pos)).map(n=>({id:n.vehicleId,key:n.id,owner:n.id,pos:n.pos,yaw:n.yaw,distance:n.vehicleDistance,parkingDepth:n.parkingDepth||0,parkingRamp:n.parkingRamp,color:collectionModel(n.vehicleId)?.color||n.npc.color,finish:collectionModel(n.vehicleId)?.finish,moving:true})).sort(sort).slice(0,limit);const movingIds=new Set(moving.map(n=>n.owner));const parked=residentParking(state,Math.floor(minute)).filter(v=>!v.virtual&&!movingIds.has(v.owner)&&visible(v.pos)).sort(sort).slice(0,Math.max(0,limit-moving.length));return [...moving,...parked];}
