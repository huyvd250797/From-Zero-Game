import {inWorld,terrainHeight} from './regional-world.js';
import {beachAt,seaDepth} from './coastal-water.js';

const p=(x,z)=>Object.freeze({x,z});
const dock=(id,name,kind,shore,water,length,width)=>Object.freeze({id,name,kind,shore,water,length,width});
export const PORTS=Object.freeze({
 cargo:dock('PORT_AL','Cảng quốc tế An Lạc','cargo',p(550,-192),p(608,-192),32,12),
 mainland:dock('PORT_AH','Bến phà An Hải','ferry',p(644,78),p(674,78),15,6),
 island:dock('PORT_DB','Bến đảo Bình Minh','ferry',p(708,245),p(690,245),15,6),
 fish:dock('PORT_BM','Cảng cá Bình Minh','fish',p(638,243),p(670,243),12,5),
 marina:dock('PORT_VN','Bến du thuyền Vịnh Ngọc','personal',p(621,-310),p(657,-310),9,4)
});
export const portList=Object.freeze(Object.values(PORTS));
export const vesselSpecs=Object.freeze({
 cargo:{name:'An Lạc Trader',length:29,width:8.6,draft:3.1,speed:16,accel:2.1,capacity:4,color:0x963c2f},
 ferry:{name:'An Hải 01',length:12.8,width:4.5,draft:1.15,speed:18,accel:3.7,capacity:12,color:0xf3e5be},
 fish:{name:'Bình Minh 06',length:8.4,width:3.3,draft:.85,speed:14,accel:3,capacity:9,color:0x327d77},
 personal:{name:'Ca nô Vịnh Ngọc',length:5.4,width:2.25,draft:.65,speed:20,accel:5,capacity:3,color:0xf2ece1},
 rescue:{name:'Cứu hộ An Lạc',length:6.4,width:2.6,draft:.65,speed:23,accel:5,capacity:4,color:0xe36224}
});
export const DISTANCE_SPEED=2.5; // Tỷ lệ đoạn tuyến, tính theo phút game.
export const FARE=26000;
export const BOAT_PRICE=1450000;
export const WAIT_BERTH=p(752,-325);
export const FISHING_GROUND=p(742,300);
export const paths=Object.freeze({
 inbound:[WAIT_BERTH,p(684,-306),p(660,-267),p(617,-238),p(608,-216),PORTS.cargo.water],
 outbound:[PORTS.cargo.water,p(608,-166),p(637,-142),p(724,-148),p(741,-220),WAIT_BERTH],
 island:[PORTS.mainland.water,p(678,93),p(695,114),p(690,214),PORTS.island.water],
 mainland:[PORTS.island.water,p(690,263),p(695,276),p(682,279),p(679,258),p(684,178),p(687,127),p(699,96),p(697,65),p(681,64),p(674,68),PORTS.mainland.water],
 fishOut:[PORTS.fish.water,p(675,274),p(688,305),FISHING_GROUND],
 fishIn:[FISHING_GROUND,p(686,320),p(678,285),p(679,253),p(684,234),p(677,227),p(670,233),PORTS.fish.water]
});
export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const headingMix=(a,b,t)=>a+wrap(b-a)*t;
export function seaClear(pos,minute,spec,loaded=false){
 if(!inWorld(pos.x,pos.z)||beachAt(pos.x,pos.z)&&seaDepth(pos.x,pos.z,minute)<4.5)return false;
 const draft=spec.draft+(loaded?.52:0)+.35;
 return seaDepth(pos.x,pos.z,minute)>=draft&&terrainHeight(pos.x,pos.z)<-.35;
}
export function hullClear(point,yaw,minute,spec,loaded=false){
 const x=Math.sin(yaw),z=Math.cos(yaw);
 for(const [forward,side] of [[0,0],[-.42,0],[.42,0],[0,-.49],[0,.49],[-.31,-.39],[-.31,.39],[.29,-.39],[.29,.39]]){
  const a=forward*spec.length,b=side*spec.width;
  if(!seaClear({x:point.x+x*a+z*b,z:point.z+z*a-x*b},minute,spec,loaded))return false;
 }
 return true;
}
export function sweptHull(from,to,yaw,minute,spec,loaded=false){
 const n=Math.max(1,Math.ceil(distance(from,to)/1.35));
 for(let i=1;i<=n;i++)if(!hullClear(mix(from,to,i/n),yaw,minute,spec,loaded))return false;
 return true;
}
export function pierHeight(x,z){
 for(const port of portList){
  if(Math.abs(z-port.shore.z)>1.28||x<Math.min(port.shore.x,port.water.x)||x>Math.max(port.shore.x,port.water.x))continue;
  return Math.max(terrainHeight(x,z)+.06,.76);
 }
 return null;
}
export const nearestPort=(pos,range=4)=>portList.find(port=>distance(port.shore,pos)<=range);
export const portPlaces=portList.map(port=>({
 id:port.id,name:port.name,x:port.shore.x,z:port.shore.z,door:[port.shore.x,port.shore.z],
 type:'BTY_PORT',w:8,d:8,icon:'⚓',hours:[0,1440],port
}));
export const portPlace=id=>portPlaces.find(p=>p.id===id);
