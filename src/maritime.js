import{refuelOperator}from'./economy-transport-costs.js';
import{advanceFreightRoute}from'./real-economy.js';
import{loadExport,updateExportCustody,settleExport}from'./economy-exports.js';
import {receiveFreight} from './economy-freight-handoff.js';
import {ensureFishery,receiveFish,buyFish} from './economy-fisheries.js';
import {maritimeNpcBusy,maritimeNpcTick,validMaritimeResident} from './maritime-residents.js';
import {PORTS,portList,vesselSpecs,DISTANCE_SPEED,FARE,BOAT_PRICE,WAIT_BERTH,FISHING_GROUND,
 distance,bearing,mix,headingMix,sweptHull} from './maritime-chart.js';
import {shipRoute,routePoint} from './maritime-route.js';
import {flag} from './coastal-water.js';
import {climateAt} from './dynamic-climate.js';
import {regionalPlace} from './regional-world.js';
import {cashChange,itemCount} from './survival-state.js';
import {config} from './master-data.js';

const HOUR=60, YARD_SIZE=4, WAREHOUSE_SIZE=12;
const warehouse=regionalPlace('SITE_REG_7_0_0');
export const WAREHOUSE={x:warehouse.door[0],z:warehouse.door[1]};
export const TRUCK_TERMINAL={...PORTS.cargo.shore};
export const TRUCK_BAY={x:568,z:-183};
const YARD_ENTRANCE={x:557,z:-188};
export const YARD=Array.from({length:YARD_SIZE},(_,i)=>({x:576+(i%2)*4,z:-181+Math.floor(i/2)*5}));
const boat=(id,kind,pos,phase,port)=>({id,kind,pos:{...pos},last:{...pos},yaw:0,speed:0,phase,port,route:null,target:null,progress:0,
  trip:0,departAt:null,arrivedAt:null,next:0,fuel:100,condition:100,reason:null});
const statuses=['berth','sailing','waiting','offmap','fishing','manual','support','returning'];
export function setupMaritime(at){
 const cargo=boat('MV_AL_01','cargo',WAIT_BERTH,'offmap',null);
 const ferry=boat('PF_AH_01','ferry',PORTS.mainland.water,'berth','mainland');
 const fish=boat('FV_BM_06','fish',PORTS.fish.water,'berth','fish');
 const rescue=boat('SR_AL_01','rescue',{x:PORTS.marina.water.x+7,z:PORTS.marina.water.z+13},'berth',null);
 cargo.next=at+15;ferry.next=at+12;fish.next=at+20;
 return {at,ships:{cargo,ferry,fish,rescue},berths:{cargo:null,mainland:ferry.id,island:null,fish:fish.id,marina:null},
  containers:[],orders:0,imported:0,exported:0,delivered:0,created:0,consumed:0,crane:null,
  truck:{id:'TRUCK_AL_01',phase:'port',pos:{...TRUCK_BAY},last:{...TRUCK_BAY},yaw:0,progress:0,load:null,reason:null},
  catching:0,landed:0,sold:0,sales:0,ticket:null,passenger:null,owned:false,rescue:null,rescues:0};
}
const manifestAt=(m,where)=>m.containers.filter(c=>c.where===where);
const content=(m,id)=>m.containers.find(c=>c.id===id);
const moveContainer=(c,where,slot=null)=>{c.where=where;c.slot=slot;};
const availableYard=m=>YARD.findIndex((_,i)=>!m.containers.some(c=>c.where==='yard'&&c.slot===i)&&!(m.crane?.dest==='yard'&&m.crane.slot===i)&&m.truck.transfer?.slot!==i&&m.truck.exportYardSlot!==i);
const availableDeck=m=>Array.from({length:vesselSpecs.cargo.capacity},(_,i)=>i).find(i=>!m.containers.some(c=>c.where==='ship'&&c.slot===i));
const closePort=(s,key)=>!s.riding&&!s.transport?.active&&distance(s.pos,PORTS[key].shore)<=4;
const start=(ship,route,target,m)=>{
 if(ship.kind!=='personal'&&ship.fuel<shipRoute(route).total*.003+2){if(ship.port)m.berths[ship.port]=ship.id;ship.reason='FUEL_RESERVE_HOLD';return false;}
 ship.route=route;ship.target=target;ship.progress=0;ship.phase='sailing';ship.departAt=m.at;ship.arrivedAt=null;ship.trip++;
 ship.reason=null;ship.port=null;
};
function requestBerth(m,ship,key){
 if(!m.berths[key]||m.berths[key]===ship.id){m.berths[key]=ship.id;return true;}
 ship.reason='Cầu cảng bận';return false;
}
export function vesselPosition(ship,fraction=1){return mix(ship.last,ship.pos,Math.min(1,Math.max(0,fraction)));}
function obstructed(m,ship,point){
 return Object.values(m.ships).some(other=>other!==ship&&other.phase!=='offmap'&&distance(point,other.pos)<
  (ship.kind==='cargo'||other.kind==='cargo'?12:(vesselSpecs[ship.kind].width+vesselSpecs[other.kind].width)*.72+1.3));
}
function sail(m,ship,weather,s){if(s.realEconomy&&ship.fuel<=0){ship.reason='OUT_OF_FUEL';ship.speed=0;ship.phase='waiting';return;}
 const r=shipRoute(ship.route),spec=vesselSpecs[ship.kind],remaining=r.total-ship.progress;
 const leaving=Math.min(1,(ship.progress+5)/27),entering=Math.min(1,(remaining+2)/30);
 const limit=spec.speed*(1-(weather.wind||0)*.31-(weather.storm||0)*.18);
 const approach=ship.target&&PORTS[ship.target]&&remaining<22;
 const desired=Math.min(limit,Math.max(1.8,Math.min(leaving,entering)*limit));
 ship.speed+=Math.max(-spec.accel*1.8,Math.min(spec.accel,desired-ship.speed));
 const loaded=ship.kind==='cargo'&&manifestAt(m,'ship').length>0;
 for(let sub=0;sub<4;sub++){
  const step=Math.min(remaining,ship.speed*.25*DISTANCE_SPEED),next=Math.min(r.total,ship.progress+step);
  const q=routePoint(r,next);
  if((approach&&!requestBerth(m,ship,ship.target))||!sweptHull(ship.pos,q,q.yaw,m.at,spec,loaded)||obstructed(m,ship,q)){
   ship.speed=0;ship.phase='waiting';ship.reason=ship.reason||'Luồng tàu đang bị cản hoặc thiếu độ sâu';return;
  }
  if(s.realEconomy)ship.fuel=Math.max(0,ship.fuel-Math.hypot(q.x-ship.pos.x,q.z-ship.pos.z)*.003);ship.pos={x:q.x,z:q.z};ship.yaw=q.yaw;ship.progress=next;
  if(next>=r.total)break;
 }
 ship.phase='sailing';ship.reason=null;
 if(ship.progress<r.total)return;
 ship.speed=0;ship.arrivedAt=m.at;ship.route=null;
 if(ship.target==='offmap'){ship.phase='offmap';ship.next=m.at+115;}
 else if(ship.target==='grounds'){ship.phase='fishing';ship.next=m.at+20;}
 else{
  ship.port=ship.target;ship.phase='berth';
  ship.next=m.at+(ship.kind==='ferry'?12:22);
 }
 ship.target=null;
}
function createCargo(m){
 if(manifestAt(m,'ship').length||m.orders>=Number.MAX_SAFE_INTEGER||manifestAt(m,'warehouse').length>=WAREHOUSE_SIZE)return;
 for(let i=0;i<2;i++){
  const id=++m.orders;
  const units=i?20:12;
  m.containers.push({id,type:i?'40 ft':'20 ft',goods:i?'Hàng tiêu dùng':'Nông sản dự trữ',units,flow:'import',where:'ship',slot:i});
  m.imported+=units;
 }
}
function launchCrane(m,container,dest,slot=null){
 if(m.crane)return false;
 m.crane={id:container.id,from:container.where,fromSlot:container.slot,dest,slot,start:m.at,end:m.at+5};
 moveContainer(container,'crane');
 return true;
}
function cargoTick(m,weather,s){
 const cargo=m.ships.cargo,closed=flag(weather)==='red';
 if(m.crane&&closed){m.crane.end++;m.crane.start++;return;}
 if(m.crane&&m.at>=m.crane.end){
  const job=m.crane,c=content(m,job.id);
  moveContainer(c,job.dest,job.slot);if(s.realEconomy)updateExportCustody(s,'SEA_'+c.id,job.dest,job.dest==='ship'?cargo.id:m.truck.id);m.crane=null;
 }
 if(cargo.phase==='offmap'&&m.at>=cargo.next&&!closed){
  for(const c of manifestAt(m,'ship').filter(x=>x.flow==='export')){
   if(s.realEconomy&&!settleExport(s,'SEA_'+c.id,m.at))return;
   m.exported+=c.units;m.containers.splice(m.containers.indexOf(c),1);
  }
  createCargo(m);start(cargo,'inbound','cargo',m);
 }
 if(cargo.phase!=='berth'||closed||m.crane)return;
 const inbound=manifestAt(m,'ship').find(c=>c.flow==='import'),free=availableYard(m);
 if(inbound&&free>=0){launchCrane(m,inbound,'yard',free);return;}
 const outbound=manifestAt(m,'yard').find(c=>c.flow==='export');
 if(outbound&&manifestAt(m,'ship').length<vesselSpecs.cargo.capacity){launchCrane(m,outbound,'ship',availableDeck(m));return;}
 if(!inbound&&m.at>=cargo.next+22){
  m.berths.cargo=null;start(cargo,'outbound','offmap',m);
 }
}
let deliveryRoutes;
export function prepareLogistics(routeBuilder){
 if(deliveryRoutes)return;
 const there=routeBuilder(TRUCK_TERMINAL,WAREHOUSE,'VEH_TRUCK'),back=routeBuilder(WAREHOUSE,TRUCK_TERMINAL,'VEH_TRUCK');
 if(!there?.path?.length||!back?.path?.length)return;
 deliveryRoutes={toWarehouse:[TRUCK_BAY,YARD_ENTRANCE,TRUCK_TERMINAL,...there.path],toPort:[WAREHOUSE,...back.path,YARD_ENTRANCE,TRUCK_BAY]};
}
function driveTruck(s,m,routeBuilder){
 if(m.truck.economyJobId)return;if(s.realEconomy&&((m.truck.condition??100)<=0||(m.truck.fuelML??100000)<=0)){m.truck.reason=(m.truck.condition??100)<=0?'VEHICLE_BROKEN':'OUT_OF_FUEL';return;}
 prepareLogistics(routeBuilder);
 const t=m.truck;
 if(t.phase==='port'){
  const c=manifestAt(m,'yard').find(c=>c.flow==='import');
  if(t.transfer){
   if(m.at<t.transfer.end)return;
   const job=t.transfer;const box=content(m,job.id);
   moveContainer(box,'truck');t.load=box.id;t.transfer=null;t.phase='toWarehouse';t.progress=0;return;
  }
  if(c&&manifestAt(m,'warehouse').length<WAREHOUSE_SIZE&&deliveryRoutes){
   t.transfer={id:c.id,slot:c.slot,start:m.at,end:m.at+3,outbound:true};
   moveContainer(c,'transfer');
  }
  return;
 }
 if(t.phase==='warehouse'){
  if(m.at<t.next||!deliveryRoutes)return;
  // The export container refers to existing paid warehouse lots, never a synthetic warehouse source.
  if(s.realEconomy&&availableYard(m)>=0){const id=m.orders+1,o=loadExport(s,'sea',t.id,'SEA_'+id);if(o){t.exportYardSlot=availableYard(m);const units=Math.max(1,Math.ceil(o.qty*({ITM_RICE:250,ITM_WIPES:500,EC_BRAN:1000}[o.product]||500)/20000));m.orders=id;m.created+=units;m.containers.push({id,type:'20 ft',goods:o.product,units,flow:'export',where:'truck',slot:null,exportOrderId:o.id});t.load=id;}}
  else if(!s.realEconomy&&m.created<m.delivered&&availableYard(m)>=0){const id=++m.orders,units=Math.min(10,m.delivered-m.created);m.created+=units;m.containers.push({id,type:'20 ft',goods:'Hàng xuất kho An Lạc',units,flow:'export',where:'truck',slot:null});t.load=id;}
  t.phase='toPort';t.progress=0;return;
 }
 if(!deliveryRoutes)return;
 const path=deliveryRoutes[t.phase];
 if(s.realEconomy){t.legacyRoad??={phase:t.phase,path:path.map(p=>({...p})),distance:0};if(t.legacyRoad.phase!==t.phase)t.legacyRoad={phase:t.phase,path:[{...t.pos},...path.slice(1)],distance:0};if(!advanceFreightRoute(s,t,t.legacyRoad,path.at(-1)))return;t.progress=path.length-1;}else{
 let distanceLeft=38;
 while(distanceLeft>0&&t.progress<path.length-1){
  const next=path[t.progress+1],d=distance(t.pos,next);
  if(d>.001)t.yaw=bearing(t.pos,next);
  const candidate=d>distanceLeft?mix(t.pos,next,distanceLeft/d):next;
  const dx=candidate.x-t.pos.x,dz=candidate.z-t.pos.z,squared=dx*dx+dz*dz;
  const along=squared?Math.max(0,Math.min(1,((s.pos.x-t.pos.x)*dx+(s.pos.z-t.pos.z)*dz)/squared)):0;
  if(t.progress>1&&!aboardVessel(m)&&distance(s.pos,mix(t.pos,candidate,along))<3.4){
   t.reason='Nhường nhân vật trên tuyến';
   return;
  }
  if(d>distanceLeft){t.pos=candidate;break;}
  t.pos={...next};distanceLeft-=d;t.progress++;
 }

 }
 if(t.progress<path.length-1)return;
 if(t.load){
  const c=content(m,t.load);
  if(t.phase==='toWarehouse'){
   if(manifestAt(m,'warehouse').length>=WAREHOUSE_SIZE){t.reason='Kho đầy';return;}
   moveContainer(c,'warehouse');m.delivered+=c.units;
  }else{
   if(t.transfer){
    if(m.at<t.transfer.end)return;
    moveContainer(c,'yard',t.transfer.slot);t.transfer=null;delete t.exportYardSlot;
   }else{
    const slot=t.exportYardSlot??availableYard(m);if(slot<0){t.reason='Bãi đầy';return;}
    t.transfer={id:c.id,slot,start:m.at,end:m.at+3,outbound:false};
    return;
   }
  }
 }
 t.load=null;t.reason=null;delete t.legacyRoad;
 t.phase=t.phase==='toWarehouse'?'warehouse':'port';t.next=m.at+6;t.progress=0;
}
const enRoute=ship=>ship.phase==='sailing'||ship.phase==='waiting';
function ferryTick(m,weather){
 const ship=m.ships.ferry;
 if(ship.phase!=='berth'||m.at<ship.next)return;
 if(m.passenger?.phase==='boarding'||m.passenger?.phase==='leaving'||maritimeNpcBusy(m.npcTrip)){ship.reason='Đang phục vụ hành khách';return;}
 if(enRoute(m.ships.fish)){ship.reason='Chờ tàu cá qua luồng đảo';return;}
 const opp=ship.port==='mainland'?'island':'mainland';
 if(flag(weather)==='red'){
  ship.reason='Tạm hoãn do thời tiết';
  return;
 }
 m.berths[ship.port]=null;start(ship,opp,opp,m);
}
function fishTick(m,weather,s){
 const ship=m.ships.fish;
 if(m.at<ship.next)return;
 if(enRoute(m.ships.ferry)&&(ship.phase==='berth'||ship.phase==='fishing')){ship.reason='Chờ phà qua luồng đảo';return;}
 if(ship.phase==='fishing'){
  m.catching=flag(weather)==='red'?2:flag(weather)==='yellow'?4:7;
  start(ship,'fishIn','fish',m);return;
 }
 if(ship.phase==='berth'&&m.catching){
  if(s.realEconomy&&!receiveFish(s,m.catching)){ship.reason='Kho cá đầy · chờ bốc dỡ';return;}
  m.landed+=m.catching;m.catching=0;
  const lot=Math.min(m.landed-m.sold,9);
  if(!s.realEconomy){m.sold+=lot;m.sales+=lot*27000;}ship.next=m.at+HOUR*5;return;
 }
 if(ship.phase==='berth'&&flag(weather)!=='red'){
  m.berths.fish=null;start(ship,'fishOut','grounds',m);
 }
}

export function buyFerryTicket(s,key,roundTrip=false){
 const m=s.maritime;
 if(!m||!['mainland','island'].includes(key)||!closePort(s,key)||m.ticket||m.passenger)return false;
 const price=roundTrip?FARE*2:FARE;
 if(!cashChange(s,-price,'EXP_TRANSPORT',roundTrip?'Phà An Hải · khứ hồi':'Phà An Hải · một lượt'))return false;
 m.ticket={port:key,legs:roundTrip?2:1,at:s.minutes,price};return true;
}
export function refundFerryTicket(s,key){
 const m=s.maritime,t=m?.ticket;
 if(!t||m.passenger||!closePort(s,key)||t.port!==key||!cashChange(s,FARE*t.legs,'INC_TEMP','Hoàn tiền vé phà An Hải'))return false;
 m.ticket=null;return true;
}
export function boardFerry(s,key){
 const m=s.maritime,ship=m?.ships.ferry;
 if(!ship||ship.phase!=='berth'||ship.port!==key||!closePort(s,key)||m.passenger||m.ticket?.port!==key||distance(s.pos,PORTS[key].shore)>.3)return false;
 m.passenger={phase:'boarding',port:key,progress:0};return true;
}
export function aboardVessel(m){
 if(m?.passenger)return m.passenger.phase.startsWith('boat')?m.ships.personal:m.ships.ferry;
 return m?.ships.personal?.phase==='manual'?m.ships.personal:null;
}
export function maritimePlayerPosition(s,fraction){
 const m=s.maritime,ship=aboardVessel(m);
 if(!ship)return null;
 const ride=m.passenger;
 if(ride&&ride.phase!=='aboard'&&ride.phase!=='boatMooring'){
  const q=PORTS[ride.port].shore,t=Math.min(1,Math.max(0,ride.progress+(fraction-1)/8));
  return ['boarding','boatBoarding'].includes(ride.phase)?mix(q,ship.pos,t):mix(ship.pos,q,t);
 }
 return ship.kind==='personal'?ship.pos:vesselPosition(ship,fraction);
}
function advancePassenger(s,m){
 const ride=m.passenger,ship=m.ships.ferry;
 if(!ride)return;
 if(ride.phase==='boarding'||ride.phase==='leaving'){
  ride.progress=Math.min(1,ride.progress+1/8);
  s.pos=maritimePlayerPosition(s,1);
  if(ride.progress>=1){
   if(ride.phase==='boarding'){ride.phase='aboard';m.ticket.legs--;}
   else{
    m.passenger=null;
    if(m.ticket.legs>0)m.ticket.port=ride.port;else m.ticket=null;
   }
  }
 }else{
  s.pos={...ship.pos};
  if(ship.phase==='berth'&&ship.port!==ride.port){
   ride.phase='leaving';ride.port=ship.port;ride.progress=0;
  }
 }
}
export function buyBoat(s){
 const m=s.maritime;
 if(!m||m.owned||!closePort(s,'marina')||m.berths.marina||!cashChange(s,-BOAT_PRICE,'EXP_TRANSPORT','Mua ca nô tại Vịnh Ngọc'))return false;
 m.owned=true;
 m.ships.personal=boat('PB_VN_01','personal',PORTS.marina.water,'berth','marina');
 m.berths.marina=m.ships.personal.id;
 return true;
}
export function boardBoat(s){
 const m=s.maritime,b=m?.ships.personal;
 if(!b||b.phase!=='berth'||!closePort(s,'marina')||m.passenger)return false;
 if(distance(s.pos,PORTS.marina.shore)>.3)return false;
 m.passenger={phase:'boatBoarding',port:'marina',progress:0};return true;
}
export function landBoat(s){
 const m=s.maritime,b=m?.ships.personal;
 if(!b||b.phase!=='manual'||b.speed>2||distance(b.pos,PORTS.marina.water)>4||m.rescue||m.passenger)return false;
 m.passenger={phase:'boatMooring',port:'marina',progress:0};return true;
}
export function refuelBoat(s){
 const b=s.maritime?.ships.personal;
 if(!b||b.phase!=='berth'||b.fuel>=100||!closePort(s,'marina'))return false;
 const bill=Math.ceil((100-b.fuel)*980);
 if(!cashChange(s,-bill,'EXP_TRANSPORT','Nhiên liệu ca nô Vịnh Ngọc'))return false;
 b.fuel=100;return true;
}
export function movePersonalBoat(s,input,seconds){
 const m=s.maritime,b=m?.ships.personal,spec=vesselSpecs.personal;
 if(b?.phase!=='manual'||m.rescue||m.passenger)return false;
 const weather=climateAt(s.minutes),pace=flag(weather)==='red'?.45:1;
 const demand=b.fuel>0?Math.min(1,Math.hypot(input.x,input.z)):0;
 const cap=spec.speed*pace,limit=!!input.brake?0:demand*cap;
 b.speed+=Math.max(-8*seconds,Math.min(spec.accel*seconds,limit-b.speed));
 if(demand&&limit>0){
  const target=Math.atan2(input.x,input.z),turned=headingMix(b.yaw,target,1)-b.yaw;
  b.yaw+=Math.max(-1.6*seconds,Math.min(1.6*seconds,turned));
 }
 if(b.speed<.001)return false;
 const q={x:b.pos.x+Math.sin(b.yaw)*b.speed*seconds,z:b.pos.z+Math.cos(b.yaw)*b.speed*seconds};
 if(!sweptHull(b.pos,q,b.yaw,s.minutes,spec)||obstructed(m,b,q)){
  b.speed=0;b.reason='Luồng bị cản hoặc nước quá nông';return false;
 }
 b.reason=b.fuel?'':'Hết nhiên liệu';b.pos=q;b.last={...q};s.pos={...q};b.fuel=Math.max(0,b.fuel-b.speed*seconds*.036);return true;
}
const rescueBase={x:PORTS.marina.water.x+7,z:PORTS.marina.water.z+13};
export function requestMarineRescue(s){
 const m=s.maritime,b=m?.ships.personal,r=m?.ships.rescue;
 if(!b||b.phase!=='manual'||m.rescue||distance(r.pos,b.pos)>42||!sweptHull(r.pos,b.pos,bearing(r.pos,b.pos),s.minutes,vesselSpecs.rescue))return false;
 m.rescue={stage:'out',at:s.minutes};r.phase='support';b.speed=0;return true;
}
function rescueTick(s,m){
 if(!m.rescue)return;
 const b=m.ships.personal,r=m.ships.rescue,j=m.rescue;
 const move=(ship,target)=>{
  const d=distance(ship.pos,target);
  if(d<.01)return true;
  const yaw=bearing(ship.pos,target),q=mix(ship.pos,target,Math.min(1,4/d));
  if(!sweptHull(ship.pos,q,yaw,m.at,vesselSpecs[ship.kind])){ship.reason='Mé lạch không đủ sâu';return false;}
  ship.pos=q;ship.yaw=yaw;ship.speed=4;ship.reason=null;return distance(q,target)<.02;
 };
 if(j.stage==='out'){
  // Approach alongside and stop clear of the disabled hull.
  const target=mix(b.pos,r.pos,Math.min(1,3.5/(distance(b.pos,r.pos)||1)));
  if(move(r,target)){j.stage='assist';j.until=m.at+5;r.speed=0;}
 }else if(j.stage==='assist'){
  if(m.at<j.until)return;
  b.fuel=Math.max(15,b.fuel);j.stage='back';r.phase='returning';m.rescues++;
 }else if(move(r,rescueBase)){r.phase='berth';r.speed=0;m.rescue=null;}
}
export function buyLandedFish(s){
 if(s.realEconomy)return buyFish(s);
 const m=s.maritime;
 if(!m||!closePort(s,'fish')||m.sold<=0||m.sold-(m.retail||0)<=0||itemCount(s)>=config.inventoryCapacity||
    !cashChange(s,-29000,'EXP_FOOD','Hải sản tàu Bình Minh 06'))return false;
 m.retail=(m.retail||0)+1;s.inventory.ITM_FISH=(s.inventory.ITM_FISH||0)+1;
 return true;
}
export function maritimeTick(s,routeBuilder){
 const m=s.maritime;
 if(!m||m.at>=s.minutes)return;
 m.at=s.minutes;
 if(m.at%180===0){
  const delivered=manifestAt(m,'warehouse')[0];
  if(delivered&&(!s.realEconomy||receiveFreight(s,delivered,'sea'))){m.consumed+=delivered.units;m.containers.splice(m.containers.indexOf(delivered),1);}
 }
 const weather=climateAt(m.at);
 for(const ship of Object.values(m.ships)){
  ship.last={...ship.pos};
  if(s.realEconomy&&['berth','offmap'].includes(ship.phase)&&ship.fuel<75&&ship.kind!=='personal'){const loc=ship.phase==='offmap'?'GATEWAY':'PORT_STORE',amount=Math.min(25,100-ship.fuel);if(refuelOperator(s,ship,amount,loc))ship.fuel+=amount;}
  if(ship.phase==='sailing'||ship.phase==='waiting')sail(m,ship,weather,s);
 }
 const p=m.passenger;
 if(p?.phase.startsWith('boat')){
  const b=m.ships.personal,q=PORTS.marina.water;
  if(p.phase==='boatMooring'){
   const d=distance(b.pos,q),yaw=bearing(b.pos,q),next=d<=1?q:mix(b.pos,q,1/d);
   if(!sweptHull(b.pos,next,yaw,m.at,vesselSpecs.personal)||obstructed(m,b,next)){
    b.reason='Vị trí neo đang bị cản';m.passenger=null;
   }else{
    b.pos={...next};b.speed=d<=1?0:1;b.yaw=yaw;
    if(d<=1){b.phase='berth';m.berths.marina=b.id;p.phase='boatLeaving';}
   }
   s.pos={...b.pos};
  }else{
   p.progress=Math.min(1,p.progress+1/8);
   s.pos=maritimePlayerPosition(s,1);
   if(p.progress>=1){
    if(p.phase==='boatBoarding'){b.phase='manual';m.berths.marina=null;}
    m.passenger=null;
   }
  }
 }else advancePassenger(s,m);
 if(s.realEconomy)ensureFishery(s);maritimeNpcTick(m,s);fishTick(m,weather,s);ferryTick(m,weather);cargoTick(m,weather,s);rescueTick(s,m);
 m.truck.last={...m.truck.pos};
 driveTruck(s,m,routeBuilder);
}
export function maritimeIssues(m){
 if(!m)return [];
 const issues=[],ids=m.containers.map(c=>c.id),slots=manifestAt(m,'yard').map(c=>c.slot),deck=manifestAt(m,'ship').map(c=>c.slot);
 if(new Set(ids).size!==ids.length)issues.push('Trùng ID container');
 if(new Set(slots).size!==slots.length||(m.crane?.dest==='yard'&&slots.includes(m.crane.slot))||slots.includes(m.truck.transfer?.slot))issues.push('Trùng slot bãi');
 if(new Set(deck).size!==deck.length||m.crane?.dest==='ship'&&deck.includes(m.crane.slot))issues.push('Trùng slot boong');
 if(manifestAt(m,'transfer').length!==Number(!!m.truck.transfer?.outbound)||m.truck.transfer&&content(m,m.truck.transfer.id)?.where!==(m.truck.transfer.outbound?'transfer':'truck'))issues.push('Lệch bàn giao xe');
 if(manifestAt(m,'crane').length!==Number(!!m.crane)||m.crane&&content(m,m.crane.id)?.where!=='crane')issues.push('Job cẩu lệch container');
 if(manifestAt(m,'truck').length!==Number(!!m.truck.load)||m.truck.load&&content(m,m.truck.load)?.where!=='truck')issues.push('Tải xe lệch container');
 if(new Set(Object.values(m.berths).filter(Boolean)).size!==Object.values(m.berths).filter(Boolean).length)issues.push('Trùng đặt bến');
 if(m.containers.reduce((n,c)=>n+c.units,0)!==m.imported+m.created-m.exported-m.consumed)issues.push('Sai cân đối hàng');
 return issues;
}
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=-384&&p.x<768&&p.z>=-384&&p.z<768;
const int=x=>Number.isSafeInteger(x)&&x>=0;
export function validMaritime(s){
 const m=s.maritime;
 if(m===undefined)return true;
 if(!m||!int(m.at)||m.at>s.minutes||!m.ships||!m.berths||!m.truck||!Array.isArray(m.containers)||m.containers.length>64)return false;
 if(!['cargo','ferry','fish','rescue'].every(k=>!!m.ships[k])||Object.keys(m.ships).length!==(m.owned?5:4)||!!m.ships.personal!==m.owned)return false;
 const models={cargo:'MV_AL_01',fish:'FV_BM_06',ferry:'PF_AH_01',rescue:'SR_AL_01',personal:'PB_VN_01'};
 for(const [k,b] of Object.entries(m.ships)){
  if(!b||b.id!==models[k]||b.kind!==k||!finite(b.pos)||!finite(b.last)||!statuses.includes(b.phase)||
   ![b.yaw,b.speed,b.progress,b.fuel,b.condition].every(Number.isFinite)||b.speed<0||b.speed>40||b.fuel<0||b.fuel>100||
   b.condition<0||b.condition>100||!int(b.trip)||!int(b.next)||b.port!==null&&!PORTS[b.port]||
   b.route!==null&&!shipRoute(b.route)||['sailing','waiting'].includes(b.phase)&&(!b.route||b.progress<0||b.progress>shipRoute(b.route).total+.001))return false;
 }
 if(!Object.keys(PORTS).every(k=>m.berths[k]===null||Object.values(m.ships).some(b=>b.id===m.berths[k]&&(b.port===k||b.target===k))))return false;
 if(!['orders','imported','exported','delivered','created','consumed','catching','landed','sold','sales','rescues'].every(k=>int(m[k]))||
    m.sold>m.landed||m.retail!==undefined&&(!int(m.retail)||m.retail>m.sold))return false;
 if(m.containers.some(c=>!c||!int(c.id)||c.id>m.orders||!int(c.units)||c.units<1||c.units>40||
  !['import','export'].includes(c.flow)||!['ship','crane','yard','truck','warehouse','transfer'].includes(c.where)||
  (['yard','ship'].includes(c.where)?(!int(c.slot)||c.slot>=(c.where==='yard'?YARD_SIZE:vesselSpecs.cargo.capacity)):c.slot!==null)))return false;
 if(m.crane&&(!int(m.crane.start)||!int(m.crane.end)||m.crane.end<m.crane.start||!['ship','yard'].includes(m.crane.dest)||
   (!int(m.crane.slot)||m.crane.slot>=(m.crane.dest==='yard'?YARD_SIZE:vesselSpecs.cargo.capacity))))return false;
 const t=m.truck;
 if(!finite(t.pos)||!finite(t.last)||t.id!=='TRUCK_AL_01'||!Number.isFinite(t.yaw)||!int(t.progress)||
    !['port','warehouse','toPort','toWarehouse'].includes(t.phase))return false;
 if(t.exportYardSlot!==undefined&&(!int(t.exportYardSlot)||t.exportYardSlot>=YARD_SIZE))return false;
 if(t.transfer&&(!int(t.transfer.id)||!int(t.transfer.slot)||t.transfer.slot>=YARD_SIZE||!int(t.transfer.start)||!int(t.transfer.end)||typeof t.transfer.outbound!=='boolean'))return false;
 if(m.ticket&&(!['mainland','island'].includes(m.ticket.port)||!int(m.ticket.at)||m.ticket.at>s.minutes||
   !int(m.ticket.legs)||m.ticket.legs>2||(!m.ticket.legs&&!m.passenger)))return false;
 if(m.passenger&&(!['boarding','aboard','leaving','boatLeaving','boatBoarding','boatMooring'].includes(m.passenger.phase)||!PORTS[m.passenger.port]||
   !Number.isFinite(m.passenger.progress)||m.passenger.progress<0||m.passenger.progress>1||
   (m.passenger.phase.startsWith('boat')?!m.owned:!m.ticket)))return false;
 if(m.rescue&&(!['out','assist','back'].includes(m.rescue.stage)||!m.owned||!int(m.rescue.at)||m.rescue.at>s.minutes||
   m.rescue.stage==='assist'&&!int(m.rescue.until)))return false;
 return validMaritimeResident(m)&&maritimeIssues(m).length===0&&manifestAt(m,'warehouse').length<=WAREHOUSE_SIZE;
}
export function maritimePositionValid(s){
 const m=s.maritime;
 if(!m?.ships||s.transport?.active||s.riding||!finite(s.pos))return false;
 const b=m.ships.personal,f=m.ships.ferry,p=m.passenger;
 if(p?.phase.startsWith('boat'))return b&&distance(s.pos,maritimePlayerPosition(s,1))<=.25;
 if(p&&f&&PORTS[p.port]){
  const shore=PORTS[p.port].shore,point=p.phase==='boarding'?mix(shore,f.pos,p.progress):p.phase==='leaving'?mix(f.pos,shore,p.progress):f.pos;
  return distance(s.pos,point)<=.25;
 }
 return b?.phase==='manual'&&distance(b.pos,s.pos)<=.25;
}
export function maritimeReport(m){
 if(!m)return null;
 return {ports:portList.length,berths:{...m.berths},ships:Object.values(m.ships).map(b=>({id:b.id,kind:b.kind,phase:b.phase,
  trip:b.trip,port:b.port,target:b.target,speed:b.speed,reason:b.reason,departAt:b.departAt,arrivedAt:b.arrivedAt,ready:b.next})),
  containers:Object.fromEntries(['ship','yard','truck','warehouse','crane','transfer'].map(k=>[k,manifestAt(m,k).length])),
  ledger:{imported:m.imported,produced:m.created,delivered:m.delivered,exported:m.exported,warehouseDispatched:m.consumed,fishLanded:m.landed,fishSold:m.sold,fishRevenue:m.sales},
  crane:m.crane,truck:m.truck,passenger:m.passenger,npcTrip:m.npcTrip??null,rescues:m.rescues,issues:maritimeIssues(m)};
}
