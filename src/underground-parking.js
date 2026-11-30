// Logical parking slots are not surface positions. Only the shared access ramp is rendered.
import {walkable,nearestWalkable} from './world.js';
import {roadAt} from './road-rules.js';
import {distance,segmentClear} from './navigation.js';
function facadeFrame(b){const dx=b.door[0]-b.x,dz=b.door[1]-b.z;const turn=Math.abs(dx)/b.w>Math.abs(dz)/b.d?(dx<0?3:1):(dz<0?2:0);return {turn,w:turn%2?b.d:b.w,d:turn%2?b.w:b.d};}
const portals=new WeakMap();
const excluded=new Set(['BTY_PARK','BTY_SPORT','BTY_FARM']);
export const parkingClass=id=>['VEH_BIKE','VEH_MOTO'].includes(id)?'twoWheeler':'car';
export function parkingPortal(b){
 if(!b?.h||excluded.has(b.type))return null;
 if(portals.has(b))return portals.get(b);
 const anchor=b.door||[b.x,b.z+b.d/2+1.3],f=facadeFrame({...b,door:anchor}),door=nearestWalkable(...anchor);let result=null;
 // Use a side entrance if the pedestrian frontage cannot accommodate a ramp.
 for(const turn of [f.turn,(f.turn+1)%4,(f.turn+3)%4,(f.turn+2)%4]){
  const w=turn%2?b.d:b.w,d=turn%2?b.w:b.d,n=[{x:0,z:1},{x:1,z:0},{x:0,z:-1},{x:-1,z:0}][turn],t={x:n.z,z:-n.x},frontage={x:b.x+n.x*d/2,z:b.z+n.z*d/2};
  const width=Math.min(2.4,Math.max(1.8,w*.38));
  for(const offset of [w*.32,-w*.32,w*.17,-w*.17,0]){
   for(const length of [3,2,1.2,.8]){
    const end={x:frontage.x+n.x*.8+t.x*offset,z:frontage.z+n.z*.8+t.z*offset},mouth={x:end.x+n.x*length,z:end.z+n.z*length};
    if(![end,mouth].every(p=>walkable(p.x,p.z)&&!roadAt(p))||!segmentClear(end,mouth)||distance(end,door)>Math.max(25,w+d+8))continue;
    if(turn===f.turn&&!segmentClear(end,door))continue;
    // Side wall clearance, even when the player door is on another facade.
    if(![-.7,.7].every(k=>[end,mouth].every(p=>walkable(p.x+t.x*k,p.z+t.z*k)&&!roadAt({x:p.x+t.x*k,z:p.z+t.z*k}))))continue;
    result={id:'UG:'+b.id,buildingId:b.id,mouth,end,width,n,t,length,levels:b.h>=10?2:1,
     capacity:{twoWheeler:Math.max(4,Math.ceil(b.w*b.d*.9)),car:Math.max(2,Math.ceil(b.w*b.d*.24))}};break;
   }if(result)break;
  }if(result)break;
 }
 portals.set(b,result);return result;
}
export function reserveVirtualSlot(id,b,reserved){const p=parkingPortal(b);if(!p)return null;const kind=parkingClass(id),used=new Set(reserved.filter(v=>v.lot===p.id&&v.kind===kind).map(v=>v.slot));let index=0;while(used.has(index))index++;if(index>=p.capacity[kind])return null;return {id,pos:p.end,lot:p.id,slot:index,slotId:`${p.id}:${kind}:${index}`,level:p.levels===2&&kind==='car'?2:1,kind,virtual:true,portal:p};}
export function rampLeg(slot,id,entering){const p=slot.portal,a=entering?p.mouth:p.end,b=entering?p.end:p.mouth;return {a,b,path:[b],length:distance(a,b),vehicle:id,duration:1.5,parkingRamp:entering?'in':'out',parkingSlot:slot.slotId,parkingLot:slot.lot,label:entering?'Xuống hầm gửi xe':'Lái xe ra khỏi hầm'};}
export function parkingSummary(rows){const lots=new Map();for(const row of rows){if(!row.virtual)continue;const r=lots.get(row.lot)||{id:row.lot,parked:0,twoWheeler:0,car:0};r.parked++;r[parkingClass(row.id)]++;lots.set(row.lot,r);}return {virtualParked:rows.filter(r=>r.virtual).length,surfaceParked:rows.filter(r=>!r.virtual).length,lots:[...lots.values()]};}
// Static low-poly entrance: access strip, walls and covered portal. No basement or parked meshes.
export function drawParkingPortal(m,b){const p=parkingPortal(b);if(!p)return;const {mouth:a,end:e,width:w,n,t,length:l}=p,vertical=!!n.z,mid={x:(a.x+e.x)/2,z:(a.z+e.z)/2};
 m.box(mid.x,.09,mid.z,vertical?w:l,.025,vertical?l:w,'#484f55');
 for(const side of [-1,1])m.box(mid.x+t.x*(w/2+.08)*side,.10,mid.z+t.z*(w/2+.08)*side,vertical?.16:l,.32,vertical?l:.16,'#939b9e');
 m.box(e.x,.11,e.z,vertical?w:.15,1.7,vertical?.15:w,'#20272c');
 m.box(e.x,1.78,e.z,vertical?w+.35:.72,.22,vertical?.72:w+.35,'#637783');
 m.box(a.x,.12,a.z,vertical?w:.13,.035,vertical?.13:w,'#dfbf54');
}
