import {tourismTick,validTourism,tourismReport} from './tourism.js';
import{economyDashboardTick}from'./economy-dashboard.js';
import{transportEconomyTick,transportCostIssues}from'./economy-transport-costs.js';
import{syncEnterpriseStock}from'./economy-enterprise-stock.js';
import{mapUnifiedResidents,residentEconomyTick,unifiedResidentIssues,householdBalances}from'./economy-residents.js';
import{presenceTick,presenceIssues}from'./economy-presence.js';
import{roadAssistanceTick}from'./economy-road-assistance.js';
import{planExports,exportIssues}from'./economy-exports.js';
import{continuityTick,continuityIssues,purchaseCommitments}from'./economy-continuity.js';
import {noteRetailDemand,retailRestockTarget,validRetailDemand} from './economy-retail-demand.js';
import {inCore} from './regional-world.js';
import {validEconomyExtensions} from './economy-extension-validation.js';
import {parkingTargets} from './driving.js';
import {roadAt} from './road-rules.js';
import {walkable} from './world.js';
import {freightStepAllowed,freightBaysReady,reserveFreightBays,releaseFreightBays} from './economy-road-safety.js';
import {freightVehicles,shipmentFor,leaseFreightCapacity,validFreightCarriers,freightFuelAfterTravel,carrierFootprint} from './economy-carriers.js';
import {mapOwnedBusiness} from './economy-owned-business.js';
import {economyEventsTick,productionDisruption,freightTargetClosed} from './economy-events.js';
import {economicIndicatorsTick,indicatorReport} from './economic-indicators.js';
import {businessCost,lotCost,businessSummary,validAccounting} from './economic-accounting.js';
import {citizenEconomyTick,validCitizenEconomy} from './economy-citizens.js';
import {restaurantTick,validRestaurants} from './economy-restaurants.js';
import {products,recipes} from './economic-catalog.js';
import {balance,totalMoney,transferMoney,moneyIssues} from './economic-ledger.js';
import {cashChange} from './survival-state.js';
import {places} from './world.js';
import {regionalRoster,residentEconomy} from './regional-population.js';
import {roadRoute} from './transport.js';
import {TRUCK_BAY,TRUCK_TERMINAL,WAREHOUSE} from './maritime.js';
const point=id=>{const p=places.find(p=>p.id===id);return p?{x:p.door[0],z:p.door[1]}:null;};
const safe=n=>Number.isSafeInteger(n)&&n>=0;
const log=(e,kind,data)=>{e.events.unshift({at:e.at,kind,...data});if(e.events.length>64)e.events.pop();};
export function initializeEconomy(s,retailCatalog=[]){
 if(s.realEconomy)return s.realEconomy;
 const e=s.realEconomy={version:1,at:s.minutes,nextLot:1,nextOrder:1,nextBatch:1,nextTransaction:1,accounts:{},locations:{},lots:[],book:{},orders:[],batches:[],ledger:[],committed:{},events:[],prices:{},demand:{},sold:{},nextScan:s.minutes,shipment:null,completed:0,seed:'LEGACY_OPENING_480',money:{opening:0,sources:0,sinks:0},lastContainer:0,lastFish:s.maritime?.landed||0};
 for(const id of ['FARM','FACTORY','WAREHOUSE','FUEL','TRANSIT','CITY','EXTERNAL'])e.accounts[id]={id,balance:id==='EXTERNAL'?1000000000:100000000,kind:'business'};
 for(const n of regionalRoster()){
  const old=[s.metro?.npc,...s.metro?.npcs||[],s.underground?.npc,...s.underground?.npcs||[]].find(p=>p?.id===n.id);
  e.accounts['NPC:'+n.id]={id:n.id,kind:'npc',balance:old?.cash??residentEconomy(n,s.minutes).cash};
  if(n.age>=18&&n.work&&!e.accounts['EMPLOYER:'+n.work.id])e.accounts['EMPLOYER:'+n.work.id]={id:n.work.id,balance:100000000,kind:'employer'};
 }
 const add=(id,owner,p,capacity)=>{if(p)e.locations[id]={id,owner,point:p,capacity};};
 add('FARM','FARM',point('south_farm'),500000);add('FACTORY','FACTORY',point('new_factory'),800000);add('WAREHOUSE','WAREHOUSE',point('warehouse'),1000000);
 add('FUEL','FUEL',point('warehouse'),500000);add('GATEWAY','EXTERNAL',{...TRUCK_TERMINAL},1000000000000);add('PORT_STORE','WAREHOUSE',{...WAREHOUSE},1000000);
 for(const [id,rows] of retailCatalog){const p=point(id);if(!p)continue;const owner='SHOP:'+id;e.accounts[owner]={id:owner,balance:10000000,kind:'retail'};add(id,owner,p,2000000);e.locations[id].products=rows.map(g=>g.id);
  for(const g of rows)issueLot(s,g.id,id,g.qty,'LEGACY_RETAIL_OPENING');
 }
 issueLot(s,'EC_SEED','FARM',12,'BIOLOGICAL_OPENING');issueLot(s,'EC_PADDY','FARM',10,'OPENING_HARVEST');
 issueLot(s,'EC_RESIN','FACTORY',8,'OPENING_RAW_MATERIAL');issueLot(s,'EC_CRUDE','FACTORY',80,'OPENING_RAW_MATERIAL');issueLot(s,'EC_FUEL','FUEL',100000,'OPENING_FUEL');
 for(const p of products.values())issueLot(s,p.id,'GATEWAY',10000,'EXTERNAL_MARKET_OPENING');
 mapOwnedBusiness(s,true);mapUnifiedResidents(s,true);e.money.opening=totalMoney(s);log(e,'opening',{reason:'Balances and finite lots seeded once; canonical inventory and player cash retained'});return e;
}
const book=(e,id)=>e.book[id]??={issued:0,produced:0,used:0,removed:0,spoiled:0};
export function quantity(s,location,product,available=true){return s.realEconomy?.lots.filter(l=>l.locationId===location&&l.productId===product&&l.qty>0&&(!l.expiryAt||l.expiryAt>s.realEconomy.at)&&(!available||!l.reservation)).reduce((n,l)=>n+l.qty,0)||0;}
export function usedMass(s,loc){return s.realEconomy.lots.filter(l=>l.locationId===loc).reduce((n,l)=>n+l.qty*products.get(l.productId).grams,0);}
export function issueLot(s,product,location,qty,reason,produced=false){
 const e=s.realEconomy,p=products.get(product),loc=e?.locations[location];if(!p||!loc||!safe(qty)||!qty||e.lots.length>=1024||usedMass(s,location)+qty*p.grams>loc.capacity)return null;
 const l={id:'LOT-'+e.nextLot++,productId:product,qty,unit:p.unit,ownerId:loc.owner,locationId:location,createdAt:e.at,expiryAt:p.expiry?e.at+p.expiry:null,reservation:null,originId:reason,costTotal:qty*Math.max(1,Math.round(p.base*.6))};e.lots.push(l);book(e,product)[produced?'produced':'issued']+=qty;return l;
}
function lots(s,location,product,reservation=null){return s.realEconomy.lots.filter(l=>l.locationId===location&&l.productId===product&&l.qty>0&&l.reservation===reservation&&(!l.expiryAt||l.expiryAt>s.realEconomy.at)).sort((a,b)=>(a.expiryAt??Infinity)-(b.expiryAt??Infinity)||a.createdAt-b.createdAt);}
export function consumeStock(s,location,product,qty,reason='removed',onCost=null){
 if(!safe(qty)||quantity(s,location,product)<qty)return false;
 let left=qty,cost=0;for(const l of lots(s,location,product)){const n=Math.min(left,l.qty),basis=lotCost(l,products.get(product)),draw=n===l.qty?basis:Number(BigInt(basis)*BigInt(n)/BigInt(l.qty));l.costTotal=basis-draw;cost+=draw;l.qty-=n;left-=n;if(!left)break;}book(s.realEconomy,product)[reason]+=qty;if(reason==='removed')businessCost(s,s.realEconomy.locations[location]?.owner,cost);onCost?.(cost);return true;
}
function reserve(s,location,product,qty,id){if(quantity(s,location,product)<qty)return null;const e=s.realEconomy,selected=[];let left=qty;
 for(const l of lots(s,location,product)){
  const n=Math.min(left,l.qty);let part=l;
  if(n<l.qty){if(e.lots.length>=1024){for(const a of selected)a.reservation=null;return null;}const basis=lotCost(l,products.get(product)),cost=Number(BigInt(basis)*BigInt(n)/BigInt(l.qty));l.qty-=n;l.costTotal=basis-cost;part={...l,id:'LOT-'+e.nextLot++,qty:n,costTotal:cost};e.lots.push(part);}
  part.reservation=id;selected.push(part);left-=n;if(!left)break;
 }return selected;
}
export function createOrder(s,from,to,product,qty,options={}){const e=s.realEconomy,a=e?.locations[from],b=e?.locations[to],p=products.get(product);if(!a||!b||a===b||!p||qty*p.grams>120000||!safe(qty)||!qty||e.orders.filter(o=>!['settled','cancelled'].includes(o.state)).length>=16)return null;
 if(e.orders.some(o=>o.from===from&&o.to===to&&o.product===product&&!['settled','cancelled'].includes(o.state)))return null;
 const incoming=e.orders.filter(o=>o.to===to&&!['settled','cancelled'].includes(o.state)).reduce((n,o)=>n+(o.qty-o.delivered)*products.get(o.product).grams,0);
 if(usedMass(s,to)+incoming+qty*p.grams>b.capacity)return null;
 const unit=options.unitPrice===undefined?Math.max(1,Math.round(p.base*.6)):options.unitPrice;if(!Number.isSafeInteger(unit)||unit<=0)return null;const total=unit*qty,freightFee=s.realEconomy.citizenEconomyInitialized&&b.owner!=='WAREHOUSE'?12000+Math.ceil(pathLength(route(a.point,b.point)||[])*20):0;if(!safe(total)||balance(s,b.owner)-purchaseCommitments(s,b.owner)<total+freightFee)return null;
 const o={id:e.nextOrder++,from,to,product,qty,unit,total,buyer:b.owner,supplier:a.owner,state:'waiting_stock',lots:[],at:e.at,delivered:0,freightFee,freightPaid:0,...(options.allowPartial?{allowPartial:true}: {})};
 const reservedQty=o.allowPartial?Math.min(qty,quantity(s,from,product)):qty,selected=reservedQty?reserve(s,from,product,reservedQty,'ORDER-'+o.id):null;if(selected){o.lots=selected.map(l=>l.id);o.reservedQty=reservedQty;o.state='reserved';}e.orders.push(o);log(e,'order',{orderId:o.id,from,to,product,qty});return o;
}
function scheduleFreightReturn(j,phase){if(j.path?.length>1&&['pickup','delivery'].includes(j.phase)){j.clearanceStop={...j.path.at(-1)};j.phase=phase;}else{j.phase=phase;j.path=null;}}
export function cancelOrder(s,id){const e=s.realEconomy,o=e?.orders.find(o=>o.id===id);if(!o||['settled','cancelled'].includes(o.state))return false;
 const j=shipmentFor(s,id),t=freightVehicles(s).find(t=>t.id===j?.vehicleId)||s.maritime?.truck,carried=e.lots.some(l=>l.reservation==='ORDER-'+id&&l.qty>0&&l.locationId===t?.id);
 for(const l of e.lots)if(l.reservation==='ORDER-'+id&&!carried)l.reservation=null;
 o.state='cancelled';o.reason='CANCELLED_BY_REQUEST';o.cancelledAt=e.at;if(j){scheduleFreightReturn(j,carried?'return-cargo':'return');if(!carried)t.economyLoad=null;}return true;}

function production(s){const e=s.realEconomy;
 for(const recipe of recipes){
  const staffed=e.citizenWallets!==undefined,workers=e.workforce?.counts?.[recipe.site]||0,required=recipe.biological?2:4,disruption=productionDisruption(s,recipe),rate=(staffed?Math.min(1,workers/required):1)*disruption.rate;
  e.productionStatus??={};e.productionStatus[recipe.id]={workers:staffed?workers:null,required:staffed?required:null,state:'idle'};
  let b=e.batches.find(b=>b.recipe===recipe.id&&b.state==='running');
  if(b&&(staffed||disruption.rate!==1||b.remaining!==undefined)){
   b.remaining??=Math.max(0,b.end-(b.lastWorkAt??e.at));
   const elapsed=Math.max(0,e.at-(b.lastWorkAt??e.at));b.lastWorkAt=e.at;
   b.remaining=Math.max(0,b.remaining-elapsed*(recipe.biological?disruption.rate:rate));
   b.end=e.at+Math.ceil(b.remaining/Math.max(.01,recipe.biological?disruption.rate:rate));
   if(rate>0)b.reason=null;
   if(rate===0){b.reason=disruption.reason||'waiting_workers';e.productionStatus[recipe.id].state=b.reason;continue;}
  }
  if(b&&e.at>=b.end){
   const outputMass=Object.entries(recipe.output).reduce((n,[id,q])=>n+q*products.get(id).grams,0);
   if(usedMass(s,recipe.owner)+outputMass>e.locations[recipe.owner].capacity||e.lots.length+Object.keys(recipe.output).length>1024){b.reason='waiting_storage';e.productionStatus[recipe.id].state='waiting_storage';continue;}
   let remainder=b.materialCost??Object.entries(recipe.input).reduce((sum,[id,n])=>sum+n*Math.round(products.get(id).base*.6),0);const totalCost=remainder,outputs=Object.entries(recipe.output);for(const [i,[id,n]]of outputs.entries()){const cost=i===outputs.length-1?remainder:Math.floor(totalCost*n*products.get(id).grams/outputMass),lot=issueLot(s,id,recipe.owner,n,'BATCH-'+b.id,true);lot.costTotal=cost;lot.batchId=b.id;remainder-=cost;}
   b.state='completed';b.completedAt=e.at;log(e,'production',{batchId:b.id,recipe:recipe.id});b=null;
  }
  if(b){e.productionStatus[recipe.id].state='running';continue;}
  if(rate===0){e.productionStatus[recipe.id].state=disruption.reason||'waiting_workers';continue;}
  if(Object.entries(recipe.input).some(([id,n])=>quantity(s,recipe.owner,id)<n)){e.productionStatus[recipe.id].state='waiting_material';continue;}
  const outputMass=Object.entries(recipe.output).reduce((n,[id,q])=>n+q*products.get(id).grams,0);
  if(usedMass(s,recipe.owner)+outputMass>e.locations[recipe.owner].capacity)continue;
  if(!transferMoney(s,recipe.owner,'CITY',500,'production:'+recipe.id,e.nextBatch,'OPERATING_COST'))continue;
  const inputs=[];for(const [id,qty] of Object.entries(recipe.input)){let remaining=qty;for(const l of lots(s,recipe.owner,id)){const n=Math.min(remaining,l.qty);if(n>0)inputs.push({lotId:l.id,productId:id,qty:n,originId:l.originId});remaining-=n;if(!remaining)break;}}
  let materialCost=0;for(const [id,n] of Object.entries(recipe.input))consumeStock(s,recipe.owner,id,n,'used',cost=>materialCost+=cost);
  e.batches.push({id:e.nextBatch++,recipe:recipe.id,started:e.at,end:e.at+recipe.minutes,state:'running',materialCost,inputs,...(staffed?{remaining:recipe.minutes,lastWorkAt:e.at}:{})});
 }
 if(e.batches.length>64)e.batches=e.batches.filter(b=>b.state==='running').concat(e.batches.filter(b=>b.state!=='running').slice(-48));
}
const pathLength=path=>path.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
function route(a,b){
 const bay=p=>[TRUCK_BAY.z,TRUCK_BAY.z+15].includes(p.z)&&p.x>=TRUCK_BAY.x&&p.x<=TRUCK_BAY.x+12;
 const dock=p=>p.x===154.5&&p.z===74,entry={x:146,z:74},exit={x:174,z:74};
 const start=dock(a)?exit:bay(a)?TRUCK_TERMINAL:a,end=dock(b)?entry:bay(b)?TRUCK_TERMINAL:b;
 const r=roadRoute(start,end,'VEH_TRUCK');if(!r?.path?.length&&Math.hypot(start.x-end.x,start.z-end.z)>1)return null;
 return [...(dock(a)?[a,exit]:bay(a)?[a,{x:a.x,z:-153},{x:557,z:-153},{x:557,z:-188},TRUCK_TERMINAL]:[a]),...(r?.path||[]),...(dock(b)?[entry,b]:bay(b)?[TRUCK_TERMINAL,{x:557,z:-188},{x:557,z:-153},{x:b.x,z:-153},b]:[b])];
}
export function freightBayIsOffRoad(t){const sy=Math.sin(t.yaw||0),cy=Math.cos(t.yaw||0),[width,length]=carrierFootprint(t);return [-1,0,1].every(a=>[-1,0,1].every(b=>{const p={x:t.pos.x+sy*a*length+cy*b*width,z:t.pos.z+cy*a*length-sy*b*width};return walkable(p.x,p.z)&&!roadAt(p);}));}
export function advanceFreightRoute(s,t,j,target){
 if(freightTargetClosed(s,target)){t.reason='INCIDENT_AT_DESTINATION';j.holdSince??=s.realEconomy.at;return false;}
 if(Math.hypot(t.pos.x-target.x,t.pos.z-target.z)<.01){t.last={...t.pos};t.pos={...target};delete t.roadWaitStartedAt;delete t.waitingForCarrier;return true;}
 if(j.path?.length===1&&Math.hypot(t.pos.x-target.x,t.pos.z-target.z)>.01)j.path=null;
 if(!j.path){j.path=route(t.pos,target);j.distance=0;if(!j.path){t.reason='NO_VALID_ROAD_ROUTE';t.roadWaitStartedAt??=s.realEconomy.at;j.holdSince??=s.realEconomy.at;return false;}}
 if(!s.realEconomy.fuelAccounting?.[t.id]){s.realEconomy.fuelAccounting??={};t.fuelML??=100000;s.realEconomy.fuelAccounting[t.id]={opening:t.fuelML,refuelled:0,burned:0,source:t.id==='TRUCK_AL_01'?'LEGACY_VEHICLE_FUEL_OPENING':'LEASE_INCLUDES_FUEL'};}t.last={...t.pos};t.lastYaw=t.yaw;let budget=6;
 while(budget>0&&j.path.length>1){const a=t.pos,b=j.path[1],d=Math.hypot(a.x-b.x,a.z-b.z),step=Math.min(d,budget,.5);
  if(!d){j.path.shift();continue;}
  const q={x:a.x+(b.x-a.x)*step/d,z:a.z+(b.z-a.z)*step/d};
  const reversing=[TRUCK_BAY.z,TRUCK_BAY.z+15].includes(target.z)&&target.x>=TRUCK_BAY.x&&target.x<=TRUCK_BAY.x+12&&Math.abs(a.x-target.x)<.001&&b.z===target.z&&q.z<a.z,heading=reversing?0:Math.atan2(b.x-a.x,b.z-a.z);const hold=freightStepAllowed(s,t,q,target,heading);if(hold){t.reason=hold;t.roadWaitStartedAt??=s.realEconomy.at;return false;}
  const fuel=freightFuelAfterTravel(t,step);if(!fuel){t.reason='OUT_OF_FUEL';return false;}
  if(s.realEconomy.fuelAccounting?.[t.id])s.realEconomy.fuelAccounting[t.id].burned+=(t.fuelML??100000)-fuel.fuelML;
  delete t.roadWaitStartedAt;delete t.waitingForCarrier;t.pos=q;t.yaw=heading;t.reversing=reversing;Object.assign(t,fuel);j.distance+=step;budget-=step;
  if(step>=d-.00001)j.path.shift();
 }
 const reached=Math.hypot(t.pos.x-target.x,t.pos.z-target.z)<.01;if(reached&&freightBayIsOffRoad(t))for(const [id,r]of Object.entries(s.realEconomy.junctionReservations||{}))if(r.owner===t.id)delete s.realEconomy.junctionReservations[id];return reached;
}
function freight(s,t=s.maritime?.truck){const e=s.realEconomy;if(!t||String(t.economyJobId||'').startsWith('ROAD_ASSIST_'))return;if((t.condition??100)<=0){t.reason='VEHICLE_BROKEN';return;}const bay=t.bay||TRUCK_BAY;
 e.fuelAccounting??={};if(!e.fuelAccounting[t.id]){t.fuelML??=100000;e.fuelAccounting[t.id]={opening:t.fuelML,refuelled:0,burned:0,source:t.id==='TRUCK_AL_01'?'LEGACY_VEHICLE_FUEL_OPENING':'LEASE_INCLUDES_FUEL'};log(e,'vehicle-fuel-opening',{vehicleId:t.id,quantity:t.fuelML,unit:'ml',source:e.fuelAccounting[t.id].source});}
 let j=e.shipment;
 if(!j){
  if(t.reason==='LEASE_PAYMENT_HOLD'||t.load||t.transfer||t.economyJobId||t.phase!=='port'||e.at<(t.economyNextAt||0))return;
  const candidate=[...e.orders].sort((a,b)=>Number(b.to==='FUEL')-Number(a.to==='FUEL')||a.at-b.at).find(o=>o.state==='reserved'&&(t.id!=='TRUCK_AL_01'||![o.from,o.to].some(id=>e.locations[id].hotelDelivery))&&(t.id!=='TRUCK_AL_01'||[o.from,o.to].every(id=>!inCore(e.locations[id].point.x,e.locations[id].point.z)))&&freightBaysReady(s,t,[e.locations[o.from].loadingBay||e.locations[o.from].point,e.locations[o.to].loadingBay||e.locations[o.to].point])),stops=candidate?[e.locations[candidate.from].point,e.locations[candidate.to].point,bay]:[];let previous=t.pos,required=2000;for(const p of stops){const r=route(previous,p);if(r)required+=Math.ceil(pathLength(r)*.5);previous=p;}
  if((t.fuelML??100000)<Math.min(100000,required)){if(quantity(s,'FUEL','EC_FUEL')<=0){t.reason='FUEL_STOCK_EMPTY';return;}if(!reserveFreightBays(s,t,[e.locations.FUEL.loadingBay||e.locations.FUEL.point]))return;e.shipment={orderId:null,vehicleId:t.id,phase:'refuel',path:null,distance:0};t.economyJobId='FUEL';return;}
  const o=candidate;if(!o)return;if(!reserveFreightBays(s,t,[e.locations[o.from].loadingBay||e.locations[o.from].point,e.locations[o.to].loadingBay||e.locations[o.to].point]))return;
  j=e.shipment={orderId:o.id,vehicleId:t.id,phase:'pickup',until:0,path:null,distance:0};t.economyJobId=o.id;o.vehicleId=t.id;o.state='assigned';
 }
 if(j.orderId===null){t.phase='toWarehouse';if(j.clearanceStop){if(advanceFreightRoute(s,t,j,j.clearanceStop)){j.path=null;delete j.clearanceStop;}return;}
  if(j.phase==='refuel'&&advanceFreightRoute(s,t,j,(e.locations.FUEL.loadingBay||e.locations.FUEL.point))){
   const qty=Math.min(100000-(t.fuelML||0),quantity(s,'FUEL','EC_FUEL'));
   if(qty<=0){t.reason='FUEL_STOCK_EMPTY';j.pendingFuel=true;j.phase='return';j.path=null;releaseFreightBays(s,t);return;}
   const affordable=Math.min(qty,Math.floor(balance(s,'WAREHOUSE')/products.get('EC_FUEL').base));if(affordable<=0){t.reason='FUEL_PAYMENT_HOLD';j.pendingFuel=true;j.phase='return';j.path=null;releaseFreightBays(s,t);return;}
   if(!transferMoney(s,'WAREHOUSE','FUEL',affordable*products.get('EC_FUEL').base,'truck-fuel',e.nextTransaction,'TRUCK_FUEL')){t.reason='FUEL_PAYMENT_HOLD';return;}
   consumeStock(s,'FUEL','EC_FUEL',affordable);t.fuelML+=affordable;e.fuelAccounting[t.id].refuelled+=affordable;j.phase='return';j.path=null;
  }
  if(j.phase==='return'&&advanceFreightRoute(s,t,j,bay)){t.phase='port';delete t.economyJobId;releaseFreightBays(s,t);if(e.portGate?.owner===t.id)e.portGate.owner=null;for(const [key,r]of Object.entries(e.junctionReservations||{}))if(r.owner===t.id)delete e.junctionReservations[key];e.shipment=null;}return;
 }
 const o=e.orders.find(o=>o.id===j.orderId);if(!o){t.reason='MISSING_ORDER_REFERENCE';return;}
 t.phase='toWarehouse';t.reason=null;
 if(j.holdSince!==undefined&&e.at-j.holdSince>=1440&&!['return','return-cargo','clearing-route'].includes(j.phase)){cancelOrder(s,o.id);o.reason='DELIVERY_TIMEOUT_RETURN';}
 if(!['return','return-cargo','clearing-route'].includes(j.phase)&&o.lots.some(id=>{const l=e.lots.find(l=>l.id===id);return !l||!l.qty;})){
  for(const l of e.lots)if(o.lots.includes(l.id)){l.reservation=null;if(l.locationId===t.id&&l.qty===0)l.locationId=o.from;}
  o.state='cancelled';o.reason='STOCK_EXPIRED';const phase=e.lots.some(l=>o.lots.includes(l.id)&&l.locationId===t.id&&l.qty>0)?'return-cargo':'return';scheduleFreightReturn(j,phase);if(phase==='return')t.economyLoad=null;
  log(e,'cancel',{orderId:o.id,reason:'Expired stock removed with spoilage record; no delivery or payment'});
 }
 if(j.clearanceStop){if(advanceFreightRoute(s,t,j,j.clearanceStop)){j.path=null;delete j.clearanceStop;}return;}
 if(j.phase==='pickup'&&advanceFreightRoute(s,t,j,e.locations[o.from].loadingBay||e.locations[o.from].point)){j.phase='loading';j.until=e.at+3;j.path=null;}
 if(j.phase==='loading'&&e.at>=j.until){
  const selected=e.lots.filter(l=>o.lots.includes(l.id));
  if(selected.reduce((n,l)=>n+l.qty,0)!==(o.reservedQty??o.qty)||selected.some(l=>l.expiryAt&&l.expiryAt<=e.at)){t.reason='RESERVED_STOCK_EXPIRED';return;}
  o.shipmentCount=(o.shipmentCount||0)+1;const shipmentId='SHIP-'+o.id+'-'+o.shipmentCount;j.shipmentId=shipmentId;for(const l of selected){l.locationId=t.id;l.shipmentId=shipmentId;l.orderId=o.id;}
  t.economyLoad=o.lots.slice();o.state='in_transit';j.phase='delivery';j.path=null;
 }
 if(j.phase==='delivery'&&advanceFreightRoute(s,t,j,e.locations[o.to].loadingBay||e.locations[o.to].point)){j.phase='unloading';j.until=e.at+3;j.path=null;}
 if(j.phase==='unloading'&&e.at>=j.until){
  const deliveredQty=o.reservedQty??o.qty,deliveredTotal=deliveredQty*o.unit;
  if(usedMass(s,o.to)+deliveredQty*products.get(o.product).grams>e.locations[o.to].capacity){t.reason='DESTINATION_FULL';j.holdSince??=e.at;return;}
  const freightDue=o.freightFee?Math.floor(o.freightFee*(o.delivered+deliveredQty)/o.qty)-(o.freightPaid||0):0;if(balance(s,o.buyer)<(o.buyer===o.supplier?0:deliveredTotal)+freightDue){t.reason='PAYMENT_HOLD';j.holdSince??=e.at;return;}
  if(o.buyer!==o.supplier&&!transferMoney(s,o.buyer,o.supplier,deliveredTotal,'orders',e.nextTransaction,'CARGO_DELIVERY'))throw Error('order settlement preflight');
  if(freightDue){if(!transferMoney(s,o.buyer,'WAREHOUSE',freightDue,'freight-service',e.nextTransaction,'FREIGHT_SERVICE'))throw Error('freight fee preflight');o.freightPaid=(o.freightPaid||0)+freightDue;}
  for(const l of e.lots.filter(l=>o.lots.includes(l.id))){if(o.buyer!==o.supplier){businessCost(s,o.supplier,lotCost(l,products.get(l.productId)));l.costTotal=l.qty*o.unit;}l.locationId=o.to;l.ownerId=o.buyer;l.reservation=null;l.transfers??=[];l.transfers.push({shipmentId:j.shipmentId||'LEGACY_SHIP_'+o.id,orderId:o.id,from:o.from,to:o.to,at:e.at,qty:l.qty});if(l.transfers.length>8)l.transfers.shift();}
  if(o.from==='FISH_PORT'&&s.maritime){s.maritime.sold+=deliveredQty;s.maritime.sales+=deliveredTotal;}
  if(o.to==='GATEWAY'){e.exported??={};e.exported[o.product]=(e.exported[o.product]||0)+deliveredQty;for(const l of e.lots.filter(l=>o.lots.includes(l.id))){book(e,l.productId).removed+=l.qty;l.qty=0;l.costTotal=0;}log(e,'external-export',{orderId:o.id,shipmentId:j.shipmentId,product:o.product,qty:deliveredQty,amount:deliveredTotal});}
  o.delivered+=deliveredQty;o.paid=(o.paid||0)+deliveredTotal;o.deliveredAt=e.at;o.lots=[];o.reservedQty=0;o.state=o.delivered===o.qty?'settled':'partially_delivered';if(o.state==='settled')e.completed++;t.economyLoad=null;j.phase='return';j.path=null;
 }
 if(j.phase==='return-cargo'&&advanceFreightRoute(s,t,j,e.locations[o.from].loadingBay||e.locations[o.from].point)){
  const carried=e.lots.filter(l=>o.lots.includes(l.id)&&l.locationId===t.id),mass=carried.reduce((n,l)=>n+l.qty*products.get(l.productId).grams,0);
  if(usedMass(s,o.from)+mass>e.locations[o.from].capacity){t.reason='RETURN_STORAGE_FULL';return;}
  for(const l of carried){l.locationId=o.from;l.reservation=null;}t.economyLoad=null;j.phase='return';j.path=null;
 }
 if(j.phase==='return'&&advanceFreightRoute(s,t,j,bay)){t.phase='port';delete t.economyJobId;releaseFreightBays(s,t);t.economyNextAt=e.at+90;if(e.portGate?.owner===t.id)e.portGate.owner=null;for(const [key,r]of Object.entries(e.junctionReservations||{}))if(r.owner===t.id)delete e.junctionReservations[key];e.shipment=null;}
}
function replenish(s){const e=s.realEconomy;
 const targets=[['FACTORY','EC_CASE',1,4],['FARM','EC_SEED',3,10],['FACTORY','EC_PADDY',10,20],['FACTORY','EC_RESIN',2,8],['FACTORY','EC_CRUDE',20,60],['FUEL','EC_FUEL',40000,100000],['PORT_STORE','EC_FUEL',10000,40000],...(e.locations.AIR_CARGO?[['AIR_CARGO','EC_FUEL',10000,40000]]:[])];
 for(const loc of Object.values(e.locations).filter(l=>l.id.startsWith('lot_')||l.owner.startsWith('SHOP:'))){for(const id of ['FOOD_MEAL','FOOD_WATER','ITM_RICE','ITM_EGG','ITM_VEG','ITM_WIPES','ITM_FISH'])if(loc.products?.includes(id)){const plan=retailRestockTarget(s,loc.id,products.get(id));if(plan&&quantity(s,loc.id,id)<plan.minimum)targets.push([loc.id,id,plan.minimum,plan.target]);}}
 const start=e.replenishCursor||0,ordered=[...targets.slice(start),...targets.slice(0,start)];e.replenishCursor=(start+1)%Math.max(1,targets.length);
 for(const [to,id,min,max] of ordered){if(quantity(s,to,id)>=min)continue;
  const candidates=(id==='EC_CASE'?['PORT_STORE','AIR_CARGO','GATEWAY']:id==='ITM_FISH'?['FISH_PORT','GATEWAY']:id==='EC_PADDY'?['FARM']:id==='ITM_RICE'||id==='ITM_WIPES'||id==='EC_FUEL'?['FACTORY','GATEWAY']:['GATEWAY']);
  const from=candidates.find(loc=>quantity(s,loc,id)>=max)||candidates.find(loc=>quantity(s,loc,id)>0);if(from)createOrder(s,from,to,id,max,{allowPartial:true});
 }
 if(quantity(s,'FACTORY','EC_BRAN')>=20)createOrder(s,'FACTORY','GATEWAY','EC_BRAN',20);
}
export function economyRetailAvailable(s,place,id){return s.realEconomy?quantity(s,place,id):null;}
export function economyRetailPrice(s,id,base){return Math.max(1,Math.round(base*(s.realEconomy?.prices[id]||1)));}
export function settleRetail(s,place,lines,receipt){const e=s.realEconomy;if(!e)return true;const owner=e.locations[place]?.owner;if(!owner)return false;
 const total=lines.reduce((n,l)=>n+l.qty*l.unit,0);if(lines.some(l=>quantity(s,place,l.id)<l.qty))return false;
 if(!transferMoney(s,'PLAYER',owner,total,'retail',receipt,'RETAIL',delta=>cashChange(s,delta,'EXP_FOOD','Mua hàng · '+place)))return false;
 for(const l of lines){for(let n=0;n<l.qty;n++)noteRetailDemand(s,place,l.id,true);consumeStock(s,place,l.id,l.qty);e.sold[l.id]=(e.sold[l.id]||0)+l.qty;}return true;
}
function externalSupply(s){const e=s.realEconomy;
 // Bounded paid supplier output outside An Lac, declared goods source, never a store refill.
 const dailyLimit=Math.max(24,Math.ceil(Object.keys(e.citizenWallets||{}).length/3));
 for(const p of products.values()){
  const limit=p.id==='EC_FUEL'?200000:({EC_CRUDE:200,EC_RESIN:64,EC_SEED:32,EC_CASE:24}[p.id]|| (p.expiry?dailyLimit:0));if(!limit||quantity(s,'GATEWAY',p.id,false)>=limit||e.lots.length>=1024)continue;
  const n=limit-quantity(s,'GATEWAY',p.id,false),cost=Math.max(1,Math.round(p.base*n*.02));
  if(usedMass(s,'GATEWAY')+n*p.grams>e.locations.GATEWAY.capacity)continue;
  if(!transferMoney(s,'EXTERNAL','CITY',cost,'external-supplier',e.nextTransaction,'EXTERNAL_GATEWAY_FEE'))continue;
  issueLot(s,p.id,'GATEWAY',n,'EXTERNAL_SUPPLIER_DAY_'+Math.floor(e.at/1440));log(e,'external-source',{product:p.id,qty:n,limitPerDay:dailyLimit,fee:cost});
 }
}
export function economyTick(s){const e=s.realEconomy;if(!e||e.at>=s.minutes)return;
 // life.js advances one minute at a time. No render/LOD data enters this simulation.
 try{for(const id of ['FUEL','WAREHOUSE'])if(e.locations[id])e.locations[id].loadingBay={x:154.5,z:74};for(const loc of Object.values(e.locations))if(loc.loadingBay===undefined){const bay=parkingTargets('VEH_TRUCK',loc.point).find(b=>b.distance<=30);loc.loadingBay=bay?{...bay.target}:null;}while(e.at<s.minutes){e.at++;e.processingAt=e.at;economyEventsTick(s);continuityTick(s);planExports(s);presenceTick(s);
  for(const l of e.lots)if(l.qty&&l.expiryAt&&l.expiryAt<=e.at){businessCost(s,l.ownerId,lotCost(l,products.get(l.productId)),'spoilage');l.costTotal=0;book(e,l.productId).spoiled+=l.qty;log(e,'spoil',{lotId:l.id,qty:l.qty});l.qty=0;}
  for(const o of e.orders)if(['waiting_stock','partially_delivered'].includes(o.state)&&!shipmentFor(s,o.id)){const qty=o.allowPartial?Math.min(o.qty-o.delivered,quantity(s,o.from,o.product)):o.qty-o.delivered,a=qty?reserve(s,o.from,o.product,qty,'ORDER-'+o.id):null;if(a){o.lots=a.map(l=>l.id);o.reservedQty=qty;o.state='reserved';}}
  if(e.at%1440===360)externalSupply(s);production(s);roadAssistanceTick(s);freight(s);leaseFreightCapacity(s);const primary=e.shipment;for(const t of s.maritime?.freightVehicles||[]){e.shipment=e.carrierJobs[t.id]||null;try{freight(s,t);}finally{e.carrierJobs[t.id]=e.shipment;e.shipment=primary;}}restaurantTick(s);tourismTick(s);syncEnterpriseStock(s);citizenEconomyTick(s);residentEconomyTick(s);if(e.citizenEconomyInitialized)transportEconomyTick(s);
  if(e.at>=e.nextScan){e.nextScan=e.at+30;e.lots=e.lots.filter(l=>l.qty>0);replenish(s);
   if(e.orders.length>64)pruneEconomicOrders(s);
  }
  economicIndicatorsTick(s);economyDashboardTick(s);
  if(e.at%1440===0)for(const p of products.values()){
   const stock=e.lots.filter(l=>l.productId===p.id&&l.locationId!=='GATEWAY'&&!l.reservation).reduce((n,l)=>n+l.qty,0),demand=(e.demand[p.id]||0)+e.orders.filter(o=>o.product===p.id&&!['settled','cancelled'].includes(o.state)).reduce((n,o)=>n+o.qty,0),target=Math.max(.75,Math.min(1.6,1+(demand-stock)/Math.max(40,stock)*.5));
   const old=e.prices[p.id]||1;e.prices[p.id]=Math.max(.75,Math.min(1.6,old+(target-old)*.15));e.demand[p.id]=0;
  }
 }}finally{delete e.processingAt;}
}
export function pruneEconomicOrders(s){const e=s.realEconomy,held=new Set([e.shipment,...Object.values(e.carrierJobs||{})].filter(Boolean).map(j=>j.orderId).filter(id=>id!==null));const required=e.orders.filter(o=>held.has(o.id)||!['settled','cancelled'].includes(o.state)),history=e.orders.filter(o=>!held.has(o.id)&&['settled','cancelled'].includes(o.state));e.orders=required.concat(required.length>=64?[]:history.slice(-(64-required.length)));}
export function economyIssues(s){const e=s.realEconomy;if(!e)return [];const out=[...moneyIssues(s),...continuityIssues(s),...exportIssues(s),...unifiedResidentIssues(s),...transportCostIssues(s),...presenceIssues(s)],ids=new Set();for(const t of freightVehicles(s)){const f=e.fuelAccounting?.[t.id];if(f&&f.opening+f.refuelled-f.burned!==t.fuelML)out.push('fuel-reconciliation:'+t.id);}for(const j of [e.shipment,...Object.values(e.carrierJobs||{})].filter(Boolean))if(j.orderId!==null&&!e.orders.some(o=>o.id===j.orderId))out.push('orphan-shipment:'+j.orderId);
 for(const l of e.lots){if(ids.has(l.id))out.push('duplicate-lot:'+l.id);ids.add(l.id);if(!safe(l.qty)||!e.accounts[l.ownerId]||!products.has(l.productId)||!e.locations[l.locationId]&&!freightVehicles(s).some(t=>t.id===l.locationId))out.push('invalid-lot:'+l.id);}
 for(const [id,b] of Object.entries(e.book)){const physical=e.lots.filter(l=>l.productId===id).reduce((n,l)=>n+l.qty,0);if(physical!==b.issued+b.produced-b.used-b.removed-b.spoiled)out.push('stock-reconciliation:'+id);}
 for(const loc of Object.values(e.locations))if(usedMass(s,loc.id)>loc.capacity)out.push('warehouse-capacity:'+loc.id);
 return out;
}
export function validRealEconomy(s){const e=s.realEconomy;if(e===undefined)return true;
 try{return validTourism(s)&&validRetailDemand(s)&&validEconomyExtensions(s)&&validFreightCarriers(s)&&validAccounting(s)&&validCitizenEconomy(s)&&validRestaurants(s)&&e.version===1&&!e.internal&&safe(e.nextBatch)&&e.nextBatch>0&&safe(e.nextTransaction)&&e.nextTransaction>0&&safe(e.money.opening)&&safe(e.money.sources)&&safe(e.money.sinks)&&e.ledger.every(t=>safe(t.id)&&t.id<e.nextTransaction&&safe(t.amount)&&typeof t.payerId==='string'&&typeof t.payeeId==='string')&&Object.values(e.committed).every(n=>safe(n)&&n>0)&&Object.values(e.book).every(b=>['issued','produced','used','removed','spoiled'].every(k=>safe(b[k])))&&safe(e.at)&&e.at<=s.minutes&&safe(e.nextLot)&&e.nextLot>0&&safe(e.nextOrder)&&e.nextOrder>0&&e.lots.length<=1024&&e.orders.length<=64&&e.batches.length<=64&&e.ledger.length<=256&&Object.keys(e.committed).length<=128&&economyIssues(s).filter(x=>x!=='money-reconciliation').length===0;}catch{return false;}}
export function economyReport(s){const e=s.realEconomy;if(!e)return null;return {tourism:tourismReport(s),at:e.at,accounts:Object.keys(e.accounts).length,money:{...e.money,current:totalMoney(s)},lots:e.lots.length,orders:e.orders,production:e.batches,productionStatus:e.productionStatus||{},citizens:e.citizenWallets||{},otherResidents:e.otherResidents||{},households:householdBalances(s),presence:e.presence||{},completed:e.completed,shipment:e.shipment,carrierJobs:e.carrierJobs||{},freightVehicles:freightVehicles(s).map(t=>({id:t.id,pos:{...t.pos},job:t.economyJobId??null,fuelML:t.fuelML??null,leaseUntil:t.leaseUntil??null,reason:t.reason??null,roadWaitStartedAt:t.roadWaitStartedAt??null,waitingForCarrier:t.waitingForCarrier??null,blockedBy:t.blockedBy??null})),junctionReservations:e.junctionReservations||{},loadingReservations:e.loadingReservations||{},serviceHistory:e.serviceHistory||[],fuelAccounting:e.fuelAccounting||{},exports:e.exports||null,roadAssistance:e.roadAssistance||null,continuity:e.continuity||null,transportCosts:e.transportCosts||null,retailForecast:e.retailForecast||null,retailDemand:e.retailDemand||{},labor:{unemployed:Object.values(e.citizenWallets||{}).filter(w=>w.unemployed).length,suspended:Object.values(e.citizenWallets||{}).filter(w=>w.employmentHold).length,revision:e.employmentRevision||0},locations:Object.values(e.locations).map(l=>({...l,used:usedMass(s,l.id)})),ledger:e.ledger,events:e.events,prices:e.prices,market:[...products.values()].map(p=>({id:p.id,name:p.name,unit:p.unit,basePrice:p.base,price:economyRetailPrice(s,p.id,p.base)})),issues:economyIssues(s),indicators:indicatorReport(s),businesses:businessSummary(e,s),gpuTiming:null};}
