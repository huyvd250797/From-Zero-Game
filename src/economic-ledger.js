import {accountCash} from './economic-accounting.js';
// Integer VND. PLAYER cash/bank remain owned by the existing Finance state.
const safe=n=>Number.isSafeInteger(n)&&n>=0;
export const playerLiquid=s=>s.cash+(s.personalFinance?.account||0)+(s.realEconomy?.bankMapped?0:(s.banking?.deposits||[]).reduce((n,d)=>n+d.principal,0));
export const balance=(s,id)=>{if(id==='PLAYER')return s.cash;if(id==='PLAYER_ACCOUNT')return s.personalFinance?.account||0;const a=s.realEconomy?.accounts[id];if(a?.ref==='population')return s.population?.people[a.subject]?.cash;if(a?.ref==='family-child')return s.family?.living?.children?.[a.subject.split(':').at(-1)]?.cash;if(a?.ref==='owned-business'){const b=s.business?.active;return b&&id==='OWNER_BUSINESS:'+b.started+':'+b.type?b.cash:0;}return a?.balance;};

function adjustAccount(s,id,delta){const a=s.realEconomy.accounts[id];if(a.ref==='owned-business'){s.business.active.cash+=delta;s.realEconomy.ownedBusinessLastCash??={};s.realEconomy.ownedBusinessLastCash[id]=s.business.active.cash;return;}if(a.ref==='population'||a.ref==='family-child'){const r=a.ref==='population'?s.population.people[a.subject]:s.family.living.children[a.subject.split(':').at(-1)];r.cash+=delta;if(delta>0)r.earned+=delta;else r.spent-=delta;return;}a.balance+=delta;}

export function totalMoney(s){return playerLiquid(s)+Object.keys(s.realEconomy.accounts).reduce((n,id)=>n+balance(s,id),0);}
function append(e,row){accountCash(e,row);e.ledger.push({id:e.nextTransaction++,...row});if(e.ledger.length>256)e.ledger.shift();}
const transitRefund=(delta,category,note)=>delta>0&&category==='INC_TEMP'&&/hoàn.*(?:vé|cước)/.test(String(note).toLowerCase());
export function legacyCashAllowed(s,delta,category,note){return !s.realEconomy||s.realEconomy.internal||!transitRefund(delta,category,note)||(balance(s,'TRANSIT')||0)>=delta;}
export function legacyCashBoundary(s,delta,category,note){const e=s.realEconomy;if(!e||e.internal)return;
 if(transitRefund(delta,category,note)){e.accounts.TRANSIT.balance-=delta;append(e,{at:s.minutes,payerId:'TRANSIT',payeeId:'PLAYER',amount:delta,currency:'VND',category:'TRANSIT_REFUND',reason:note,posted:true});return;}
 if(delta>0&&category==='INC_BUSINESS'&&s.business?.active){const b=s.business.active,id='OWNER_BUSINESS:'+b.started+':'+b.type;if(e.accounts[id]){append(e,{at:s.minutes,payerId:id,payeeId:'PLAYER',amount:delta,currency:'VND',category:'BUSINESS_DISTRIBUTION',reason:note});return;}}
 if(delta<0){const payee=category==='EXP_TRANSPORT'?(note.includes('năng lượng')?'FUEL':'TRANSIT'):['EXP_HEALTH','EXP_EDUCATION','EXP_FAMILY','EXP_BUSINESS','EXP_HOUSING','EXP_SERVICE'].includes(category)?'CITY':null;if(payee&&e.accounts[payee]){e.accounts[payee].balance-=delta;append(e,{at:s.minutes,payerId:'PLAYER',payeeId:payee,amount:-delta,currency:'VND',category:category==='EXP_TRANSPORT'&&/(alx|vé phà|xe buýt|taxi|cước)/i.test(note)?'TRANSIT_FARE':category,reason:note,posted:true});return;}}
 if(delta>0)e.money.sources+=delta;else e.money.sinks-=delta;
 append(e,{at:s.minutes,payerId:delta>0?'LEGACY_EXTERNAL:'+category:'PLAYER',payeeId:delta>0?'PLAYER':'LEGACY_EXTERNAL:'+category,amount:Math.abs(delta),category,reason:note,boundary:true});
}
export function transferMoney(s,from,to,amount,stream,sequence,category,playerChange,context=null){
 const e=s.realEconomy;if(!e||from===to||!safe(amount)||amount===0||!safe(sequence)||!sequence||!stream||!(from==='PLAYER'||from==='PLAYER_ACCOUNT'||e.accounts[from])||!(to==='PLAYER'||to==='PLAYER_ACCOUNT'||e.accounts[to])||sequence<=(e.committed[stream]||0))return false;
 if(Object.keys(e.committed).length>=128&&!Object.hasOwn(e.committed,stream))return false;
 const a=balance(s,from),b=balance(s,to);if(!safe(a)||!safe(b)||a<amount||!safe(b+amount))return false;
 // Validate everything before the synchronous commit. The injected legacy adapter keeps player Finance entries.
 e.internal=true;try{
  if(['PLAYER','PLAYER_ACCOUNT'].includes(from)||['PLAYER','PLAYER_ACCOUNT'].includes(to)){if(!playerChange||!playerChange(['PLAYER','PLAYER_ACCOUNT'].includes(from)?-amount:amount))return false;}
  if(!['PLAYER','PLAYER_ACCOUNT'].includes(from)){adjustAccount(s,from,-amount);}
  if(!['PLAYER','PLAYER_ACCOUNT'].includes(to)){adjustAccount(s,to,amount);}
  e.committed[stream]=sequence;
  append(e,{at:e.processingAt??s.minutes,payerId:from,payeeId:to,amount,currency:'VND',category,idempotencyKey:stream+':'+sequence,status:'committed',...(context?{relatedOrderId:context.relatedOrderId??null,relatedDepositId:context.relatedDepositId??null}:{})});
 }finally{delete e.internal;}
 return true;
}
export function moneyIssues(s){const e=s.realEconomy;if(!e)return [];const out=[];
 if(Object.keys(e.accounts).some(id=>!safe(balance(s,id))))out.push('negative-or-unsafe-account');
 if(totalMoney(s)!==e.money.opening+e.money.sources-e.money.sinks)out.push('money-reconciliation');
 if(new Set(e.ledger.map(t=>t.id)).size!==e.ledger.length)out.push('duplicate-transaction');
 return out;
}
export function metroNpcMoney(s,id,delta=0,sequence=0,refund=false,line='M1'){const e=s.realEconomy,key='NPC:'+id;if(!e?.accounts[key])return null;
 if(!delta)return balance(s,key);
 const amount=Math.abs(delta),stream=(refund?'metro-refund:':'metro-fare:')+line+':'+id;
 if(!transferMoney(s,refund?'TRANSIT':key,refund?key:'TRANSIT',amount,stream,sequence,'TRANSIT_FARE'))return false;
 return balance(s,key);
}

// Pay only an observed Metro commuter who completed the baseline 300-minute work visit.
export function payObservedWork(s,person,n,line){
 if(!s.realEconomy||person.age<18||!Number.isSafeInteger(person.dayPay)||person.dayPay<=0)return false;
 if(s.realEconomy.otherResidents?.[n.id]){s.realEconomy.otherResidents[n.id].commuterAuthority=true;s.realEconomy.otherResidents[n.id].workedMinutes=0;}const employer='EMPLOYER:'+person.work.id;
 return transferMoney(s,employer,'NPC:'+n.id,person.dayPay,'payroll:'+line+':'+n.id,n.day+1,'ATTENDED_SHIFT_PAY');
}
// Explicit outside boundary, currently used only to protect funded emergency service continuity.
export function declaredSource(s,to,amount,stream,sequence,reason){const e=s.realEconomy;if(!e?.accounts[to]||!safe(amount)||!amount||!safe(sequence)||sequence<=(e.committed[stream]||0)||!safe(e.accounts[to].balance+amount)||!safe(e.money.sources+amount))return false;
 e.accounts[to].balance+=amount;e.money.sources+=amount;e.committed[stream]=sequence;append(e,{at:e.processingAt??s.minutes,payerId:'DECLARED_SOURCE:'+reason,payeeId:to,amount,currency:'VND',category:reason,boundary:true,idempotencyKey:stream+':'+sequence});return true;
}

export function recordPostedTransfer(s,from,to,amount,category){const e=s.realEconomy;if(!e||!safe(amount)||!amount)return false;append(e,{at:e.processingAt??s.minutes,payerId:from,payeeId:to,amount,currency:'VND',category,posted:true});return true;}
