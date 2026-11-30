import {places} from './world.js';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const siteIds=new Set(places.map(p=>p.id));
export function validEconomyExtensions(s){const e=s.realEconomy;if(!e)return true;
 const optionalInteger=(o,key)=>o[key]===undefined||integer(o[key]);
 if(!['laborDay','employmentRevision','publicAppropriationDay','junctionTopologyVersion'].every(k=>optionalInteger(e,k)))return false;
 const service=o=>o&&typeof o.id==='string'&&integer(o.day)&&['awarded','settled','cancelled'].includes(o.state)&&
  (o.id.startsWith('PUBLIC:')?integer(o.amount):!!e.accounts[o.providerId]&&o.customerId==='OFFMAP_SERVICE_CLIENTS'&&!!(e.citizenWallets?.[o.workerId]||e.otherResidents?.[o.workerId])&&integer(o.maximumMinutes)&&o.maximumMinutes===480&&integer(o.unitPrice)&&o.unitPrice>0&&integer(o.completedMinutes)&&o.completedMinutes<=480);
 if(e.serviceHistory!==undefined&&(!Array.isArray(e.serviceHistory)||e.serviceHistory.length>64||!e.serviceHistory.every(service)))return false;
 for(const w of Object.values(e.citizenWallets||{})){
  if(w.unemployed!==undefined&&typeof w.unemployed!=='boolean')return false;
  if(w.worksiteId!==undefined&&w.worksiteId!==null&&!siteIds.has(w.worksiteId))return false;
  if(w.nextEmployer!==undefined&&!e.accounts[w.nextEmployer])return false;
  if(!['supportDay','supportReceived','employmentChangedAt'].every(k=>optionalInteger(w,k)))return false;
  if(w.shiftMinutes!==undefined&&![240,480].includes(w.shiftMinutes))return false;
  if(w.employmentHistory!==undefined){if(!Array.isArray(w.employmentHistory)||!w.employmentHistory.length||w.employmentHistory.length>64)return false;let last=-1;for(const h of w.employmentHistory){if(!integer(h.at)||h.at<last||typeof h.unemployed!=='boolean'||(h.worksiteId!==null&&!siteIds.has(h.worksiteId))||(h.shiftMinutes!==undefined&&![240,480].includes(h.shiftMinutes)))return false;last=h.at;}}
  if(w.serviceOrder!==undefined&&!service(w.serviceOrder))return false;
  if(w.usedAtDay!==undefined&&(!w.usedAtDay||typeof w.usedAtDay!=='object'||!Object.values(w.usedAtDay).every(integer)))return false;
 }
 const vehicles=new Set([s.maritime?.truck?.id,...(s.maritime?.freightVehicles||[]).map(t=>t.id)].filter(Boolean));
 for(const t of [s.maritime?.truck,...s.maritime?.freightVehicles||[]].filter(Boolean)){if(t.roadWaitStartedAt!==undefined&&(!integer(t.roadWaitStartedAt)||t.roadWaitStartedAt>e.at))return false;if(t.waitingForCarrier!==undefined&&!vehicles.has(t.waitingForCarrier))return false;}
 for(const [id,f]of Object.entries(e.fuelAccounting||{}))if(!vehicles.has(id)||!['opening','refuelled','burned'].every(k=>integer(f[k]))||!['LEGACY_VEHICLE_FUEL_OPENING','LEASE_INCLUDES_FUEL'].includes(f.source))return false;
 for(const j of [e.shipment,...Object.values(e.carrierJobs||{})].filter(Boolean)){
  if(!['pickup','loading','delivery','unloading','refuel','return','return-cargo'].includes(j.phase))return false;
  if(j.vehicleId!==undefined&&!vehicles.has(j.vehicleId))return false;
  const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  if(j.clearanceStop!==undefined&&(!point(j.clearanceStop)||!['return','return-cargo'].includes(j.phase)))return false;
  if(j.path!==undefined&&j.path!==null&&(!Array.isArray(j.path)||!j.path.every(point)))return false;
 }
 for(const [key,r]of Object.entries(e.junctionReservations||{}))if(!/^JUNCTION_GROUP_\d+$/.test(key)||!vehicles.has(r.owner)||typeof r.entered!=='boolean'||r.evacuees!==undefined&&(!Array.isArray(r.evacuees)||r.evacuees.some(id=>!vehicles.has(id))))return false;
 for(const [key,r]of Object.entries(e.loadingReservations||{}))if(!vehicles.has(r.owner)||!Number.isFinite(r.x)||!Number.isFinite(r.z)||key!==r.x+':'+r.z||typeof r.entered!=='boolean'||r.evacuees!==undefined&&(!Array.isArray(r.evacuees)||r.evacuees.some(id=>!vehicles.has(id))))return false;
 return true;
}
