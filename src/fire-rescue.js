import {places,walkable} from './world.js';
import {distance,segmentClear} from './navigation.js';
import {incidentVisual,drawResponse,drawNativeFire} from './emergency-visual.js';
import {FIRE_STATION,FIRE_SITES,fireShift} from './fire-state.js';
export const fireStation=()=>places.find(p=>p.id===FIRE_STATION);
export const firePlace=id=>FIRE_SITES.includes(id)?places.find(p=>p.id===id):null;
export function fireRoster(s){const a=s.cityServices?.fire?.active;return {unit:'PCCC 01',crew:4,shift:fireShift(s.minutes),status:a?.status==='responding'?'Đang cứu hộ':a?.status==='dispatched'?'Đang điều xe':'Trực tại trạm'};}
// Visual evacuation only; no change to resident relationships, jobs or persistent schedules.
export function evacuateFireResidents(rows,state,minute=state.minutes){const a=state.cityServices?.fire?.active,b=firePlace(a?.site);if(!b||a.kind==='rescue')return rows;const center={x:b.x,z:b.z},radius=Math.max(b.w,b.d)/2+8;return rows.map(n=>{if(n.vehicleId||!n.pos||distance(n.pos,center)>radius)return n;const d=distance(n.pos,center),angle=Math.atan2(n.pos.z-b.z,n.pos.x-b.x);let target=null;for(const offset of [0,.5,-.5,1,-1]){const p={x:n.pos.x+Math.cos(angle+offset)*Math.max(0,radius+2-d),z:n.pos.z+Math.sin(angle+offset)*Math.max(0,radius+2-d)};if(walkable(p.x,p.z)&&segmentClear(n.pos,p)){target=p;break;}}if(!target)return {...n,activity:'idle',status:'Chờ sơ tán',weatherActivity:'Chờ hỗ trợ'};const k=Math.min(1,Math.max(0,(minute-a.at)/3)),pos={x:n.pos.x+(target.x-n.pos.x)*k,z:n.pos.z+(target.z-n.pos.z)*k};return {...n,pos,basePos:{...pos},yaw:Math.atan2(target.x-n.pos.x,target.z-n.pos.z),moving:k<1,activity:k<1?'walk':'idle',status:k<1?'Đang sơ tán':'Đã ra vùng an toàn',weatherActivity:'Sơ tán PCCC',group:null,walkingWith:null};});}
export function drawFireScene(mesh, renderer, state, time = 0) {
  renderer.incidentFrame = null;
  const building = firePlace(state.cityServices?.fire?.active?.site);
  if (!building) return 0;
  const start = mesh.v.length;
  const frame = incidentVisual(renderer, state, building, time);
  renderer.incidentFrame = frame;
  drawResponse(mesh, frame, !renderer.isThree);
  if (!renderer.isThree) drawNativeFire(mesh, frame);
  return (mesh.v.length - start) / 18;
}
