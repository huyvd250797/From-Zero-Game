import {issueLot,usedMass} from './real-economy.js';import {transferMoney,balance} from './economic-ledger.js';
import {AIR_CARGO_GATE} from './airport-layout.js';
// Existing container.units/ULD.units map to explicit 20kg EC_CASE units, not one container=1kg.
export function receiveFreight(s,c,mode){const e=s.realEconomy;if(!e||!c||!Number.isSafeInteger(c.units)||c.units<=0)return false;
 if(c.economyLotId)return true;
 const id=mode==='air'?'AIR_CARGO':'PORT_STORE';
 if(id==='AIR_CARGO')e.locations.AIR_CARGO??={id,owner:'WAREHOUSE',point:{...AIR_CARGO_GATE},capacity:1000000,products:['EC_CASE']};
 const loc=e.locations[id],amount=c.units*24000;if(!loc||e.lots.length>=1024||usedMass(s,id)+c.units*20000>loc.capacity||balance(s,loc.owner)<amount)return false;
 if(!transferMoney(s,loc.owner,'EXTERNAL',amount,'freight-import',e.nextTransaction,'FREIGHT_IMPORT'))return false;
 const lot=issueLot(s,'EC_CASE',id,c.units,(mode==='air'?'AIR_ULD_':'SEA_CONTAINER_')+c.id);if(!lot)throw Error('Freight handoff preflight invariant');
 lot.containerId=mode==='sea'?c.id:null;lot.airCargoId=mode==='air'?c.id:null;lot.flightId=c.flight||null;c.economyLotId=lot.id;return true;
}
