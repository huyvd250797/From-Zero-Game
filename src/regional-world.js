import {hotelById} from './tourism-catalog.js';
// The city keeps its original coordinate space. Region data is independent of render chunks.
export const CORE_SIZE=384;
export const WORLD=Object.freeze({min:-384,max:768,span:1152,seed:410062});
export const inCore=(x,z)=>x>=0&&x<CORE_SIZE&&z>=0&&z<CORE_SIZE;
export const inWorld=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=WORLD.min&&x<WORLD.max&&z>=WORLD.min&&z<WORLD.max;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fade=t=>t*t*(3-2*t);
export function coordinateNoise(x,z,salt=0){
 let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(WORLD.seed+salt,1274126177);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}
const layout=[
 ['Tây Bắc','highlands'],['Bắc','forest'],['Đông Bắc','coast'],
 ['Tây','rural'],null,['Đông','coast'],
 ['Tây Nam','agriculture'],['Nam','industry'],['Đông Nam','coast']
];
const labels={cbd:'Thương mại',luxury:'Dân cư cao cấp',urban:'Dân cư',affordable:'Nhà ở xã hội',industry:'Công nghiệp',tourism:'Du lịch ven biển',agriculture:'Nông nghiệp',airport:'Quy hoạch sân bay',seaport:'Quy hoạch cảng',entertainment:'Giải trí',forest:'Rừng',highlands:'Đồi núi',rural:'Nông thôn'};
const profiles={
 highlands:['forest','highlands','rural','highlands','forest','rural'],
 forest:['forest','forest','luxury','urban','rural','entertainment'],
 coast:['tourism','tourism','urban','seaport','entertainment','tourism'],
 rural:['rural','agriculture','luxury','affordable','urban','cbd'],
 agriculture:['agriculture','rural','agriculture','rural','affordable','urban'],
 industry:['industry','affordable','industry','cbd','airport','industry']
};
const districts=[];
for(const [i,region] of layout.entries()){
 if(!region)continue;
 const x0=(i%3-1)*384,z0=(Math.floor(i/3)-1)*384;
 for(let j=0;j<5;j++){
  const type=profiles[region[1]][j],x=x0+(j%2)*192,z=z0+Math.floor(j/2)*128;
  districts.push(Object.freeze({id:`REG_${i}_${j}`,name:`${labels[type]} ${region[0]} ${j+1}`,region:region[0],type,
   minX:x,maxX:x+(j===4?384:192),minZ:z,maxZ:z+128,
   color:{coast:'#78a7ab',forest:'#688965',highlands:'#8c9770',rural:'#90a476',agriculture:'#a9ad73',industry:'#a0a294'}[region[1]]}));
 }
}
export const regionalDistricts=Object.freeze(districts);
const districtIndex=new Map(districts.flatMap(d=>Array.from({length:(d.maxX-d.minX)/192},(_,i)=>[`${d.minX+i*192}:${d.minZ}`,d])));
export const regionalDistrictAt=(x,z)=>districtIndex.get(`${Math.floor(x/192)*192}:${Math.floor(z/128)*128}`);
export const portals=Object.freeze([
 {id:'north',city:{x:80,z:16},outer:{x:80,z:-32},vertical:true},
 {id:'south',city:{x:304,z:368},outer:{x:304,z:416},vertical:true},
 {id:'west',city:{x:16,z:272},outer:{x:-32,z:272},vertical:false},
 {id:'east',city:{x:368,z:80},outer:{x:416,z:80},vertical:false}
].map(p=>Object.freeze(p)));
export function portalAt(x,z){
 return portals.find(p=>p.vertical
  ?Math.abs(x-p.city.x)<=3.3&&z>=Math.min(p.city.z,p.outer.z)&&z<=Math.max(p.city.z,p.outer.z)
  :Math.abs(z-p.city.z)<=3.3&&x>=Math.min(p.city.x,p.outer.x)&&x<=Math.max(p.city.x,p.outer.x));
}

export const WATER_LEVEL=0;
const lake={x:-213,z:181,rx:46,rz:39};
const ellipse=(x,z,b)=>((x-b.x)/b.rx)**2+((z-b.z)/b.rz)**2;
export function coastline(z){return 622+35*Math.sin(z/113)+22*Math.cos(z/56);}
const island={x:721,z:234,rx:23,rz:35};
export function regionalRiver(z){
 if(z>=0&&z<=384)return null;
 const north=z<0,d=north?-z:z-384;
 return {center:(north?288:270)+(north?-1:1)*d*.10+Math.sin(d/53)*16,half:(north?10:12.5)+Math.min(6,d*.045)};
}
export function terrainHeight(x,z){
 if(inCore(x,z))return 0;
 const fromCore=Math.max(-x,x-384,-z,z-384,0);
 const blend=fade(clamp(fromCore/46,0,1));
 const land=3.8+2.5*Math.sin(x/77)*Math.cos(z/96)+1.4*Math.sin((x+z)/34);
 const hills=33*Math.exp(-(((x+252)/129)**2+((z+252)/128)**2))+13*Math.exp(-(((x-95)/118)**2+((z+254)/109)**2));
 const coast=coastline(z)-x,coastal=clamp(coast*.15,-12,10);
 const basin=ellipse(x,z,lake),isle=ellipse(x,z,island);
 let height=x>535?Math.min(land+hills,coastal):land+hills;
 const river=regionalRiver(z);
 if(river){
  const bank=Math.abs(x-river.center)-river.half;
  if(bank<9)height=Math.min(height,bank*.58-.25);
 }
 return blend*(isle<1.3?Math.max(height,5*(1-isle)):basin<1.4?Math.min(height,(basin-1)*13):height);
}
export function terrainMaterial(x,z,h=terrainHeight(x,z)){
 if(h<-.025)return 'water';
 if(coastline(z)-x<19&&x>530||ellipse(x,z,island)<1.2)return 'sand';
 if(h>26)return 'rock';
 const type=regionalDistrictAt(x,z)?.type;
 if(type==='forest'||h>13)return 'forest';
 if(type==='agriculture')return 'field';
 if(['cbd','industry','airport','seaport','urban','affordable'].includes(type))return 'earth';
 return 'grass';
}

const xAxes=[-352,-272,-192,-112,-32,80,192,304,416,512,568,592];
const zAxes=[-352,-272,-192,-112,-32,80,176,272,416,512,608,704];
export const regionalRoads=[];
const nodeRows=new Map();
const pointKey=(x,z)=>`${x}:${z}`;
function getNode(x,z){
 const id=pointKey(x,z);
 if(!nodeRows.has(id))nodeRows.set(id,{id,x,z,links:[]});
 return nodeRows.get(id);
}
function road(a,b,kind,portal=null){
 const length=Math.hypot(a.x-b.x,a.z-b.z),vertical=a.x===b.x;
 const width=kind==='highway'?11:kind==='arterial'?8:6.6;
 const kmh=kind==='highway'?120:kind==='arterial'?70:portal?40:45;
 const samples=Array.from({length:Math.ceil(length/4)+1},(_,i)=>{
  const t=i/Math.ceil(length/4),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  return terrainHeight(x,z);
 });
 const wet=samples.some(h=>h<-.12);
 if(wet&&!(vertical&&a.x===-192||!vertical&&[ -32,416,-192,608].includes(a.z)&&samples[0]>=-.12&&samples.at(-1)>=-.12))return;
 const bridge=wet,tunnel=!wet&&vertical&&a.x===-272&&a.z===-272&&b.z===-192;
 const grade=(samples.at(-1)-samples[0])/length;
 if(Math.abs(grade)>.18)return;
 const n=getNode(a.x,a.z),m=getNode(b.x,b.z);
 const edge=Object.freeze({id:`R_${n.id}_${m.id}`,a:n,b:m,width,kmh,length,vertical,portal,bridge,tunnel,
  roadClass:kind==='highway'?'highway':'street',lanes:kind==='highway'?4:2,kind});
 n.links.push({to:m,edge});m.links.push({to:n,edge});regionalRoads.push(edge);
}
for(const x of xAxes)for(let i=1;i<zAxes.length;i++){
 const a=zAxes[i-1],b=zAxes[i];
 if(x>=0&&x<=384&&a<384&&b>0)continue;
 road({x,z:a},{x,z:b},x===-32||x===416?'highway':x===-192||x===512?'arterial':'local');
}
for(const z of zAxes)for(let i=1;i<xAxes.length;i++){
 const a=xAxes[i-1],b=xAxes[i];
 if(z>=0&&z<=384&&a<384&&b>0)continue;
 road({x:a,z},{x:b,z},z===-32||z===416?'highway':z===-192||z===608?'arterial':'local');
}
road({x:512,z:-192},{x:550,z:-192},'port');
for(const p of portals)road(p.city,p.outer,'local',p.id);
const reached=new Set(),frontier=portals.map(p=>nodeRows.get(pointKey(p.city.x,p.city.z))).filter(Boolean);
for(let i=0;i<frontier.length;i++){
 const n=frontier[i];if(reached.has(n.id))continue;reached.add(n.id);
 for(const {to} of n.links)if(!reached.has(to.id))frontier.push(to);
}
for(let i=regionalRoads.length-1;i>=0;i--)if(!reached.has(regionalRoads[i].a.id))regionalRoads.splice(i,1);
Object.freeze(regionalRoads);
export const regionalNodes=Object.freeze([...nodeRows.values()].filter(n=>reached.has(n.id)));
const roadIndex=new Map();
for(const r of regionalRoads){
 for(let i=Math.floor((Math.min(r.a.x,r.b.x)-7)/32);i<=Math.floor((Math.max(r.a.x,r.b.x)+7)/32);i++){
  for(let j=Math.floor((Math.min(r.a.z,r.b.z)-7)/32);j<=Math.floor((Math.max(r.a.z,r.b.z)+7)/32);j++){
   const k=pointKey(i,j);
   if(!roadIndex.has(k))roadIndex.set(k,[]);
   roadIndex.get(k).push(r);
  }
 }
}
const roadRows=(x,z)=>roadIndex.get(pointKey(Math.floor(x/32),Math.floor(z/32)))||[];
export {roadRows};
export function roadProjection(r,x,z){
 const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z;
 const t=clamp(((x-r.a.x)*dx+(z-r.a.z)*dz)/(r.length*r.length),0,1);
 return {x:r.a.x+t*dx,z:r.a.z+t*dz,t};
}
export function regionalRoadAt(x,z,extra=0){
 let best=null,score=Infinity;
 for(const r of roadRows(x,z)){
  const p=roadProjection(r,x,z),dist=Math.hypot(x-p.x,z-p.z);
  if(dist<=r.width/2+extra&&dist<score){best=r;score=dist;}
 }
 return best;
}
export function roadHeight(r,x,z){
 const p=roadProjection(r,x,z);
 if(r.tunnel)return terrainHeight(p.x,p.z)-Math.sin(Math.PI*p.t)**2*6;
 if(r.bridge){
  const a=terrainHeight(r.a.x,r.a.z),b=terrainHeight(r.b.x,r.b.z);
  return a+(b-a)*p.t+Math.sin(Math.PI*p.t)*4.2;
 }
 return Math.max(0,terrainHeight(p.x,p.z));
}
export function groundHeight(x,z){
 if(inCore(x,z))return 0;
 const r=regionalRoadAt(x,z);
 return r?(r.tunnel?roadHeight(r,x,z):Math.max(terrainHeight(x,z),roadHeight(r,x,z)))+.15:terrainHeight(x,z);
}

const kinds={
 cbd:['Trung tâm thương mại','BTY_MALL','office',17],
 luxury:['Biệt thự','BTY_HOUSE','house',6],
 urban:['Khu căn hộ','BTY_HOUSE','apartment',12],
 affordable:['Nhà trọ','BTY_HOUSE','rowhouse',5],
 industry:['Kho công nghiệp','BTY_OFFICE','industrial',9],
 tourism:['Điểm dừng ven biển','BTY_PARK','park',0],
 agriculture:['Chợ nông sản','BTY_SHOP','market',6],
 airport:['Quy hoạch sân bay','BTY_OFFICE','office',0],
 seaport:['Quy hoạch cảng biển','BTY_OFFICE','industrial',0],
 entertainment:['Quảng trường giải trí','BTY_PARK','park',0],
 forest:['Điểm dừng rừng','BTY_PARK','park',0],
 highlands:['Trạm đèo','BTY_PARK','park',0],
 rural:['Chợ làng','BTY_SHOP','market',5]
};
const unitNames={fire:'Trạm PCCC',police:'Trụ sở công an',ambulance:'Bệnh viện khu vực',clinic:'Phòng khám',tow:'Trạm cứu hộ',military:'Quy hoạch đơn vị quân sự'};
const servicePlan={
 REG_7_0:'fire',REG_5_0:'fire',
 REG_0_0:'police',REG_3_1:'police',REG_7_3:'police',
 REG_1_0:'ambulance',REG_3_2:'ambulance',REG_6_0:'ambulance',
 REG_0_1:'clinic',REG_1_2:'clinic',REG_3_0:'clinic',REG_6_1:'clinic',REG_7_2:'clinic',REG_8_0:'clinic',
 REG_0_2:'tow',REG_7_1:'tow',REG_8_1:'military'
};
const sites=[];
for(const district of regionalDistricts){
 const {minX,maxX,minZ,maxZ,type}=district;
 const candidates=regionalRoads.filter(r=>!r.portal&&r.kind!=='port'&&!r.bridge&&!r.tunnel&&r.kind!=='highway');
 for(let slot=0;slot<4;slot++){
  let selected=null,score=Infinity;
  const aim={x:minX+45+(slot%2)*96,z:minZ+32+Math.floor(slot/2)*63};
  for(const road of candidates){
   const projected=roadProjection(road,aim.x,aim.z);
   const t=clamp(projected.t,.23,.77);
   const point={x:road.a.x+(road.b.x-road.a.x)*t,z:road.a.z+(road.b.z-road.a.z)*t};
   for(const side of [-1,1]){
    const x=point.x+(road.vertical?side*16:0),z=point.z+(road.vertical?0:side*16);
    const door=[x-(road.vertical?side*7:0),z-(road.vertical?0:side*7)];
    if(x<minX+8||x>maxX-8||z<minZ+8||z>maxZ-8||terrainHeight(x,z)<.15||
       regionalRoadAt(x,z,7)||sites.some(p=>Math.hypot(x-p.x,z-p.z)<19))continue;
    const d=Math.hypot(x-aim.x,z-aim.z);
    if(d<score){score=d;selected={x,z,door,access:point,roadId:road.id};}
   }
  }
  if(!selected)continue;
  const [label,buildingType,style,height]=kinds[type],planned=type==='airport'||type==='seaport';
  const kind=planned?'planned':slot===0?'landmark':slot===1?'service':'residence';
  const unit=kind==='service'?servicePlan[district.id]:null;
  const name=unit?unitNames[unit]:slot===0||planned?label:slot===1?'Cửa hàng và điểm nghỉ':'Nhà dân';
  sites.push(Object.freeze({...selected,id:`SITE_${district.id}_${slot}`,district:district.id,unit,name:`${name} · ${district.name}`,
   address:`${slot+1} · ${district.name}`,kind,style:kind==='residence'?'rowhouse':style,
   type:unit==='ambulance'?'BTY_HOSPITAL':kind==='service'?'BTY_SHOP':buildingType,w:10,d:10,
   h:planned?0:kind==='residence'?4+Math.floor(coordinateNoise(selected.x|0,selected.z|0)*5):kind==='service'?6:height,
   color:district.color,capacity:kind==='residence'?12:45,hours:unit?[0,1440]:[360,1320],icon:planned?'◇':'●',
   interactive:!planned,planned,parking:{x:selected.door[0],z:selected.door[1]}}));
 }
}
for(let i=0;i<sites.length;i++){const p=sites[i],h=hotelById(p.id);if(h)sites[i]=Object.freeze({...p,name:h.name,h:h.height,style:h.style,type:'BTY_OFFICE',hours:[0,1440],icon:'🏨',hotel:true});}
export const regionalSites=Object.freeze(sites);
export const regionalPlaces=Object.freeze(sites.filter(p=>p.interactive||p.planned));
export const regionalPlace=id=>regionalPlaces.find(p=>p.id===id);
const siteIndex=new Map();
for(const site of sites){
 for(let a=Math.floor((site.x-6)/32);a<=Math.floor((site.x+6)/32);a++)for(let b=Math.floor((site.z-6)/32);b<=Math.floor((site.z+6)/32);b++){
  const k=pointKey(a,b);if(!siteIndex.has(k))siteIndex.set(k,[]);siteIndex.get(k).push(site);
 }
}
export const regionalSiteRows=(x,z)=>siteIndex.get(pointKey(Math.floor(x/32),Math.floor(z/32)))||[];
export function regionalWalkable(x,z){
 if(!inWorld(x,z))return false;
 if(Math.max(-x,x-384,-z,z-384)<=1.01&&!portalAt(x,z)&&!pedestrianPortalAt(x,z))return false;
 const road=regionalRoadAt(x,z);
 if(!road&&terrainHeight(x,z)<-.03)return false;
 if(!road){
  const h=terrainHeight(x,z);
  if(Math.max(Math.abs(terrainHeight(x+.7,z)-h),Math.abs(terrainHeight(x,z+.7)-h))>.53)return false;
 }
 return !regionalSiteRows(x,z).some(p=>p.h&&Math.abs(x-p.x)<p.w/2+.65&&Math.abs(z-p.z)<p.d/2+.65);
}
export const worldPlan=Object.freeze({
 airport:regionalDistricts.find(d=>d.type==='airport'),
 seaport:regionalDistricts.find(d=>d.type==='seaport'),
 island,
 metro:Object.freeze([
  {id:'METRO_VIADUCT',kind:'elevated',level:1,stations:[{x:-192,z:272},{x:16,z:272},{x:192,z:272},{x:368,z:80},{x:512,z:80}],depot:{x:512,z:176}},
  {id:'METRO_TUNNEL',kind:'underground',level:-1,stations:[{x:80,z:-112},{x:80,z:16},{x:192,z:176},{x:304,z:368},{x:304,z:512}],depot:{x:304,z:608}}
 ])
});

export function gradeAt(x,z,yaw,span=2){
 if(inCore(x,z))return 0;
 const dx=Math.sin(yaw)*span/2,dz=Math.cos(yaw)*span/2;
 return clamp((groundHeight(x+dx,z+dz)-groundHeight(x-dx,z-dz))/span,-.28,.28);
}

export const pedestrianPortals=Object.freeze(portals.map(p=>{
 const offset=p.vertical?{x:5,z:0}:{x:0,z:5};
 return Object.freeze({...p,city:{x:p.city.x+offset.x,z:p.city.z+offset.z},
  outer:{x:p.outer.x+offset.x,z:p.outer.z+offset.z}});
}));
export function pedestrianPortalAt(x,z){
 return pedestrianPortals.find(p=>p.vertical
  ?Math.abs(x-p.city.x)<=.85&&z>=Math.min(p.city.z,p.outer.z)&&z<=Math.max(p.city.z,p.outer.z)
  :Math.abs(z-p.city.z)<=.85&&x>=Math.min(p.city.x,p.outer.x)&&x<=Math.max(p.city.x,p.outer.x));
}
export function pedestrianHeight(x,z){
 const p=pedestrianPortalAt(x,z);
 const ground=groundHeight(x,z);
 if(!p)return ground;
 const d=Math.hypot(x-p.city.x,z-p.city.z);
 return ground+5.2*Math.min(1,d/8,Math.max(0,(44-d)/9));
}

export function regionalLaneGraph(){
 return regionalRoads.flatMap(edge=>[1,-1].flatMap(direction=>
  Array.from({length:edge.lanes/2},(_,lane)=>({
   id:`${edge.id}:${direction}:${lane}`,road:edge.id,from:direction===1?edge.a.id:edge.b.id,
   to:direction===1?edge.b.id:edge.a.id,kmh:edge.kmh,level:edge.bridge?1:edge.tunnel?-1:0,width:edge.width/edge.lanes
  }))));
}

export function actorElevation(actor){
 const p=actor.pos;
 if(['rail','station'].includes(actor.layer||p.layer)&&Number.isFinite(p.y))return p.y;
 return (actor.kind==='pedestrian'||actor.id==='pedestrian'?pedestrianHeight:groundHeight)(p.x,p.z);
}
export function separatedByElevation(a,b){
 if(!a?.pos||!b?.pos)return false;
 if(['rail','station'].includes(a.layer||a.pos.layer)||['rail','station'].includes(b.layer||b.pos.layer))return Math.abs(actorElevation(a)-actorElevation(b))>2.9;
 if(a.kind!=='pedestrian'&&b.kind!=='pedestrian'&&a.id!=='pedestrian'&&b.id!=='pedestrian'&&inCore(a.pos.x,a.pos.z)&&inCore(b.pos.x,b.pos.z))return false;
 return Math.abs(actorElevation(a)-actorElevation(b))>2.9;
}
