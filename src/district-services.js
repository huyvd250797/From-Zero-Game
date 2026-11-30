import {places} from './world.js';import {cashChange} from './survival-state.js';import {advanceTime} from './life.js';import {transferMoney} from './economic-ledger.js';import {incarcerated} from './recovery-state.js';import {ended} from './aging-state.js';import {driving} from './transport-state.js';
export const districtServices=Object.freeze([
 Object.freeze({id:'rest',label:'Nghỉ tại sảnh',cost:15000,minutes:30,field:'energy',gain:22}),
 Object.freeze({id:'wash',label:'Sử dụng phòng vệ sinh',cost:5000,minutes:10,field:'hygiene',gain:25})
]);
export function useDistrictService(s,id,key){const p=places.find(p=>p.id===id&&p.renewal),a=districtServices.find(a=>a.id===key);
 if(!p||!a||driving(s)||ended(s)||incarcerated(s)||Math.hypot(s.pos.x-p.door[0],s.pos.z-p.door[1])>2.5||s.cash<a.cost)return false;
 const n=structuredClone(s),pay=d=>cashChange(n,d,'EXP_SUPPLIES',p.name+' · '+a.label);
 if(n.realEconomy?!transferMoney(n,'PLAYER','CITY',a.cost,'district-service',n.realEconomy.nextTransaction,'DISTRICT_SERVICE',pay):!pay(-a.cost))return false;
 n[a.field]=Math.min(100,n[a.field]+a.gain);advanceTime(n,a.minutes);Object.assign(s,n);return true;
}
