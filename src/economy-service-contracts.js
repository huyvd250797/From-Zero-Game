import {record} from './master-data.js';
import {balance,declaredSource,transferMoney} from './economic-ledger.js';
// Explicit gameplay policy for off-map service exports, not a deficit bailout.
// Orders are awarded before work; only observed completed labor can be invoiced.
export const SERVICE_POLICY=Object.freeze({version:1,maxBillableMinutesPerWorker:480,markupNumerator:3,markupDenominator:2,taxPercent:20,publicGrantPerResident:50000});
const eligible=new Set(['BTY_OFFICE','BTY_BANK','BTY_WAREHOUSE']);
const append=(e,row)=>{e.serviceHistory??=[];e.serviceHistory.push(row);if(e.serviceHistory.length>64)e.serviceHistory.shift();};
export function assignServiceOrder(s,c,w){const e=s.realEconomy;if(c.student||c.npc.age<18||!eligible.has(c.job.type))return null;
 const day=Math.floor(e.at/1440);if(w.serviceOrder?.day===day&&w.serviceOrder.providerId===w.employer)return w.serviceOrder;
 const job=record(w.jobId),minuteRate=job.pay/((job.payPeriod==='month'?30:1)*job.shiftMinutes);
 return w.serviceOrder={id:'SERVICE:'+c.id+':'+day+':'+w.employer,day,providerId:w.employer,customerId:'OFFMAP_SERVICE_CLIENTS',workerId:c.id,maximumMinutes:480,unitPrice:Math.ceil(minuteRate*SERVICE_POLICY.markupNumerator/SERVICE_POLICY.markupDenominator),completedMinutes:0,state:'awarded'};
}
export function settleServiceOrder(s,w){const e=s.realEconomy,o=w.serviceOrder;if(!o||o.state==='settled'||o.state==='cancelled')return false;
 const worked=Math.min(o.maximumMinutes,w.workedMinutes),amount=worked*o.unitPrice;
 if(!worked){o.state='cancelled';append(e,{...o,at:e.at,amount:0});return false;}
 e.accounts.OFFMAP_SERVICE_CLIENTS??={id:'OFFMAP_SERVICE_CLIENTS',kind:'outside-market',balance:0};
 // The external receivable is settled across the declared simulation boundary.
 if(!declaredSource(s,'OFFMAP_SERVICE_CLIENTS',amount,'service-export-receipts',e.nextTransaction,'OFFMAP_COMPLETED_SERVICE_RECEIVABLE'))return false;
 if(!transferMoney(s,'OFFMAP_SERVICE_CLIENTS',o.providerId,amount,'service-export-settlement',e.nextTransaction,'SERVICE_EXPORT'))throw Error('service receivable commit invariant');
 const tax=Math.floor(amount*SERVICE_POLICY.taxPercent/100);
 if(tax&&!transferMoney(s,o.providerId,'CITY',tax,'service-export-tax',e.nextTransaction,'SERVICE_TAX'))throw Error('service tax commit invariant');
 Object.assign(o,{completedMinutes:worked,state:'settled',amount,tax,settledAt:e.at});append(e,{...o});return true;
}
export function publicAppropriation(s,residents){const e=s.realEconomy,day=Math.floor(e.at/1440);if(e.publicAppropriationDay===day)return false;
 const amount=residents*SERVICE_POLICY.publicGrantPerResident;
 if(!Number.isSafeInteger(amount)||amount<=0)return false;
 if(!declaredSource(s,'CITY',amount,'outside-public-appropriation',day+1,'OFFMAP_DAILY_PUBLIC_APPROPRIATION'))return false;
 e.publicAppropriationDay=day;append(e,{id:'PUBLIC:'+day,day,state:'settled',amount,at:e.at,reason:'Population-based daily public budget, independent of cash deficit'});return true;
}
