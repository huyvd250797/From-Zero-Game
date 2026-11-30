import{observedCitizenFare}from'./economy-transport-costs.js';
import{buyFromEnterprise}from'./economy-enterprise-stock.js';
import{arrivedForEconomy}from'./economy-presence.js';
import{payrollLiquidity}from'./economy-continuity.js';
import {noteRetailDemand} from './economy-retail-demand.js';
import {planLaborDay,applyEmployment,payEssentialSupport} from './economy-labor-market.js';
import {assignServiceOrder,settleServiceOrder,publicAppropriation} from './economy-service-contracts.js';
import {record,catalogs} from './master-data.js';
import {citizenRoster,citizenSchedule,scheduledCitizens} from './scheduled-citizens.js';
import {products} from './economic-catalog.js';
import {quantity,consumeStock,economyRetailPrice} from './real-economy.js';
import {balance,transferMoney} from './economic-ledger.js';
import {places,districts} from './world.js';
import {MAX_DISTRICT_RESIDENTS} from './city-evolution.js';
const budgets={student:65000,budget:95000,middle:170000,affluent:360000};
function opening(e,id,amount,kind){if(e.accounts[id])return;e.accounts[id]={id,balance:amount,kind};e.money.sources+=amount;e.ledger.push({id:e.nextTransaction++,at:e.at,payerId:'LEGACY_OPENING_CAPITAL',payeeId:id,amount,currency:'VND',category:'OPENING_CAPITAL',boundary:true,reason:'One-time mapping of existing citizen/business into real economy'});if(e.ledger.length>256)e.ledger.shift();}
export function initializeCitizenEconomy(s){const e=s.realEconomy;if(!e)return;if(e.citizenEconomyInitialized&&e.citizenWallets){mapCoreHouseholds(s);return;}
 e.citizenWallets??={};
 for(const c of citizenRoster(s.minutes)){if(e.citizenWallets[c.id])continue;
  const budget=budgets[c.npc.wealth]||95000;opening(e,'NPC:'+c.id,budget,'npc');
  const owner=({new_factory:'FACTORY',factory:'FACTORY',south_farm:'FARM',warehouse:'WAREHOUSE'})[c.job.id]||e.locations[c.job.id]?.owner||(['BTY_SCHOOL','BTY_HOSPITAL','BTY_CLINIC','BTY_LIBRARY'].includes(c.job.type)?'CITY':'EMPLOYER:'+c.job.id);
  if(owner!=='CITY')opening(e,owner,100000000,'employer');
  const assigned=catalogs.Employers.find(a=>a.building===c.job.masterId)?.jobs?.[0];
  const jobId=c.teacher?'JOB_TEACHER':c.job.type==='BTY_FACTORY'?'JOB_WORKER':c.job.type==='BTY_FARM'?'JOB_FARMER':['BTY_SHOP','BTY_MALL'].includes(c.job.type)?'JOB_CASHIER':c.job.type==='BTY_CAFE'?'JOB_CAFE_SHIFT':assigned||(['BTY_HOSPITAL','BTY_CLINIC'].includes(c.job.type)?'JOB_NURSE':c.job.type==='BTY_BANK'?'JOB_ACCOUNT':c.job.type==='BTY_OFFICE'?'JOB_SALES':c.job.type==='BTY_WAREHOUSE'?'JOB_WAREHOUSE_SHIFT':'JOB_TEMP');
  e.citizenWallets[c.id]={id:c.id,employer:owner,jobId,day:Math.floor(s.minutes/1440),workedMinutes:0,lastSample:null,dayPaid:-1,arrears:0,purchaseDay:-1,inventory:{},lastReceipt:null,spent:0,earned:0,budget};
 }
 e.citizenEconomyInitialized=true;mapCoreHouseholds(s);
}
export function updateRetailForecast(s,roster,day){const e=s.realEconomy,revision=e.employmentRevision||0;if(e.retailForecast?.day===day&&e.retailForecast.revision===revision)return;const requests={},add=(place,id)=>{requests[place]??={};requests[place][id]=(requests[place][id]||0)+1;};for(const c of roster){const w=e.citizenWallets[c.id];if(!w)continue;for(const leg of citizenSchedule(c,day)){const loc=e.locations[leg.place];if(!loc)continue;if(leg.purchase&&loc.products?.includes(leg.purchase)&&balance(s,'NPC:'+c.id)>=economyRetailPrice(s,leg.purchase,products.get(leg.purchase).base))add(leg.place,leg.purchase);if(leg.label==='Ăn trưa'){const item=['FOOD_MEAL','FOOD_NOODLES','FOOD_BREAD'].find(id=>loc.products?.includes(id)&&economyRetailPrice(s,id,products.get(id).base)<=Math.min(w.budget,balance(s,'NPC:'+c.id)));if(item)add(leg.place,item);}}}e.retailForecast={day,revision,requests};}
export function citizenEconomyTick(s){const e=s.realEconomy;if(!e?.citizenWallets||e.at%5)return;
 const day=Math.floor(e.at/1440),minute=e.at%1440,roster=citizenRoster(e.at,s),rows=scheduledCitizens(e.at,s),byId=new Map(rows.map(n=>[n.id,n]));publicAppropriation(s,roster.length);updateRetailForecast(s,roster,day);
 e.workforce={at:e.at,counts:{}};for(const c of roster){const n=byId.get(c.id);if(c.npc.age>=18&&!c.student&&!e.citizenWallets[c.id]?.employmentHold&&!e.citizenWallets[c.id]?.unemployed&&n?.activity==='work'&&arrivedForEconomy(s,c.id,n.place)&&n.inside&&n.place===c.job.id)e.workforce.counts[c.job.id]=(e.workforce.counts[c.job.id]||0)+1;}
 for(const c of roster){const w=e.citizenWallets[c.id],n=byId.get(c.id);if(!w||!n||!arrivedForEconomy(s,c.id,n.place))continue;
  if(w.mobilityDay!==day){w.mobilityDay=day;const cash=balance(s,'NPC:'+c.id);const usesBus=citizenSchedule(c,day).some(l=>l.journey);w.travelModeOverride=(c.vehicle==='BUS'||usesBus)&&(cash<14000||w.pendingFare)?'walk':c.vehicle==='TAXI'&&(cash<100000||w.pendingFare)?cash>=14000&&!w.pendingFare?'BUS':'walk':null;}observedCitizenFare(s,w,n);
  w.payrollDebts??=w.arrears?{[w.employer]:w.arrears}:{};
  if(w.day!==day){settleServiceOrder(s,w);
   if(w.workedMinutes>0&&c.npc.age>=18&&!c.student){const job=record(w.jobId||'JOB_TEMP');w.payrollDebts[w.employer]=(w.payrollDebts[w.employer]||0)+Math.floor(Math.min(480,w.workedMinutes)*job.pay/((job.payPeriod==='month'?30:1)*job.shiftMinutes));}
   w.day=day;w.workedMinutes=0;
  }
  for(const [employer,owed] of Object.entries(w.payrollDebts)){const payment=Math.min(owed,payrollLiquidity(s,employer));if(payment>0&&transferMoney(s,employer,'NPC:'+c.id,payment,'core-payroll',e.nextTransaction,'ATTENDED_SHIFT_PAY')){w.earned+=payment;w.payrollDebts[employer]-=payment;w.dayPaid=day;}if(!w.payrollDebts[employer])delete w.payrollDebts[employer];}w.arrears=Object.values(w.payrollDebts).reduce((a,b)=>a+b,0);
  const job=record(w.jobId||'JOB_TEMP'),dailyWage=Math.floor(480*job.pay/((job.payPeriod==='month'?30:1)*job.shiftMinutes));
  w.employmentHold=(w.payrollDebts[w.employer]||0)>=dailyWage*7;if(w.employmentHold)w.reason='EMPLOYER_PAYROLL_SUSPENDED';
  applyEmployment(s,w);if(!w.unemployed)assignServiceOrder(s,c,w);
  if(w.lastSample!==e.at&&!w.employmentHold&&!w.unemployed&&c.npc.age>=18&&!c.student&&n.activity==='work'&&n.inside&&n.place===c.job.id)w.workedMinutes+=5;
  w.lastSample=e.at;payEssentialSupport(s,c,w);
  if(n.activity==='eat'&&!n.moving&&w.lunchDay!==day){
   const loc=e.locations[n.place],p=places.find(p=>p.id===n.place),stay=citizenSchedule(c,day).find(l=>l.label==='Ăn trưa'&&l.place===n.place&&minute>=l.start+10&&minute<l.end);
   if(loc&&p&&stay&&Math.hypot(n.pos.x-p.door[0],n.pos.z-p.door[1])<=2.5){
    const options=['FOOD_MEAL','FOOD_NOODLES','FOOD_BREAD'].filter(id=>loc.products?.includes(id)).map(id=>({id,price:economyRetailPrice(s,id,products.get(id).base)}));
    const food=options.find(a=>quantity(s,n.place,a.id)>0&&a.price<=w.budget&&balance(s,'NPC:'+c.id)>=a.price);
    if(food&&transferMoney(s,'NPC:'+c.id,loc.owner,food.price,'core-retail',e.nextTransaction,'NPC_MEAL')){
     if(!consumeStock(s,n.place,food.id,1))throw Error('NPC meal preflight invariant');
     noteRetailDemand(s,n.place,food.id,true);w.lunchDay=day;w.spent+=food.price;w.lastConsumption={item:food.id,at:e.at,location:n.place};w.lastReceipt={item:food.id,amount:food.price,place:n.place,at:e.at};e.demand[food.id]=(e.demand[food.id]||0)+1;
    }else if(w.unmetLunchDay!==day&&options.length){const id=options[0].id;noteRetailDemand(s,n.place,id,false);e.demand[id]=(e.demand[id]||0)+1;w.unmetLunchDay=day;w.reason='MEAL_UNAVAILABLE_OR_UNAFFORDABLE';}
   }
  }
  if(['shop','eat','work'].includes(n.activity)&&!n.moving&&w.enterprisePurchaseDay!==day){const sale=buyFromEnterprise(s,c.id,n.place,w.budget);if(sale){w.enterprisePurchaseDay=day;w.lastReceipt=sale;w.spent+=sale.amount;w.inventory[sale.item]=(w.inventory[sale.item]||0)+1;}}
  if(n.activity==='shop'&&!n.moving&&w.purchaseDay!==day){
   const visit=citizenSchedule(c,day).find(l=>l.purchase&&l.place===n.place&&minute>=l.start&&minute<l.end),sku=products.get(visit?.purchase),loc=e.locations[n.place],p=places.find(p=>p.id===n.place);
   if(!sku||!loc||!p||Math.hypot(n.pos.x-p.door[0],n.pos.z-p.door[1])>2.5)continue;
   if((w.inventory[sku.id]||0)>=4)continue;
   const price=economyRetailPrice(s,sku.id,sku.base);
   if(quantity(s,n.place,sku.id)<1){if(w.unmetPurchaseDay!==day){noteRetailDemand(s,n.place,sku.id,false);e.demand[sku.id]=(e.demand[sku.id]||0)+1;w.unmetPurchaseDay=day;}w.reason='OUT_OF_STOCK';continue;}
   if(price>w.budget||balance(s,'NPC:'+c.id)<price){w.reason='INSUFFICIENT_BUDGET';continue;}
   if(!transferMoney(s,'NPC:'+c.id,loc.owner,price,'core-retail',e.nextTransaction,'NPC_RETAIL'))continue;
   if(!consumeStock(s,n.place,sku.id,1))throw Error('NPC checkout stock preflight invariant');
   noteRetailDemand(s,n.place,sku.id,true);w.inventory[sku.id]=(w.inventory[sku.id]||0)+1;w.purchaseDay=day;w.spent+=price;w.reason=null;w.lastReceipt={item:sku.id,amount:price,place:n.place,at:e.at};e.demand[sku.id]=(e.demand[sku.id]||0)+1;
  }
  if(n.inside&&n.place===c.home.id){w.usedAtDay??={};for(const id of Object.keys(w.inventory)){const product=products.get(id),interval=id==='ITM_WIPES'?7:1,consumable=product?.expiry||id.startsWith('PRD_')||['ITM_RICE','ITM_WIPES'].includes(id);if(consumable&&w.inventory[id]>0&&day-(w.usedAtDay[id]??-interval)>=interval){w.inventory[id]--;w.usedAtDay[id]=day;w.lastConsumption={item:id,at:e.at,location:c.home.id};if(!w.inventory[id])delete w.inventory[id];}}}
 }
 planLaborDay(s,roster);
}
export function validCitizenEconomy(s){const e=s.realEconomy;if(!e||e.citizenWallets===undefined)return true;const keys=Object.keys(e.citizenWallets);if(keys.length>MAX_DISTRICT_RESIDENTS*districts.length)return false;const int=n=>Number.isSafeInteger(n)&&n>=0;return keys.every(id=>{const w=e.citizenWallets[id];return w&&w.id===id&&id.startsWith('BG_')&&e.accounts['NPC:'+id]&&e.accounts[w.employer]&&int(w.workedMinutes)&&int(w.arrears)&&int(w.spent)&&int(w.earned)&&int(w.budget)&&int(w.day)&&(w.payrollDebts===undefined||Object.entries(w.payrollDebts).every(([id,n])=>e.accounts[id]&&int(n))&&Object.values(w.payrollDebts).reduce((a,b)=>a+b,0)===w.arrears)&&(w.employmentHold===undefined||typeof w.employmentHold==='boolean')&&Object.entries(w.inventory).every(([sku,n])=>products.has(sku)&&int(n)&&n<=4);});}

function mapCoreHouseholds(s){const e=s.realEconomy;if(e.coreHouseholdsMapped)return;e.households??={};for(const c of citizenRoster(e.at,s)){const h=e.households[c.home.id]??={id:c.home.id,members:[]};if(!h.members.includes(c.id))h.members.push(c.id);}e.coreHouseholdsMapped=true;}
