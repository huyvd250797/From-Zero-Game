import{residentShoppingPose}from'./economy-resident-routes.js';
import {transitCitizen} from './transit-citizens.js';
import {coastalVisit,beachVisitPosition} from './coastal-visitors.js';
import {regionalSites,regionalDistricts,groundHeight} from './regional-world.js';
import {regionalRoute} from './regional-navigation.js';
import {places} from './world.js';
import {config} from './master-data.js';

const point=site=>({x:site.door[0],z:site.door[1]});
const names=['An','Bình','Châu','Dũng','Hải','Hạnh','Khánh','Lan','Lâm','Minh','Ngân','Phúc','Quân','Sơn','Thảo','Vân'];
const families=['Nguyễn','Trần','Lê','Phạm','Võ','Phan','Đỗ','Hồ'];
const homes=regionalSites.filter(p=>p.kind==='residence'&&p.h);
const jobs=regionalSites.filter(p=>!p.planned&&p.kind!=='residence'&&p.h&&!p.hotel);
const districts=new Map(regionalDistricts.map(d=>[d.id,d]));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let roster;
export function regionalRoster(){
 if(roster)return roster;
 const core=places.filter(p=>['office','school','market','mall','new_factory'].includes(p.id));
 roster=Object.freeze(Array.from({length:303},(_,i)=>{
  const home=homes[i%homes.length],child=i%8===0,age=child?10+i%8:21+i%46;
  const options=jobs.filter(p=>p.district!==home.district).sort((a,b)=>distance(a,home)-distance(b,home)).slice(0,5);
  const role=child?'Học sinh':i%5===0?'Nhân viên dịch vụ':i%3===0?'Tiểu thương':'Nhân viên';
  const school=core.find(p=>p.id==='school');
  const assigned=child?school:i%12===0?core.find(p=>p.id==='office'):options[i%options.length];
  const vehicle=child?null:i%4===0?'VEH_CAR':i%3===0?'VEH_MOTO':null;
  const work=assigned&&(!vehicle&&distance(home,assigned)>240)?options[0]:assigned;
  const first=names[i%names.length],last=families[Math.floor(i/names.length)%families.length];
  return Object.freeze({id:`RES_REG_${1000+i}`,name:`${last} ${i%2?'Minh':'Thanh'} ${first}`,
   age,role,home,work:work||home,vehicle,shift:400+i%70,
   color:['#8e604c','#549281','#9b886c','#6e80a2'][i%4],cash:3300000+(i%17)*260000,
   dayPay:child?0:175000+(i%11)*13500,daySpend:42000+(i%9)*3500});
 }));
 return roster;
}
const visitorCache=new Map();let visitorDay=-1;
function visitorPlan(person,minutes){
 const day=Math.floor(minutes/1440);if(day!==visitorDay){visitorCache.clear();visitorDay=day;}
 if(!visitorCache.has(person.id))visitorCache.set(person.id,coastalVisit(person,minutes));
 return visitorCache.get(person.id);
}
const journeys=new Map(),cacheLimit=384;
export const regionalJourneyCacheSize=()=>journeys.size;
const tripKey=(home,work,vehicle)=>[home.id,work.id,vehicle].join(':');
function commute(home,work,vehicle){
 const key=tripKey(home,work,vehicle);
 let route=journeys.get(key);
 if(route){journeys.delete(key);journeys.set(key,route);return route;}
 const start=point(home),target=point(work);
 const path=home===work?[]:regionalRoute(start,target,vehicle||'walk')?.path;
 const points=path?[start,...path]:[],distances=[0];
 for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+distance(points[i-1],points[i]));
 route={points,distances,length:distances.at(-1)};
 journeys.set(key,route);if(journeys.size>cacheLimit)journeys.delete(journeys.keys().next().value);
 return route;
}
export function residentEconomy(person,minutes){
 const days=Math.max(0,Math.floor(minutes/1440));
 return {cash:Math.max(0,person.cash+days*(person.dayPay-person.daySpend)),earned:days*person.dayPay,spent:days*person.daySpend};
}
function sampleRoute(route,progress,reverse){
 const s=(reverse?1-progress:progress)*route.length;
 let lo=0,hi=route.points.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(route.distances[m]<=s)lo=m;else hi=m;}
 const a=route.points[lo],b=route.points[hi],t=(s-route.distances[lo])/(route.distances[hi]-route.distances[lo]||1);
 return {pos:{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},yaw:Math.atan2(b.x-a.x,b.z-a.z)+(reverse?Math.PI:0),vehicleDistance:reverse?route.length-s:s};
}
function baseRegionalResident(person,minutes){
 const owned=transitCitizen(person.id);if(owned)return owned;
 const minute=((minutes%1440)+1440)%1440,daily=residentEconomy(person,minutes);
 const visit=person.hotelStaff?null:visitorPlan(person,minutes),work=visit?.site||person.work;
 const leave=visit?.leave??person.shift,returnAt=visit?.returnAt??leave+570;
 if(minute<leave)return {id:person.id,place:person.home.id,inside:true,status:'Ở nhà',...daily};
 const route=commute(person.home,work,person.vehicle);
 // Motion is sampled from a persistent schedule, even when nothing is rendered.
 const speed=person.vehicle?11:2.5;
 const duration=Math.min(210,route.length/Math.max(.01,speed*config.realSecondsPerMinute));
 if(!route.length)return {id:person.id,place:person.home.id,inside:true,status:'Ở nhà',...daily};
 const going=minute<leave+duration,returning=minute>=returnAt&&minute<returnAt+duration;
 const atHome=minute>=returnAt+duration;
 if(visit&&!going&&!returning&&!atHome){
  const beach=beachVisitPosition({...visit,absolute:minutes},minute,leave+duration);
  return {id:person.id,npc:person,inside:false,ambient:true,active:true,coastal:true,vehicleId:null,mode:beach.moving?'walk':'idle',walkRate:1,...beach,...daily};
 }
 if(!going&&!returning)return {id:person.id,place:atHome?person.home.id:person.work.id,inside:true,status:atHome?'Ở nhà':person.role==='Học sinh'?'Đi học':'Đang làm việc',...daily};
 const offset=minute-(returning?returnAt:leave);
 const travel=sampleRoute(route,offset/duration,returning);
 return {id:person.id,npc:person,...travel,inside:false,moving:true,ambient:true,active:true,vehicleId:person.vehicle,
  mode:person.vehicle?'ride':'walk',walkRate:1,status:returning?'Về nhà':visit?'Đi biển':person.role==='Học sinh'?'Đi học':'Đi làm',...daily};
}
let workSiteIndex;const workSite=id=>id&&(workSiteIndex??=new Map([...places,...regionalSites].map(p=>[p.id,p]))).get(id);
export function regionalResident(person,minutes,state=null){const w=state?.realEconomy?.otherResidents?.[person.id],work=workSite(w?.worksiteId),actual=work?{...person,work,hotelStaff:w.hotelStaff,role:w.hotelStaff?'Nhân viên khách sạn':'Nhân viên văn phòng'}:person,b=baseRegionalResident(actual,minutes);if(state?.realEconomy){const cash=state.realEconomy.accounts['NPC:'+person.id]?.balance;if(cash!==undefined)Object.assign(b,{cash,earned:w?.earned||0,spent:w?.spent||0});return residentShoppingPose(state,actual,minutes,b);}return b;}
export function visibleRegionalResidents(minutes,renderer,budget=20,state=null){
 const radius=Math.hypot(renderer.width,renderer.height)/Math.max(renderer.unit,1)+120;
 if(renderer.camera.zoom<.45)return [];
 const {x,z}=renderer.camera,visible=[],minute=((minutes%1440)+1440)%1440;
 let prepare=2;
 for(const person of regionalRoster()){
  const district=districts.get(person.home.district);
  const dx=Math.max(0,district.minX-x,x-district.maxX),dz=Math.max(0,district.minZ-z,z-district.maxZ);
  const w=state?.realEconomy?.otherResidents?.[person.id],actualWork=workSite(w?.worksiteId)||person.work;const visit=w?.hotelStaff?null:visitorPlan(person,minutes);
  if(Math.hypot(dx,dz)>radius&&distance(visit?.site||actualWork,{x,z})>radius)continue;
  const elapsed=minute-(visit?.leave??person.shift);
  if(elapsed<0||!visit&&elapsed>210&&elapsed<570||minute>(visit?visit.returnAt+210:person.shift+780))continue;
  if(!journeys.has(tripKey(person.home,visit?.site||actualWork,person.vehicle))&&prepare--<=0)continue;
  const row=regionalResident(person,minutes,state);
  if(row.inside)continue;
  const p=renderer.project(row.pos.x,groundHeight(row.pos.x,row.pos.z)+1,row.pos.z);
  if(p.x>=-45&&p.x<=renderer.width+45&&p.y>=-45&&p.y<=renderer.height+45)visible.push(row);
 }
 return visible.sort((a,b)=>distance(a.pos,{x,z})-distance(b.pos,{x,z})).slice(0,budget);
}
export function regionalOccupancy(place,minutes){
 const minute=((minutes%1440)+1440)%1440;
 if(minute<400)return regionalRoster().filter(p=>p.home.id===place).length;
 return regionalRoster().filter(p=>p.home.id===place||p.work.id===place).filter(p=>regionalResident(p,minutes).place===place).length;
}
