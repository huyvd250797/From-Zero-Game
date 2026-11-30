import {config} from './master-data.js';
const revenue=new Set(['HOTEL_STAY','HOTEL_SERVICE','OPERATOR_FUEL','OPERATOR_ELECTRICITY','OPERATOR_MAINTENANCE','OWNED_RETAIL','FREIGHT_EXPORT','ROADSIDE_REPAIR_SERVICE','RETAIL','NPC_RETAIL','NPC_MEAL','FISH_RETAIL','CARGO_DELIVERY','TRANSIT_FARE','DISTRICT_SERVICE','EXTERNAL_GATEWAY_FEE','OPERATING_COST','LOAN_INTEREST','TRUCK_FUEL','EMERGENCY_RESPONSE','LEGACY_ENTERPRISE_SALES','SAVINGS_PROVIDER_YIELD','HOME_RENT','SERVICE_EXPORT','FREIGHT_SERVICE']);
const operating=new Set(['OPERATOR_FUEL','OPERATOR_ELECTRICITY','OPERATOR_STAFF','OPERATOR_MAINTENANCE','ROADSIDE_REPAIR_SERVICE','ROADSIDE_FUEL_LOAD','OPERATING_COST','ATTENDED_SHIFT_PAY','TRUCK_FUEL','SAVINGS_INTEREST','EXTERNAL_GATEWAY_FEE','EMERGENCY_RESPONSE','BUSINESS_SETUP','LEGACY_ENTERPRISE_OPERATING','SERVICE_TAX','FREIGHT_LEASE','FREIGHT_SERVICE','ESSENTIAL_SUPPORT']);
const fields=['cashIn','cashOut','revenue','costOfGoods','operatingCost','prepaid','refunds','spoilage'];
const empty=()=>Object.fromEntries(fields.map(k=>[k,0]));
function targets(e,id,at){if(!e.accounts[id]||e.accounts[id].kind==='npc')return [];
 e.businessBooks??={};const b=e.businessBooks[id]??={...empty(),months:{},years:{}};
 const date=new Date(Date.UTC(config.startYear,0,1)+at*60000),month=date.toISOString().slice(0,7),year=month.slice(0,4);
 b.months[month]??=empty();b.years[year]??=empty();
 for(const keys of [Object.keys(b.months).sort().slice(0,-13),Object.keys(b.years).sort().slice(0,-10)])for(const key of keys)delete (key.length===7?b.months:b.years)[key];
 return [b,b.months[month],b.years[year]];
}
function add(e,id,at,values){for(const b of targets(e,id,at))for(const [k,v]of Object.entries(values))b[k]+=v;}
export function accountCash(e,t){const at=t.at;
 add(e,t.payerId,at,{cashOut:t.amount,...(operating.has(t.category)?{operatingCost:t.amount}:{}),...(t.category==='MEAL_REFUND'?{prepaid:-t.amount,refunds:t.amount}:{}),...(t.category==='TRANSIT_REFUND'?{revenue:-t.amount,refunds:t.amount}:{})});
 add(e,t.payeeId,at,{cashIn:t.amount,...(revenue.has(t.category)?{revenue:t.amount}:{}),...(t.category==='MEAL_PREPAY'?{prepaid:t.amount}:{})});
}
export function businessCost(s,owner,amount,kind='costOfGoods'){if(!amount)return;add(s.realEconomy,owner,s.realEconomy.processingAt??s.minutes,{[kind]:amount});}
export function earnMeal(s,owner,amount){add(s.realEconomy,owner,s.minutes,{revenue:amount,prepaid:-amount});}
export function lotCost(l,product){return l.costTotal??l.qty*Math.max(1,Math.round(product.base*.6));}
export function businessSummary(e,s=null){return Object.entries(e.businessBooks||{}).map(([id,b])=>({id,...b,profit:b.revenue-b.costOfGoods-b.operatingCost-b.spoilage,cash:e.accounts[id]?.ref==='owned-business'?(s?.business?.active&&id==='OWNER_BUSINESS:'+s.business.active.started+':'+s.business.active.type?s.business.active.cash:0):e.accounts[id]?.balance??null}));}

export function validAccounting(s){const e=s.realEconomy;if(!e)return true;return (!e.businessBooks||Object.entries(e.businessBooks).every(([id,b])=>e.accounts[id]&&fields.every(k=>Number.isSafeInteger(b[k]))&&Object.keys(b.months).length<=13&&Object.keys(b.years).length<=10&&[...Object.values(b.months),...Object.values(b.years)].every(p=>fields.every(k=>Number.isSafeInteger(p[k])))))&&e.lots.every(l=>l.costTotal===undefined||Number.isSafeInteger(l.costTotal)&&l.costTotal>=0);}
