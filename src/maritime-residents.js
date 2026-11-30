import{payObservedFare}from'./economy-transport-costs.js';
import {regionalRoster} from './regional-population.js';
import {regionalRoute} from './regional-navigation.js';
import {PORTS,distance,mix,bearing,FARE} from './maritime-chart.js';

let plan;
function itinerary(){
 if(plan)return plan;
 const candidates=regionalRoster().filter(p=>p.age>=18).sort((a,b)=>distance(a.home,PORTS.mainland.shore)-distance(b.home,PORTS.mainland.shore));
 for(const npc of candidates){
  const home={x:npc.home.door[0],z:npc.home.door[1]},arrival=PORTS.mainland.shore;
  const outbound=regionalRoute(home,arrival,'walk'),back=regionalRoute(arrival,home,'walk');
  if(!outbound?.path.length||!back?.path.length)continue;
  const track=(from,route)=>{
   const points=[from,...route.path];let total=0;
   const knots=points.map((p,i)=>({p,at:i?(total+=distance(points[i-1],p)):0}));
   return {knots,total};
  };
  plan={npc,out:track(home,outbound),back:track(arrival,back)};
  return plan;
 }
 return null;
}
const atDistance=(track,at)=>{
 let i=1;while(i<track.knots.length-1&&track.knots[i].at<at)i++;
 const a=track.knots[i-1],b=track.knots[i],t=Math.max(0,Math.min(1,(at-a.at)/(b.at-a.at||1)));
 return {...mix(a.p,b.p,t),yaw:bearing(a.p,b.p)};
};
const islandWalk={x:721,z:250};
const available=(ship,port)=>ship.phase==='berth'&&ship.port===port;
export const maritimeNpcBusy=n=>['boarding','leaving'].includes(n?.phase);
export function maritimeNpcTick(m,s=null){
 if(!m.npcTrip){
  const day=Math.floor(m.at/1440),time=m.at%1440;
  if(time!==480||day%2!==0||day===m.lastNpcDay||!itinerary())return;
  m.lastNpcDay=day;m.npcTrip={phase:'out',port:'mainland',progress:0,spent:0};
 }
 const n=m.npcTrip,plan=itinerary();
 if(!plan){m.npcTrip=null;return;}
 const ship=m.ships.ferry;
 if(n.phase==='out'||n.phase==='back'){
  const length=plan[n.phase].total;
  n.progress=Math.min(length,n.progress+4);
  if(n.progress>=length){
   if(n.phase==='out'){n.phase='wait';n.progress=0;}else m.npcTrip=null;
  }
 }else if(n.phase==='wait'&&available(ship,n.port)){
  if(s?.realEconomy&&!payObservedFare(s,plan.npc.id,'ferry',Math.floor(m.at/1440)+':'+n.port,FARE)){n.reason='INSUFFICIENT_FARE';return;}n.phase='boarding';n.progress=0;
 }else if(n.phase==='boarding'||n.phase==='leaving'){
  n.progress=Math.min(1,n.progress+.125);
  if(n.progress>=1){
   if(n.phase==='boarding'){n.phase='aboard';n.spent+=FARE;}
   else if(n.port==='island'){n.phase='island';n.progress=0;}
   else{n.phase='back';n.progress=0;}
  }
 }else if(n.phase==='aboard'&&ship.phase==='berth'&&ship.port!==n.port){
  n.phase='leaving';n.progress=0;n.port=ship.port;
 }else if(n.phase==='island'){
  n.progress++;
  if(n.progress>=54){n.phase='wait';n.progress=0;}
 }
}
export function maritimeResident(m,f=1){
 const n=m?.npcTrip,plan=n&&itinerary();
 if(!n||!plan)return null;
 const {npc}=plan,ship=m.ships.ferry,shore=PORTS[n.port].shore;
 let pos=shore,moving=false,yaw=0,aboard=false;let status='Chờ phà';
 if(n.phase==='out'||n.phase==='back'){
  pos=atDistance(plan[n.phase],Math.max(0,n.progress+(f-1)*4));yaw=pos.yaw;moving=true;
  status=n.phase==='out'?'Đi bộ tới nhà ga':'Từ bến phà về nhà';
 }else if(n.phase==='island'){
  const t=Math.min(1,Math.max(0,n.progress/8),Math.max(0,(54-n.progress)/8));
  pos=mix(shore,islandWalk,t);moving=t>0&&t<1;status='Thăm đảo Bình Minh';
 }else if(n.phase==='aboard'){
  pos=mix(ship.last,ship.pos,f);aboard=true;yaw=ship.yaw;status='Đi phà An Hải';
 }else if(maritimeNpcBusy(n)){
  const progress=Math.max(0,n.progress+(f-1)*.125),out=n.phase==='leaving';
  pos=out?mix(ship.pos,shore,progress):mix(shore,ship.pos,progress);aboard=true;moving=true;
  yaw=out?bearing(ship.pos,shore):bearing(shore,ship.pos);status=out?'Xuống phà':'Lên phà';
 }
 return {id:npc.id,npc,pos,yaw,moving,active:true,ambient:true,coastal:true,marineAboard:aboard,marinePhase:n.phase,
  inside:false,mode:moving?'walk':'idle',walkRate:1,status};
}
export function validMaritimeResident(m){
 const n=m.npcTrip;
 return (m.lastNpcDay===undefined||Number.isSafeInteger(m.lastNpcDay)&&m.lastNpcDay>=0&&m.lastNpcDay<=Math.floor(m.at/1440))&&
 (!n||['out','back','wait','boarding','leaving','aboard','island'].includes(n.phase)&&['mainland','island'].includes(n.port)&&
 Number.isFinite(n.progress)&&n.progress>=0&&n.progress<=1600&&[0,FARE,FARE*2].includes(n.spent));
}
