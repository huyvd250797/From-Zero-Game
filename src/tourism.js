import {setupHotelOperations,hotelStaffDay,hotelStaffPresent,hotelCleaningTick,hotelOperationsReport} from './tourism-operations.js';
import {ALX,AIRCRAFT,DESTINATION} from './airport-layout.js';
import {PORTS,FARE,vesselSpecs} from './maritime-chart.js';
import {config} from './master-data.js';
import {HOTELS,hotelById,hotelRooms} from './tourism-catalog.js';
import {regionalPlace} from './regional-world.js';
import {regionalRoute} from './regional-navigation.js';
import {balance,transferMoney} from './economic-ledger.js';
import {cashChange} from './survival-state.js';
import {driving} from './transport-state.js';
import {climateAt} from './dynamic-climate.js';
import {flag} from './coastal-water.js';
import {quantity,consumeStock,createOrder,issueLot} from './real-economy.js';
import {products} from './economic-catalog.js';
import {businessCost} from './economic-accounting.js';
const DAY=1440, MAX=12, ESCROW='TOURISM_ESCROW', WALLET='TOURISM_GUESTS',owner=id=>'HOTEL:'+id;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const now=s=>s.realEconomy?.processingAt??s.minutes;
const point=id=>{if(id==='ALX')return {x:ALX.x,z:ALX.z};if(id==='PORT_AH')return {...PORTS.mainland.shore};const p=regionalPlace(id);return p&&{x:p.door[0],z:p.door[1]};};
const near=(s,id)=>{const p=point(id);return p&&!driving(s)&&Math.hypot(s.pos.x-p.x,s.pos.z-p.z)<=2.5;};
const terminal=b=>['cancelled','completed','no-show'].includes(b.status);
const pay=(s,a,b,value,category)=>value===0||transferMoney(s,a,b,value,'tourism',s.realEconomy.nextTransaction,category,d=>cashChange(s,d,d<0?'EXP_RENT':'INC_TEMP','Du lịch · '+category));
const routes=new Map();
function path(a,b,mode='walk'){const key=a+'>'+b+':'+mode;if(!routes.has(key)){const start=point(a),end=point(b),r=start&&end&&regionalRoute(start,end,mode==='taxi'?'VEH_CAR':'walk');const rows=r?.path?.length?[start,...r.path]:null;routes.set(key,rows&&Math.hypot(rows.at(-1).x-end.x,rows.at(-1).z-end.z)<.1?rows:null);}return routes.get(key);}
function distance(rows){return rows.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-rows[i].x,p.z-rows[i].z),0);}
function duration(a,b,mode='walk'){const rows=path(a,b,mode);return rows?Math.max(2,Math.ceil(distance(rows)/Math.max(1,(mode==='taxi'?8:1.5)*config.realSecondsPerMinute))):null;}
function taxiFare(a,b){const rows=path(a,b,'taxi');return rows?12000+Math.ceil(distance(rows)*120):null;}
function pose(a,b,f,mode='walk'){const rows=path(a,b,mode);if(!rows)return null;let d=distance(rows)*Math.max(0,Math.min(1,f));for(let i=1;i<rows.length;i++){const p=rows[i-1],q=rows[i],len=Math.hypot(q.x-p.x,q.z-p.z);if(d<=len&&len)return {pos:{x:p.x+(q.x-p.x)*d/len,z:p.z+(q.z-p.z)*d/len},yaw:Math.atan2(q.x-p.x,q.z-p.z)};d-=len;}return {pos:rows.at(-1),yaw:0};}
export function initTourism(s){const e=s.realEconomy;if(!e)return null;if(e.tourism){setupHotelOperations(s);return e.tourism;}const t=e.tourism={next:1,lastDay:-1,bookings:[],guests:[],dirty:{},reviews:{},arrivals:0,departures:0};for(const id of [ESCROW,WALLET,...HOTELS.map(h=>owner(h.id))])e.accounts[id]={id,kind:id===WALLET?'npc':'business',balance:0};for(const h of HOTELS){if(!point(h.id))continue;e.locations[h.id]={id:h.id,owner:owner(h.id),point:point(h.id),capacity:120000,products:['ITM_WIPES','FOOD_WATER']};pay(s,'EXTERNAL',owner(h.id),3000000,'HOTEL_OPENING_CAPITAL');
 // Finite opening provisioning at migration, not a simulated delivery. Debit hotel and remove the same units from external stock.
 for(const [product,count] of [['ITM_WIPES',24],['FOOD_WATER',12]]){const p=products.get(product);if(e.lots.length>=1024||quantity(s,'GATEWAY',product)<count)continue;const price=p.base*count;if(pay(s,owner(h.id),'EXTERNAL',price,'HOTEL_OPENING_STOCK')&&consumeStock(s,'GATEWAY',product,count,'removed')){const l=issueLot(s,product,h.id,count,'HOTEL_OPENING_PROVISION');if(l)l.costTotal=price;}}}
setupHotelOperations(s);return t;}
export function offers(s,id,start,nights,guests=1){const h=hotelById(id),t=s.realEconomy?.tourism;if(!h||!int(start)||!Number.isInteger(nights)||nights<1||nights>14||!Number.isInteger(guests)||guests<1||guests>4||start<now(s)||start>now(s)+30*DAY)return [];const end=start+nights*DAY;const busy=t?.bookings.filter(b=>b.hotel===id&&!terminal(b))||[];const rooms=hotelRooms(h);const occupancy=busy.filter(b=>b.start<end&&b.end+60>start).length/rooms.length;const month=new Date(Date.UTC(config.startYear,0,1)+start*60000).getUTCMonth();const factor=(month>=5&&month<=7?1.15:1)*(1+occupancy*.25);return rooms.filter(r=>r.capacity>=guests&&!(t?.dirty[r.id])&&!busy.some(b=>b.room===r.id&&b.start<end+60&&b.end+60>start)).map(r=>({...r,total:Math.round(r.price*factor)*nights}));}
export function bookRoom(s,id,start,nights,guests,roomId,expected,guest='PLAYER'){const t=initTourism(s);if(!t||t.next!==expected||t.bookings.filter(b=>!terminal(b)).length>=48||guest==='PLAYER'&&t.bookings.some(b=>b.guest==='PLAYER'&&!terminal(b)&&b.start<start+nights*DAY&&b.end>start))return null;const r=offers(s,id,start,nights,guests).find(x=>x.id===roomId);const g=guest==='PLAYER'?null:t.guests.find(x=>x.id===guest);if(!r||guest!=='PLAYER'&&(!g||g.budget<r.total||g.booking))return null;if(!pay(s,guest==='PLAYER'?'PLAYER':WALLET,ESCROW,r.total,'HOTEL_PREPAY'))return null;if(g)g.budget-=r.total;const b={id:t.next++,hotel:id,room:r.id,guest,guests,start,end:start+nights*DAY,total:r.total,status:'reserved'};t.bookings.push(b);prune(t);if(g)g.booking=b.id;return b;}
function refund(s,b,status){const t=s.realEconomy.tourism,g=t.guests.find(g=>g.id===b.guest);if(b.status!=='reserved'||!pay(s,ESCROW,b.guest==='PLAYER'?'PLAYER':WALLET,b.total,'HOTEL_REFUND'))return false;if(g)g.budget+=b.total;b.status=status;return true;}
export function cancelBooking(s,id){const b=s.realEconomy?.tourism?.bookings.find(b=>b.id===id);return !!b&&b.guest==='PLAYER'&&refund(s,b,'cancelled');}
function checkIn(s,b){const t=s.realEconomy.tourism,n=now(s);if(b.status!=='reserved'||n<b.start||n>=b.end||t.dirty[b.room]||t.bookings.some(x=>x.id!==b.id&&x.room===b.room&&x.status==='occupied'))return false;if(!pay(s,ESCROW,owner(b.hotel),b.total,'HOTEL_STAY'))return false;b.status='occupied';b.inAt=n;return true;}
export function playerCheckIn(s,id){const b=s.realEconomy?.tourism?.bookings.find(b=>b.id===id);return !!b&&b.guest==='PLAYER'&&near(s,b.hotel)&&checkIn(s,b);}
function checkout(s,b){if(b.status!=='occupied')return false;b.status='completed';b.outAt=now(s);s.realEconomy.tourism.dirty[b.room]={hotel:b.hotel,readyAt:now(s)+60};return true;}
export function playerCheckOut(s,id){const b=s.realEconomy?.tourism?.bookings.find(b=>b.id===id);return !!b&&b.guest==='PLAYER'&&near(s,b.hotel)&&checkout(s,b);}
export function reviewStay(s,id,rating){const t=s.realEconomy?.tourism,b=t?.bookings.find(b=>b.id===id);if(!b||b.guest!=='PLAYER'||b.status!=='completed'||b.rating||!Number.isInteger(rating)||rating<1||rating>5)return false;rate(t,b,rating);return true;}
function rate(t,b,rating){b.rating=rating;const r=t.reviews[b.hotel]??={count:0,sum:0};r.count++;r.sum+=rating;}
function move(g,from,to,n,stage,mode='walk'){const d=duration(from,to,mode);if(!d)return false;Object.assign(g,{from,to,since:n,until:n+d,stage,mode});return true;}
function admit(s,h,n,arrival){const t=s.realEconomy.tourism,gateway=arrival.gateway;const inboundTaxi=taxiFare(gateway,h.id),outboundTaxi=taxiFare(h.id,gateway);if(t.guests.length>=MAX||!inboundTaxi||!outboundTaxi||!duration(h.id,h.attraction)||!duration(h.attraction,h.id))return false;
 const start=n+duration(gateway,h.id,'taxi'),r=offers(s,h.id,start,2,1)[0];if(!r)return false;const budget=r.total+450000+2*arrival.fare+inboundTaxi+outboundTaxi;
 if(!pay(s,'EXTERNAL',WALLET,budget,'TOURISM_VISITOR_FUNDS'))return false;const g={id:'TOURIST_'+t.next,budget,hotel:h.id,booking:null,stage:'arrival',meals:0,gateway,inbound:{mode:arrival.mode,vehicle:arrival.vehicle,trip:arrival.trip,at:n},fare:arrival.fare};t.guests.push(g);
 if(!bookRoom(s,h.id,start,2,1,r.id,t.next,g.id)){pay(s,WALLET,'EXTERNAL',budget,'TOURISM_UNUSED_FUNDS');t.guests.pop();return false;}
 if(!pay(s,WALLET,'TRANSIT',arrival.fare,'TRANSIT_FARE'))throw Error('Tourism fare preflight');g.budget-=arrival.fare;if(!pay(s,WALLET,'TRANSIT',inboundTaxi,'TRANSIT_FARE'))throw Error('Tourism taxi preflight');g.budget-=inboundTaxi;move(g,gateway,h.id,n,'arrival','taxi');t.arrivals++;return true;
}
// Admit only when an existing passenger plane or ferry actually reaches its terminal. No time-only spawning.
function arrivalTick(s,t,n,day){const o=t.operations;if(o.arrivalDay!==day){o.arrivalDay=day;o.admittedHotels=[];}
 const events=[];const planes=s.aviation?.planes||[];
 for(const p of planes)if(AIRCRAFT[p.i]?.seats&&p.arrived===n&&p.phase==='parked'&&p.flight)events.push({mode:'air',gateway:'ALX',vehicle:p.id,trip:p.flight,fare:DESTINATION.fare,capacity:AIRCRAFT[p.i].seats-2});
 const f=s.maritime?.ships?.ferry;if(f?.phase==='berth'&&f.port==='mainland'&&f.arrivedAt===n)events.push({mode:'sea',gateway:'PORT_AH',vehicle:f.id,trip:f.id+':'+f.trip,fare:FARE,capacity:vesselSpecs.ferry.capacity-2});
 for(const event of events){if(o.lastArrivalTrip?.[event.vehicle]===event.trip)continue;(o.lastArrivalTrip??={})[event.vehicle]=event.trip;let used=0;
  for(const h of HOTELS)if(used<event.capacity&&!o.admittedHotels.includes(h.id)&&admit(s,h,n,event)){o.admittedHotels.push(h.id);used++;}
 }
}
function depart(s,g,h,n){const gateway=g.gateway||h.gateway,fare=g.inbound?taxiFare(h.id,gateway):null;if(fare&&g.budget>=fare+g.fare&&pay(s,WALLET,'TRANSIT',fare,'TRANSIT_FARE')){g.budget-=fare;return move(g,h.id,gateway,n,'departure','taxi');}return move(g,h.id,gateway,n,'departure');}
function finishDeparture(s,t,g){if(!pay(s,WALLET,'EXTERNAL',g.budget,'TOURISM_UNUSED_FUNDS'))return false;t.guests.splice(t.guests.indexOf(g),1);t.departures++;return true;}
function transportDeparture(s,t,g,n){if(!g.inbound)return finishDeparture(s,t,g);const air=g.inbound.mode==='air';
 if(g.stage==='departure'){g.stage='await-departure';g.until=n;}
 if(g.stage==='await-departure'){
  let trip=null,vehicle=null,cap=0;
  if(air){const p=s.aviation?.planes.find(p=>AIRCRAFT[p.i]?.seats&&p.phase==='boarding'&&n-p.since<6);if(p){trip=p.flight;vehicle=p.id;cap=AIRCRAFT[p.i].seats-2;}}
  else{const f=s.maritime?.ships?.ferry;if(f?.phase==='berth'&&f.port==='mainland'){trip=f.id+':'+(f.trip+1);vehicle=f.id;cap=vesselSpecs.ferry.capacity-2;}}
  if(trip&&t.guests.filter(x=>x.outbound?.trip===trip&&x.outbound?.vehicle===vehicle).length<cap&&g.budget>=g.fare&&pay(s,WALLET,'TRANSIT',g.fare,'TRANSIT_FARE')){g.budget-=g.fare;g.outbound={trip,vehicle,at:n};g.stage='onboard';g.until=n;}
 }
 if(g.stage==='onboard'){
  if(air){const p=s.aviation?.planes.find(p=>p.id===g.outbound.vehicle);if(p?.flight===g.outbound.trip&&p.phase==='offworld')return finishDeparture(s,t,g);}
  else{const f=s.maritime?.ships?.ferry;if(f?.id===g.outbound.vehicle&&f.phase==='berth'&&f.port==='island'&&f.id+':'+f.trip===g.outbound.trip)return finishDeparture(s,t,g);}
 }
 return false;
}
export function tourismTick(s){const t=initTourism(s);if(!t)return;const n=now(s),day=Math.floor(n/DAY);
 hotelStaffDay(s,n);arrivalTick(s,t,n,day);
 for(const b of t.bookings){if(b.status==='reserved'&&n>=b.end)refund(s,b,'no-show');if(b.status==='occupied'&&n>=b.end&&b.guest==='PLAYER')checkout(s,b);}
 for(const g of [...t.guests]){const b=t.bookings.find(b=>b.id===g.booking),h=hotelById(g.hotel);if(!b||!h)continue;
 if(g.stage==='arrival'&&n>=g.until){if(hotelStaffPresent(s,h.id,'reception',n).length&&checkIn(s,b)){g.stage='inside';g.until=n+90;}else if(terminal(b))depart(s,g,h,n);}
 if(g.stage==='inside'&&n>=b.end){checkout(s,b);rate(t,b,g.meals?4:3);depart(s,g,h,n);}
 else if(g.stage==='inside'&&n>=g.until&&n%DAY>=480&&n%DAY<900&&n+duration(h.id,h.attraction)+120+duration(h.attraction,h.id)<b.end&&g.lastVisit!==day&&flag(climateAt(n))!=='red'){g.lastVisit=day;if(g.budget>=20000&&quantity(s,h.id,'FOOD_WATER')&&pay(s,WALLET,owner(h.id),20000,'HOTEL_SERVICE')){g.budget-=20000;consumeStock(s,h.id,'FOOD_WATER',1,'used',c=>businessCost(s,owner(h.id),c));g.meals++;}move(g,h.id,h.attraction,n,'outing');}
 if(g.stage==='outing'&&n>=g.until){g.stage='attraction';g.until=n+120;}
 if(g.stage==='attraction'&&(n>=g.until||flag(climateAt(n))==='red'))move(g,h.attraction,h.id,n,'return');
 if(g.stage==='return'&&n>=g.until){g.stage='inside';g.until=n+60;}
 if(['departure','await-departure','onboard'].includes(g.stage)&&n>=g.until)transportDeparture(s,t,g,n);
 }
 hotelCleaningTick(s,n);
 if(n%60===0){for(const h of HOTELS)for(const product of ['ITM_WIPES','FOOD_WATER'])if(s.realEconomy.locations[h.id]?.loadingBay&&s.realEconomy.orders.filter(o=>!['settled','cancelled'].includes(o.state)).length<12&&quantity(s,h.id,product)<4&&!s.realEconomy.orders.some(o=>o.to===h.id&&o.product===product&&!['settled','cancelled'].includes(o.state)))createOrder(s,'GATEWAY',h.id,product,12,{allowPartial:true});}
 prune(t);
}
function prune(t){if(t.bookings.length>120){const live=new Set(t.guests.map(g=>g.booking));const keep=t.bookings.filter(b=>!terminal(b)||live.has(b.id));const room=Math.max(0,120-keep.length);t.bookings=keep.concat(room?t.bookings.filter(b=>terminal(b)&&!live.has(b.id)).slice(-room):[]);}}
export function touristActors(s,minute){const t=s.realEconomy?.tourism;if(!t)return [];return t.guests.flatMap(g=>{if(['inside','await-departure','onboard'].includes(g.stage))return [];const p=g.stage==='attraction'?{pos:point(g.to),yaw:0}:pose(g.from,g.to,(minute-g.since)/Math.max(1,g.until-g.since),g.mode||'walk');if(!p?.pos)return [];const riding=g.mode==='taxi'&&minute<g.until&&g.stage!=='attraction';return [{...p,id:g.id,name:'Khách du lịch '+g.id.split('_').at(-1),npc:{id:g.id,name:'Khách du lịch '+g.id.split('_').at(-1),age:28,gender:Number(g.id.split('_').at(-1))%2?'female':'male',color:'#0f766e',behavior:'leisure'},age:28,walkRate:1,role:'Khách du lịch',color:'#0f766e',status:g.stage==='attraction'?'Tham quan':g.stage==='departure'?'Rời khu du lịch':'Di chuyển',moving:g.stage!=='attraction'&&minute<g.until,active:true,inside:false,mode:riding?'ride':'walk',vehicleId:riding?'TAXI':null,vehicleDistance:riding?distance(path(g.from,g.to,'taxi'))*Math.max(0,Math.min(1,(minute-g.since)/Math.max(1,g.until-g.since))):0,activity:g.stage==='attraction'||minute>=g.until?'idle':riding?'ride':'walk',tourist:true}];});}
export function tourismReport(s){const t=s.realEconomy?.tourism;return {active:t?.guests.length||0,arrivals:t?.arrivals||0,departures:t?.departures||0,limit:MAX,hotels:HOTELS.map(h=>{const b=t?.bookings.filter(b=>b.hotel===h.id)||[],r=t?.reviews[h.id];return {...h,total:hotelRooms(h).length,occupied:b.filter(b=>b.status==='occupied').length,reserved:b.filter(b=>b.status==='reserved').length,dirty:Object.values(t?.dirty||{}).filter(d=>d.hotel===h.id).length,review:r?.count?r.sum/r.count:null,operations:hotelOperationsReport(s,h.id),supplyStatus:s.realEconomy?.locations[h.id]?.loadingBay?'ORDER_ENABLED':'WAIT_VALID_LOADING_BAY',wipes:quantity(s,h.id,'ITM_WIPES'),water:quantity(s,h.id,'FOOD_WATER'),balance:balance(s,owner(h.id))||0};})};}
export function validTourism(s){const e=s.realEconomy,t=e?.tourism;if(t===undefined)return true;try{const ids=new Set(),guests=new Set(t.guests.map(g=>g.id));if(!int(t.next)||t.next<1||!Number.isInteger(t.lastDay)||t.guests.length>MAX||guests.size!==t.guests.length||t.bookings.length>120||!int(t.arrivals)||!int(t.departures)||t.arrivals-t.departures!==t.guests.length)return false;for(const b of t.bookings){const h=hotelById(b.hotel),r=h&&hotelRooms(h).find(r=>r.id===b.room);if(!r||!int(b.id)||!b.id||b.id>=t.next||ids.has(b.id)||!int(b.start)||!int(b.end)||b.end<=b.start||b.end-b.start>14*DAY||!int(b.total)||!b.total||!Number.isInteger(b.guests)||b.guests<1||b.guests>r.capacity||!['reserved','occupied','completed','cancelled','no-show'].includes(b.status)||!terminal(b)&&b.guest!=='PLAYER'&&!guests.has(b.guest)||b.rating!==undefined&&(!Number.isInteger(b.rating)||b.rating<1||b.rating>5))return false;ids.add(b.id);if(!terminal(b)&&t.bookings.some(x=>x.id!==b.id&&!terminal(x)&&x.room===b.room&&x.start<b.end+60&&x.end+60>b.start))return false;}if(!t.guests.every(g=>int(g.budget)&&hotelById(g.hotel)&&t.bookings.some(b=>b.id===g.booking&&b.guest===g.id)&&['arrival','inside','outing','attraction','return','departure','await-departure','onboard'].includes(g.stage)&&int(g.until)&&(g.mode===undefined||['walk','taxi'].includes(g.mode))))return false;if(t.operations!==undefined&&(!Number.isInteger(t.operations.staffDay)||!int(t.operations.cleaned)))return false;if(t.guests.some(g=>g.inbound&&(!['air','sea'].includes(g.inbound.mode)||!['ALX','PORT_AH'].includes(g.gateway)||!int(g.fare)||typeof g.inbound.trip!=='string'||typeof g.inbound.vehicle!=='string'||!int(g.inbound.at)||g.stage==='onboard'&&(!g.outbound||typeof g.outbound.trip!=='string'||typeof g.outbound.vehicle!=='string'))))return false;return balance(s,ESCROW)===t.bookings.filter(b=>b.status==='reserved').reduce((n,b)=>n+b.total,0)&&balance(s,WALLET)===t.guests.reduce((n,g)=>n+g.budget,0)&&Object.entries(t.dirty).every(([id,d])=>hotelById(d.hotel)&&hotelRooms(hotelById(d.hotel)).some(r=>r.id===id)&&int(d.readyAt));}catch{return false;}}
