import {groundHeight} from './regional-world.js';
import {transferMoney} from './economic-ledger.js';
import {TRUCK_BAY} from './maritime.js';
export const FREIGHT_LEASE={maximum:3,monthly:3000000,minutes:43200};
export const freightVehicles=s=>[s.maritime?.truck,...s.maritime?.freightVehicles||[]].filter(Boolean);
export const shipmentFor=(s,id)=>s.realEconomy.shipment?.orderId===id?s.realEconomy.shipment:Object.values(s.realEconomy.carrierJobs||{}).find(j=>j?.orderId===id);
export function leaseFreightCapacity(s){const e=s.realEconomy,m=s.maritime;if(!m)return;m.freightVehicles??=[];e.carrierJobs??={};
 const backlog=e.orders.filter(o=>o.state==='reserved').length+freightVehicles(s).filter(t=>['VEHICLE_BROKEN','OUT_OF_FUEL'].includes(t.reason)&&!t.assistanceId).length;
 if(backlog>=1&&m.freightVehicles.length<FREIGHT_LEASE.maximum){const i=m.freightVehicles.length,id='TRUCK_AL_'+String(i+2).padStart(2,'0');if(transferMoney(s,'WAREHOUSE','EXTERNAL',FREIGHT_LEASE.monthly,'freight-leases',e.nextTransaction,'FREIGHT_LEASE'))m.freightVehicles.push({id,vehicleModel:'AL_DELIVERY_01',owner:'EXTERNAL',operator:'WAREHOUSE',phase:'port',pos:{x:TRUCK_BAY.x+4*(i+1),z:TRUCK_BAY.z+15},last:{x:TRUCK_BAY.x+4*(i+1),z:TRUCK_BAY.z+15},bay:{x:TRUCK_BAY.x+4*(i+1),z:TRUCK_BAY.z+15},yaw:0,load:null,reason:null,fuelML:100000,leaseUntil:e.at+FREIGHT_LEASE.minutes});}
 for(const t of m.freightVehicles)if(t.leaseUntil<=e.at&&!t.economyJobId){if(transferMoney(s,'WAREHOUSE','EXTERNAL',FREIGHT_LEASE.monthly,'freight-leases',e.nextTransaction,'FREIGHT_LEASE')){t.leaseUntil=e.at+FREIGHT_LEASE.minutes;t.reason=null;}else t.reason='LEASE_PAYMENT_HOLD';}
}
export function validFreightCarriers(s){const e=s.realEconomy,rows=s.maritime?.freightVehicles;if(!rows)return true;if(!Array.isArray(rows)||rows.length>3||new Set(rows.map(t=>t.id)).size!==rows.length)return false;return rows.every((t,i)=>(t.vehicleModel===undefined||t.vehicleModel==='AL_DELIVERY_01')&&t.id==='TRUCK_AL_'+String(i+2).padStart(2,'0')&&['x','z'].every(k=>Number.isFinite(t.pos?.[k])&&Number.isFinite(t.last?.[k])&&Number.isFinite(t.bay?.[k]))&&Number.isSafeInteger(t.fuelML)&&t.fuelML>=0&&Number.isSafeInteger(t.leaseUntil)&&t.leaseUntil>=0&&(t.fuelMicroRemainder===undefined||Number.isSafeInteger(t.fuelMicroRemainder)&&t.fuelMicroRemainder>=0&&t.fuelMicroRemainder<1000))&&Object.keys(e.carrierJobs||{}).every(id=>rows.some(t=>t.id===id));}

// Gameplay fuel profile:300 microlitres/world unit; substeps carry the remainder instead of rounding every step up to a millilitre.
export const FREIGHT_FUEL_MICROLITRES_PER_UNIT=300;
export function freightFuelAfterTravel(t,distance){if(!Number.isFinite(distance)||distance<0)return null;const micro=(t.fuelMicroRemainder||0)+Math.round(distance*FREIGHT_FUEL_MICROLITRES_PER_UNIT),used=Math.floor(micro/1000),fuel=t.fuelML??100000;return used>fuel?null:{fuelML:fuel-used,fuelMicroRemainder:micro%1000};}

export function carrierFootprint(t){return !t.id||t.id==='TRUCK_AL_01'?[1.2,4.65]:[.725,2];}

export function freightMapActors(s){const e=s.realEconomy;if(!e)return[];return freightVehicles(s).flatMap(t=>{const j=t.id==='TRUCK_AL_01'?e.shipment:e.carrierJobs?.[t.id];if(!j)return[];const cargo=e.lots.filter(l=>t.economyLoad?.includes(l.id)&&l.qty>0);return[{id:t.id,name:(t.id==='TRUCK_AL_01'?'Xe cảng ':'Xe giao hàng ')+t.id,pos:{...t.pos},phase:j.phase,orderId:j.orderId,reason:t.reason||null,lotIds:cargo.map(l=>l.id),quantity:cargo.reduce((n,l)=>n+l.qty,0),path:j.path||[]}];});}
export function freightCameraPose(s,id,fraction=1){const t=freightVehicles(s).find(t=>t.id===id);if(!t)return null;const f=Math.max(0,Math.min(1,Number.isFinite(fraction)?fraction:1)),x=t.last.x+(t.pos.x-t.last.x)*f,z=t.last.z+(t.pos.z-t.last.z)*f;return{x,z,y:Math.max(groundHeight(x,z),x>=550&&Math.abs(z+192)<36?2.12:-100)};}
