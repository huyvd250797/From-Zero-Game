import {HOTELS} from './tourism-catalog.js';
import {regionalPlace} from './regional-world.js';
import {regionalRoster,regionalResident} from './regional-population.js';
import {regionalRoute} from './regional-navigation.js';
import {arrivedForEconomy} from './economy-presence.js';
import {balance} from './economic-ledger.js';
import {walkable} from './world.js';
import {roadAt} from './road-rules.js';
import {roadRoute} from './transport.js';
import {TRUCK_TERMINAL} from './maritime.js';
import {quantity,consumeStock} from './real-economy.js';
import {businessCost} from './economic-accounting.js';
const BAYS=Object.freeze({'SITE_REG_2_0_0':{x:442,z:-359},'SITE_REG_5_0_0':{x:442,z:73},'SITE_REG_8_0_0':{x:505,z:442}});
const owner=id=>'HOTEL:'+id, distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function hotelLoadingBay(id){const p=BAYS[id];if(!p||![-2,0,2].every(dx=>[-2,0,2].every(dz=>walkable(p.x+dx,p.z+dz)&&!roadAt({x:p.x+dx,z:p.z+dz}))))return null;const route=roadRoute(TRUCK_TERMINAL,p,'VEH_TRUCK');return route?.path?.length&&distance(route.path.at(-1),p)<.1?{...p}:null;}
let bayCache;
export function setupHotelOperations(s){const e=s.realEconomy,t=e.tourism;if(!t)return;
 if(!bayCache)bayCache=Object.fromEntries(HOTELS.map(h=>[h.id,hotelLoadingBay(h.id)]));
 for(const h of HOTELS){const l=e.locations[h.id];if(l){l.loadingBay=bayCache[h.id]?{...bayCache[h.id]}:null;l.hotelDelivery=true;}}
 t.operations??={staffDay:-1,cleaned:0};
}
const roster=()=>regionalRoster();
export function hotelStaffDay(s,n){const e=s.realEconomy,t=e.tourism,day=Math.floor(n/1440);if(t.operations.staffDay===day)return;
 t.operations.staffDay=day;
 const excluded=new Set([s.metro?.npc,...s.metro?.npcs||[],s.underground?.npc,...s.underground?.npcs||[]].map(x=>x?.id));
 for(const h of HOTELS){const site=regionalPlace(h.id),workers=Object.values(e.otherResidents||{}).filter(w=>w.hotelStaff?.hotel===h.id);if(!site)continue;
  for(const role of ['reception','housekeeping']){if(workers.some(w=>w.hotelStaff.role===role))continue;
   const candidates=roster().filter(r=>{const w=e.otherResidents?.[r.id];return r.age>=18&&w&&!w.hotelStaff&&!w.commuterAuthority&&!excluded.has(r.id)&&!w.workedMinutes&&balance(s,owner(h.id))>=w.dailyWage*2;}).sort((a,b)=>Number(!!e.otherResidents[b.id].unemployed)-Number(!!e.otherResidents[a.id].unemployed)||distance(a.home,site)-distance(b.home,site)||a.id.localeCompare(b.id));
   const r=candidates.find(r=>regionalRoute({x:r.home.door[0],z:r.home.door[1]},{x:site.door[0],z:site.door[1]},r.vehicle||'walk')?.path.length);if(!r)continue;
   const w=e.otherResidents[r.id];w.hotelStaff={hotel:h.id,role};w.worksiteId=h.id;w.employer=owner(h.id);w.unemployed=false;workers.push(w);
  }
 }
}
const people=new Map(roster().map(r=>[r.id,r]));
export function hotelStaffPresent(s,id,role,n){return Object.values(s.realEconomy.otherResidents||{}).filter(w=>w.hotelStaff?.hotel===id&&w.hotelStaff.role===role&&!w.unemployed&&people.has(w.id)).filter(w=>{const pose=regionalResident(people.get(w.id),n,s);return pose?.inside&&pose.place===id&&pose.status==='Đang làm việc'&&arrivedForEconomy(s,w.id,id);});}
export function hotelCleaningTick(s,n){const t=s.realEconomy.tourism;if(n%5!==0)return;
 for(const h of HOTELS){const cleaners=hotelStaffPresent(s,h.id,'housekeeping',n),rooms=Object.entries(t.dirty).filter(([,d])=>d.hotel===h.id).sort((a,b)=>a[1].readyAt-b[1].readyAt||a[0].localeCompare(b[0]));
  for(let i=0;i<Math.min(cleaners.length,rooms.length);i++){const [id,d]=rooms[i];if(!quantity(s,h.id,'ITM_WIPES'))continue;d.worker=cleaners[i].id;d.workMinutes=Math.min(60,(d.workMinutes||0)+5);if(d.workMinutes>=60&&n>=d.readyAt&&consumeStock(s,h.id,'ITM_WIPES',1,'used',c=>businessCost(s,owner(h.id),c))){delete t.dirty[id];t.operations.cleaned++;}}
 }
}
export function hotelOperationsReport(s,id){const t=s.realEconomy?.tourism;const rows=Object.values(s.realEconomy?.otherResidents||{}).filter(w=>w.hotelStaff?.hotel===id);return {staff:rows.map(w=>({id:w.id,role:w.hotelStaff.role,earned:w.earned,arrears:w.arrears})),onDuty:rows.filter(w=>hotelStaffPresent(s,id,w.hotelStaff.role,s.minutes).some(x=>x.id===w.id)).length,cleaned:t?.operations?.cleaned||0};}
