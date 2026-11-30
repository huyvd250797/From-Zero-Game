import {regionalPlaces} from './regional-world.js';
import {vehicleAccessPoint} from './character-motion.js';
import {footprintGap,CLEARANCE} from './traffic-clearance.js';
import {collectionFootprint} from './vehicle-collection.js';
import {recordParking} from './city-services.js';
import {conditionOf,conditionScore,broken,repairBase,resetCondition,wearCondition} from "./vehicle-damage.js";
import {publicJourney,reserveBusJourney} from './mobility.js';
import {highwayPoint} from './road-standards.js';
import {roadAt,motorwayExit} from './road-rules.js';
import {urbanRoadRoute} from './urban-routing.js';
import {incarcerated} from './recovery-state.js';
import {livingQuote,quote,goodsPrice,assetPrice,wageQuote,rateQuote,actionCash,economyAt,vacancyOpen} from './economy.js';
import {pledged} from './banking-state.js';
import {record,config} from './master-data.js';
import {places,roadNetwork,SIZE,walkable} from './world.js';
import {planRoute,segmentClear,distance,routeLength} from './navigation.js';
import {nearPlace} from './housing-state.js';
import {isOpen,advanceTime,log,MAX_MINUTES,settleDebt} from './life.js';
import {cashChange} from './survival-state.js';
import {vehicleTypes,activeVehicle,driving,bikePosition,vehicleSale,parkedVehicles} from './transport-state.js';
export const SHOWROOM='bike',PETROL='warehouse',CHARGE='mall';
export const busStops=['shop','office','market','school','hospital','mall','east_market','tech_hub','east_school','new_factory','south_farm','phuan_market','river_park','tanphu_market'];
const CYCLE=90*1440, near=(s,place)=>nearPlace(s,place), model=id=>vehicleTypes.find(v=>v.id===id);
const parkedAtService=(s,v,id)=>{if(!s.realEconomy)return nearPlace({pos:v.pos},id);const p=places.find(p=>p.id===id);return !!p&&distance(v.pos,{x:p.door[0],z:p.door[1]})<=16&&segmentClear(v.pos,{x:p.door[0],z:p.door[1]});};
const service=(s,place,time)=>near(s,place)&&isOpen(place,s.minutes,time)&&s.minutes+time<=MAX_MINUTES;
export function buyVehicleReason(s,id){if(incarcerated(s))return 'Đang chấp hành án.';const r=model(id);if(!r)return 'Xe không tồn tại.';if(driving(s))return 'Xuống xe trước.';if(id==='VEH_BIKE'?s.bike:s.transport.vehicles.some(v=>v.id===id))return 'Đã sở hữu mẫu xe này.';if(!service(s,SHOWROOM,10))return 'Đến cửa hàng xe trong giờ mở cửa (cần 10 phút).';if(s.cash<assetPrice(s,r))return 'Không đủ tiền mặt.';if(!parkingSpot(s,id))return 'Không còn chỗ đỗ phù hợp gần cửa hàng.';return '';}
function parkingSpot(s,id){const occupied=parkedVehicles(s),[hw,hl]=collectionFootprint(id)||([ 'VEH_BIKE','VEH_MOTO'].includes(id)?[.34,1]:id==='VEH_TRUCK'?[.86,2]:id==='VEH_LUX'?[.75,1.65]:[.7,1.48]);const offsets=[];for(let x=-2.5;x<=2.5;x+=.5)for(let z=-2.5;z<=2.5;z+=.5)offsets.push([x,z]);offsets.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));for(let r=4;r<=24;r+=2)for(let x=-r;x<=r;x+=2)for(let z=-r;z<=r;z+=2)if(Math.max(Math.abs(x),Math.abs(z))===r)offsets.push([x,z]);for(const [dx,dz] of offsets){const pos={x:s.pos.x+dx,z:s.pos.z+dz};if(!walkable(pos.x,pos.z)||highwayPoint(pos)||s.realEconomy&&!segmentClear(s.pos,pos)||![-1,1].every(x=>[-1,1].every(z=>walkable(pos.x+x*hw,pos.z+z*hl)&&(!s.realEconomy||!roadAt({x:pos.x+x*hw,z:pos.z+z*hl}))))||occupied.some(v=>footprintGap({id,pos,yaw:0},v)<CLEARANCE))continue;return pos;}return null;}
export function buyVehicle(s,id){if(buyVehicleReason(s,id))return false;const r=model(id),pos=parkingSpot(s,id);if(!pos)return false;if(!cashChange(s,-assetPrice(s,r),'EXP_TRANSPORT','Mua '+r.name))return false;advanceTime(s,10);resetCondition(s,id);if(id==='VEH_BIKE'){s.bike=true;s.bikeDue=s.minutes+CYCLE;s.transport.bikePos=pos;}else s.transport.vehicles.push({id,pos,yaw:0,fuel:r.capacity,distance:0,due:s.minutes+CYCLE});log(s,'Đã mua '+r.name+'. Xe đang đỗ tại cửa hàng.');return true;}
export function parkVehicle(s,yaw=0,force=false){
 if(!driving(s))return false;
 if(highwayPoint(s.pos)){
  if(!force)return false;
  const exit=motorwayExit(s.pos);
  if(!exit)return false;
  s.pos=exit;
 }
 const id=s.riding?'VEH_BIKE':s.transport.active;
 const [hw,hl]=collectionFootprint(id)||(['VEH_BIKE','VEH_MOTO'].includes(id)?[.4,1]:[.78,1.65]);
 if(!force&&s.realEconomy){const sin=Math.sin(yaw),cos=Math.cos(yaw);if([-1,0,1].some(x=>[-1,0,1].some(z=>roadAt({x:s.pos.x+x*hw*cos+z*hl*sin,z:s.pos.z-x*hw*sin+z*hl*cos}))))return false;}
 const anchor={...s.pos};
 if(!force)recordParking(s,id);
 if(s.riding){
  s.transport.bikePos=anchor;s.transport.bikeYaw=yaw;s.riding=false;
 }else{
  const vehicle=activeVehicle(s);
  vehicle.pos=anchor;vehicle.yaw=yaw;s.transport.active=null;
 }
 if(!force){
  const others=parkedVehicles(s).filter(v=>v.id!==id);
  const exit=vehicleAccessPoint(anchor,yaw,id,(a,b)=>segmentClear(a,b)&&!highwayPoint(b)
    &&!others.some(v=>footprintGap({id:'pedestrian',pos:b,yaw},v)<.14));
  if(exit)s.pos=exit;
 }
 return true;
}
export function mountReason(s,id){if(incarcerated(s))return 'Đang chấp hành án.';if(driving(s))return 'Hãy xuống xe hiện tại.';const v=id==='VEH_BIKE'&&s.bike?{pos:bikePosition(s)}:s.transport.vehicles.find(v=>v.id===id);if(!v)return 'Chưa sở hữu xe.';if(distance(s.pos,v.pos)>2.5)return 'Cần đi đến xe đã đỗ.';return '';}
export function mountVehicle(s,id){if(mountReason(s,id))return false;if(id==='VEH_BIKE'){s.pos={...bikePosition(s)};s.riding=true;s.transport.bikePos={...s.pos};}else{const v=s.transport.vehicles.find(v=>v.id===id);s.pos={...v.pos};s.transport.active=id;}return true;}
export function sellReason(s,id){if(incarcerated(s))return 'Đang chấp hành án.';if(pledged(s,id))return 'Cần tất toán khoản vay mua xe trước khi bán.';if(driving(s))return 'Xuống xe trước.';const v=id==='VEH_BIKE'&&s.bike?{pos:bikePosition(s)}:s.transport.vehicles.find(v=>v.id===id);if(!v)return 'Chưa sở hữu xe.';if(!service(s,SHOWROOM,10)||!parkedAtService(s,v,SHOWROOM))return 'Đưa xe về cửa hàng và xuống xe trước khi bán.';return '';}
export function sellVehicle(s,id){if(sellReason(s,id))return false;const v=s.transport.vehicles.find(v=>v.id===id);const price=id==='VEH_BIKE'?Math.floor(assetPrice(s,record(id))*.9):vehicleSale(v,s);if(!cashChange(s,price,'INC_VEHICLE_SALE','Bán '+record(id).name))return false;if(id==='VEH_BIKE'){s.transport.debt+=s.maintenanceDebt;s.maintenanceDebt=0;s.bikeDue=0;s.bike=false;s.riding=false;s.transport.bikePos=null;}else s.transport.vehicles=s.transport.vehicles.filter(v=>v.id!==id);resetCondition(s,id);if(s.cityServices)delete s.cityServices.policies[id];advanceTime(s,10);log(s,'Đã bán '+record(id).name+'.');return true;}
export function fuelReason(s,id){if(incarcerated(s))return 'Đang chấp hành án.';const v=s.transport.vehicles.find(v=>v.id===id),r=model(id);if(!v||!r||r.energyType==='none')return 'Không cần tiếp năng lượng.';const place=r.energyType==='electric'?CHARGE:PETROL,time=r.energyType==='electric'?30:10;const regional=regionalPlaces.find(p=>p.kind==='service'&&Math.hypot(p.door[0]-s.pos.x,p.door[1]-s.pos.z)<=3.2&&Math.hypot(p.door[0]-v.pos.x,p.door[1]-v.pos.z)<=3.2&&s.minutes%1440>=p.hours[0]&&s.minutes%1440+time<=p.hours[1]);if(!regional&&(!service(s,place,time)||!parkedAtService(s,v,place)))return 'Đưa xe đến điểm tiếp năng lượng trong giờ hoạt động.';if(r.capacity-v.fuel<.001)return 'Bình / pin đã đầy.';if(s.cash<fuelCost(v,s))return 'Không đủ tiền mặt để nạp đầy.';return '';}
export const fuelCost=(v,s)=>Math.ceil((record(v.id).capacity-v.fuel)*livingQuote(s,record(v.id).unitPrice,'fuel'));
export function refuel(s,id){if(fuelReason(s,id))return false;const v=s.transport.vehicles.find(v=>v.id===id),r=record(id);if(!cashChange(s,-fuelCost(v,s),'EXP_TRANSPORT','Tiếp năng lượng '+r.name))return false;advanceTime(s,r.energyType==='electric'?30:10);v.fuel=r.capacity;log(s,'Đã nạp đầy '+r.name);return true;}
export function vehicleTick(s){for(const v of s.transport?.vehicles||[]){if(s.minutes>=v.due){const r=record(v.id);v.due+=CYCLE;if(!cashChange(s,-livingQuote(s,r.maintenanceMonthly),'EXP_TRANSPORT','Bảo dưỡng '+r.name))s.transport.debt+=livingQuote(s,r.maintenanceMonthly);else wearCondition(s,v.id);log(s,'Đến hạn bảo dưỡng '+r.name);}}}
export function payVehicleDebt(s){const n=s.transport.debt;if(!n||!cashChange(s,-n,'EXP_TRANSPORT','Thanh toán nợ phương tiện'))return false;s.transport.debt=0;return true;}
export function movementBudget(s,wanted){const v=activeVehicle(s);return v?Math.min(wanted,v.fuel/record(v.id).consumption):wanted;}
export function recordMovement(s,moved,yaw){const v=activeVehicle(s);if(v){v.pos={...s.pos};v.yaw=yaw;v.distance+=moved;v.fuel=Math.max(0,v.fuel-moved*record(v.id).consumption);}else if(s.riding){s.transport.bikePos={...s.pos};s.transport.bikeYaw=yaw;}}
export const roadRoute=urbanRoadRoute;
// Compatibility API: the public bus quote now uses the same timetable, stops and fare as gameplay.
export function transitQuote(s,kind,target){const to=places.find(p=>p.id===target),from=places.find(p=>near(s,p.id));if(!to||!from||to.id===from.id||driving(s)||!['bus','taxi'].includes(kind)||kind==='bus'&&(!busStops.includes(from.id)||!busStops.includes(to.id)))return null;const q=publicJourney(s,kind,target);if(!q)return null;return {...q,route:{target:q.target,path:q.legs.flatMap(l=>l.path)},speed:kind==='bus'?30/3.6:28,target};}
export function payTransit(s,quote,kind){if(!quote||!cashChange(s,-quote.fare,'EXP_TRANSPORT',kind==='bus'?'Vé xe buýt':'Cước taxi'))return false;if(kind==='bus')reserveBusJourney(quote,'player');return true;}

export function rescueReason(s,id){if(incarcerated(s))return 'Đang chấp hành án.';const v=s.transport.vehicles.find(v=>v.id===id);if(!v||driving(s)||distance(s.pos,v.pos)>2.5)return 'Cần đứng cạnh xe đã đỗ.';if(v.fuel>=record(id).capacity*.10)return 'Chỉ hỗ trợ khi năng lượng dưới 10%.';if(s.cash<30000)return 'Cần 30.000đ để cứu hộ.';if(s.minutes+15>MAX_MINUTES)return 'Đã đạt giới hạn mô phỏng.';return '';}
export function rescueFuel(s,id){if(rescueReason(s,id))return false;const v=s.transport.vehicles.find(v=>v.id===id);if(!cashChange(s,-30000,'EXP_TRANSPORT','Cứu hộ năng lượng '+record(id).name))return false;advanceTime(s,15);v.fuel=record(id).capacity*.15;log(s,'Cứu hộ: nạp đủ 15% năng lượng.');return true;}

export const REPAIR_GARAGE=SHOWROOM;
const ownedFor=(s,id)=>id==='VEH_BIKE'&&s.bike?{id,pos:bikePosition(s)}:s.transport.vehicles.find(v=>v.id===id);
export const repairCost=(s,id)=>livingQuote(s,repairBase(s,id));
export function repairReason(s,id){const v=ownedFor(s,id);if(!v||incarcerated(s)||driving(s))return 'Cần sở hữu xe và xuống xe.';if(conditionScore(conditionOf(s,id))===100&&repairBase(s,id)===0)return 'Xe không cần sửa.';if(!service(s,REPAIR_GARAGE,30)||!parkedAtService(s,v,REPAIR_GARAGE))return 'Đưa xe đến gara trong giờ mở cửa (30 phút).';if(s.cash<repairCost(s,id))return 'Không đủ tiền sửa chữa.';return '';}
export function repairVehicle(s,id){if(repairReason(s,id))return false;const cost=repairCost(s,id);if(!cashChange(s,-cost,'EXP_TRANSPORT','Sửa chữa '+record(id).name))return false;advanceTime(s,30);resetCondition(s,id);log(s,'Đã sửa chữa '+record(id).name);return true;}
export function towCost(s,id){const v=ownedFor(s,id),p=places.find(p=>p.id===REPAIR_GARAGE);return v?livingQuote(s,Math.ceil(50000+distance(v.pos,{x:p.door[0],z:p.door[1]})*500)):0;}
export function towReason(s,id){const v=ownedFor(s,id);if(!v||incarcerated(s)||distance(s.pos,v.pos)>3)return 'Cần ở cạnh xe cần cứu hộ.';if(nearPlace({pos:v.pos},REPAIR_GARAGE))return 'Xe đã ở gara.';if(driving(s)&&(id==='VEH_BIKE'?!s.riding:s.transport.active!==id))return 'Xuống xe đang dùng.';if(s.cash<towCost(s,id)||s.minutes+20>MAX_MINUTES)return 'Không đủ tiền hoặc thời gian cứu hộ.';return '';}
export function towVehicle(s,id){if(towReason(s,id))return false;const p=places.find(p=>p.id===REPAIR_GARAGE),target={x:p.door[0],z:p.door[1]},cost=towCost(s,id);if(!walkable(target.x,target.z)||!cashChange(s,-cost,'EXP_TRANSPORT','Kéo xe về gara'))return false;const v=ownedFor(s,id);if(s.riding)s.riding=false;if(s.transport.active===id)s.transport.active=null;s.pos={...target};if(id==='VEH_BIKE'){s.transport.bikePos={...target};s.transport.bikeYaw=0;}else{v.pos={...target};v.yaw=0;}advanceTime(s,20);log(s,'Xe cứu hộ đã đưa xe về gara.');return true;}
