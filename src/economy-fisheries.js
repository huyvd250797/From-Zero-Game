import {PORTS} from './maritime-chart.js';
import {issueLot,quantity,consumeStock} from './real-economy.js';
import {transferMoney} from './economic-ledger.js';
import {cashChange,itemCount} from './survival-state.js';
import {config} from './master-data.js';
// One baseline catch unit maps explicitly to one canonical ITM_FISH portion (500g gameplay).
export function ensureFishery(s){const e=s.realEconomy;if(!e)return false;
 e.accounts.FISHERY??={id:'FISHERY',kind:'fishery',balance:0};
 e.locations.FISH_PORT??={id:'FISH_PORT',owner:'FISHERY',point:{...PORTS.fish.shore},capacity:500000,products:['ITM_FISH']};
 if(e.fishOpening===undefined){e.fishOpening=s.maritime?.landed||0;const unsold=Math.max(0,(s.maritime?.landed||0)-(s.maritime?.sold||0));if(unsold)receiveFish(s,unsold,'LEGACY_UNSOLD_FISH');}
 return true;
}
export function receiveFish(s,qty,origin='FISH_BOAT_LANDING'){
 const e=s.realEconomy;if(!e||!Number.isSafeInteger(qty)||qty<=0)return false;
 if(!e.locations.FISH_PORT){ensureFishery(s);}
 const lot=issueLot(s,'ITM_FISH','FISH_PORT',qty,origin);if(!lot)return false;
 lot.createdAt=s.minutes;lot.expiryAt=s.minutes+2880;lot.vesselId=s.maritime?.ships.fish.id;return true;
}
export function fishAvailable(s){return s.realEconomy?quantity(s,'FISH_PORT','ITM_FISH'):null;}
export function buyFish(s){if(!s.realEconomy||!ensureFishery(s)||fishAvailable(s)<1||itemCount(s)>=config.inventoryCapacity||Math.hypot(s.pos.x-PORTS.fish.shore.x,s.pos.z-PORTS.fish.shore.z)>3)return false;
 const n=structuredClone(s),e=n.realEconomy;
 if(!transferMoney(n,'PLAYER','FISHERY',29000,'fish-retail',e.nextTransaction,'FISH_RETAIL',d=>cashChange(n,d,'EXP_FOOD','Hải sản tàu Bình Minh 06')))return false;
 if(!consumeStock(n,'FISH_PORT','ITM_FISH',1))return false;
 n.maritime.sold++;n.maritime.retail=(n.maritime.retail||0)+1;n.maritime.sales+=29000;n.inventory.ITM_FISH=(n.inventory.ITM_FISH||0)+1;
 Object.assign(s,n);return true;
}
