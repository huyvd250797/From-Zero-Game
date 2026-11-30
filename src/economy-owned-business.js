import {balance,recordPostedTransfer,declaredSource} from './economic-ledger.js';import{businessCost}from'./economic-accounting.js';
export const ownedBusinessId=b=>'OWNER_BUSINESS:'+b.started+':'+b.type;
function outsidePay(s,amount){const e=s.realEconomy,short=Math.max(0,amount-balance(s,'EXTERNAL'));if(short)declaredSource(s,'EXTERNAL',short,'outside-enterprise-contract',e.nextTransaction,'EXTERNAL_ENTERPRISE_SETTLEMENT');e.accounts.EXTERNAL.balance-=amount;}
export function mapOwnedBusiness(s,opening=false){const e=s.realEconomy,b=s.business?.active;if(!e||!b)return null;const id=ownedBusinessId(b);if(!e.accounts[id]){e.accounts[id]={id,kind:'owned-business',ref:'owned-business',subject:id};if(!opening)e.money.sources+=b.cash;recordPostedTransfer(s,'LEGACY_EXISTING_BUSINESS_BALANCE',id,b.cash,'OPENING_BALANCE');}e.ownedBusinessLastCash??={};e.ownedBusinessLastCash[id]??=b.cash;return id;}
export function ownedBusinessOpening(s,b,capital,cost){const e=s.realEconomy;if(!e)return;const id=ownedBusinessId(b);e.accounts[id]={id,kind:'owned-business',ref:'owned-business',subject:id};e.ownedBusinessLastCash??={};e.ownedBusinessLastCash[id]=b.cash;recordPostedTransfer(s,'PLAYER',id,capital,'BUSINESS_CAPITAL');if(cost){e.accounts.CITY.balance+=cost;recordPostedTransfer(s,id,'CITY',cost,'BUSINESS_SETUP');}}
export function ownedBusinessEntry(s,b,kind,cogs=0){const e=s.realEconomy;if(!e)return;const id=mapOwnedBusiness(s),delta=b.cash-e.ownedBusinessLastCash[id];if(cogs)businessCost(s,id,cogs);if(delta){
 if(kind==='funding')recordPostedTransfer(s,'PLAYER',id,delta,'BUSINESS_CAPITAL');
 else if(kind==='withdrawals'){} // cashChange already posts this internal distribution.
 else if(delta>0){outsidePay(s,delta);recordPostedTransfer(s,'EXTERNAL',id,delta,'LEGACY_ENTERPRISE_SALES');}
 else {const party=kind==='purchases'?'EXTERNAL':'CITY';e.accounts[party].balance-=delta;recordPostedTransfer(s,id,party,-delta,kind==='purchases'?'LEGACY_ENTERPRISE_PURCHASE':'LEGACY_ENTERPRISE_OPERATING');}
 }e.ownedBusinessLastCash[id]=b.cash;
}
export function ownedBusinessClosing(s,b,salvage,paid,returned){const e=s.realEconomy;if(!e)return;const id=ownedBusinessId(b);if(salvage){outsidePay(s,salvage);recordPostedTransfer(s,'EXTERNAL',id,salvage,'LEGACY_ENTERPRISE_SALES');}if(paid){e.accounts.CITY.balance+=paid;recordPostedTransfer(s,id,'CITY',paid,'LEGACY_ENTERPRISE_OPERATING');}if(returned)recordPostedTransfer(s,id,'PLAYER',returned,'BUSINESS_CAPITAL_RETURN');e.ownedBusinessLastCash[id]=0;}
