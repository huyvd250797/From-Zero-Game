import {drawTwoWheeler,drawTransitBus,drawTruck,drawAmbulance,drawFleetServiceKit,carRoadDetail} from './fleet-vehicle-detail.js';
import {detailBox} from './fleet-shapes.js';
import {drawFireApparatus} from './fire-apparatus.js';
import {fireBeaconsActive} from './emergency-visual.js';
import {realisticCoachwork} from './vehicle-asset-mesh.js';
import {COACHWORK_ASSETS} from './vehicle-coachwork-assets.js';
import {coachworkColor,COACHWORK} from './vehicle-coachwork.js';
import {collectionModel,collectionPlate} from './vehicle-collection.js';
import {sculptCar,vehicleDimensions,finishFor,validPaint,withSurface,VEHICLE_BODY_PROFILES} from './vehicle-design.js';
// Shared triangle geometry for all renderers. Local forward = +Z, wheels rotate about X.
const rgb=s=>{const n=parseInt(s.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const colors={VEH_BIKE:'#429b88',VEH_MOTO:'#d5a84d',VEH_CAR:'#e8ebe6',VEH_EV:'#7cc8dc',VEH_LUX:'#8d80b8',VEH_TRUCK:'#c9b395',BUS:'#3c95d0',TAXI:'#e6be43'};
export const vehicleRadius=id=>['VEH_BIKE','VEH_MOTO'].includes(id)?.32:.28;
function wheel(m,x,z,r,width,phase,steer,lod,spokes,style,compact=false){
 const narrow=style==='bike'||style==='motorcycle',count=lod===2?8:lod===1?(compact?12:16):(compact?18:28);
 const c=Math.cos(steer),s=Math.sin(steer),pt=(u,a,rr)=>[x+u*c+Math.sin(a)*rr*s,r+Math.cos(a)*rr,z-u*s+Math.sin(a)*rr*c];
 const bands=lod===2||compact?[[-.5,.87],[-.5,1],[.5,1],[.5,.87]]:[[-.50,.68],[-.54,.87],[-.48,.953],[-.31,1],[.31,1],[.48,.953],[.54,.87],[.50,.68]];
 withSurface(m,'rubber',()=>{
  for(let i=0;i<count;i++){
   const a=i*2*Math.PI/count+phase,b=(i+1)*2*Math.PI/count+phase;
   for(let k=1;k<bands.length;k++){
    const [u,h]=bands[k-1],[v,j]=bands[k],shade=k===3||k===4?'#24292e':'#181d22',col=rgb(shade);
    m.quad(pt(u*width,a,r*h),pt(u*width,b,r*h),pt(v*width,b,r*j),pt(v*width,a,r*j),col);
   }
   if(lod===0&&!compact&&style!=='bike'&&i%2===0){
    const col=rgb('#2e363e');
    m.quad(pt(-width*.29,a+.04,r*1.002),pt(width*.29,a+.085,r*1.002),
      pt(width*.29,a+.123,r*1.002),pt(-width*.29,a+.083,r*1.002),col);
   }
  }
 });
 for(const side of [-1,1]){
  const u=width*.508*side,disc=style==='commercial'?.67:style==='bike'?.12:.52;
  for(let i=0;i<count;i++){
   const a=i*2*Math.PI/count+phase,b=(i+1)*2*Math.PI/count+phase;
   withSurface(m,'chrome',()=>{
    m.quad(pt(u,a,r*.71),pt(u,b,r*.71),pt(u,b,r*.635),pt(u,a,r*.635),rgb('#aebbc3'));
    m.tri(pt(u*.84,0,0),pt(u*.84,a,r*disc),pt(u*.84,b,r*disc),rgb(style==='commercial'?'#667680':'#555e67'));
   });
  }
  if(lod!==2)for(let i=0;i<spokes;i++){
   const a=i*2*Math.PI/spokes+phase,spread=style==='bike'?.022:style==='motorcycle'?.060:.12;
   withSurface(m,'chrome',()=>m.quad(pt(u,a-spread,r*.147),pt(u,a+spread,r*.147),
     pt(u,a+spread*.48+.15,r*.646),pt(u,a-spread*.48+.15,r*.646),rgb('#bbc6cc')));
  }
  if(lod===0&&!narrow)for(let k=0;k<5;k++){
   const a=k*2*Math.PI/5+phase;
   withSurface(m,'chrome',()=>m.tri(pt(u*1.06,a-.08,r*.20),pt(u*1.06,a+.08,r*.20),pt(u*1.06,a,r*.31),rgb('#9eaeb9')));
  }
 }
}
function beam(m,a,b,w,col){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;const ref=Math.abs(dy/l)>.9?[1,0,0]:[0,1,0],u=[dy*ref[2]-dz*ref[1],dz*ref[0]-dx*ref[2],dx*ref[1]-dy*ref[0]],n=Math.hypot(...u)||1;const x=u.map(v=>v/n*w/2),y=[(dy*x[2]-dz*x[1])/l,(dz*x[0]-dx*x[2])/l,(dx*x[1]-dy*x[0])/l],p=(v,i)=>v.map((v,j)=>v+x[j]*(i&1?1:-1)+y[j]*(i&2?1:-1));for(const [i,j] of [[0,1],[1,3],[3,2],[2,0]])m.quad(p(a,i),p(a,j),p(b,j),p(b,i),rgb(col));}
// Rounded CB250P fairing and anatomical seated officer; bounded detail by LOD.
function oval(m,x,y,z,rx,ry,rz,col,lod=1){const n=lod===2?5:lod===1?10:14,k=lod===2?3:6,c=rgb(col),p=(j,i)=>{const a=Math.PI*j/k,b=2*Math.PI*i/n;return [x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];};for(let j=0;j<k;j++)for(let i=0;i<n;i++){const a=p(j,i),b=p(j,i+1),d=p(j+1,i),e=p(j+1,i+1);if(j)m.tri(a,b,d,c);if(j<k-1)m.tri(b,e,d,c);}}
function drawPoliceMotorcycle(m,v,lod,t,steer){const flash=Math.floor(t*4)%2===0,uniform='#d1bc91',trousers='#b9a378',boot='#28343a',white='#f4f3ea',skin='#e1af86';withSurface(m,'paint',()=>{oval(m,0,.72,.37,.29,.27,.35,white,lod);for(const x of [-.31,.31])oval(m,x,.68,-.44,.15,.22,.33,white,lod);});withSurface(m,'glass',()=>{m.quad([-.21,.92,.64],[.21,.92,.64],[.16,1.24,.46],[-.16,1.24,.46],rgb('#819eab'));});withSurface(m,'chrome',()=>{beam(m,[-.18,.91,.59],[-.15,1.24,.46],.028,'#c9d4d5');beam(m,[.18,.91,.59],[.15,1.24,.46],.028,'#c9d4d5');});oval(m,0,.82,.65,.17,.10,.04,'#e4eceb',lod);for(const side of [-1,1]){m.box(side*.43,.65,-.43,.022,.07,.39,'#325e82');m.box(side*.31,.79,-.72,.17,.065,.05,'#a73732');withSurface(m,v.priority?'emissive':'lamp',()=>oval(m,side*.28,1.02,.48,.075,.058,.065,side<0?(flash&&v.priority?'#ff5043':'#a54743'):(!flash&&v.priority?'#4eafff':'#416b9d'),lod));
 // Rider seated on saddle, bent knees and boots on foot pegs, arms reaching handlebars.
 if(lod<2)oval(m,side*.135,.88,-.10,.118,.155,.16,trousers,lod);beam(m,[side*.14,.89,-.12],[side*.25,.65,.04],.18,trousers);beam(m,[side*.25,.65,.04],[side*.25,.43,-.15],.14,trousers);oval(m,side*.25,.43,-.09,.088,.078,.16,boot,lod);if(lod<2)oval(m,side*.205,1.39,-.13,.10,.115,.12,uniform,lod);beam(m,[side*.20,1.40,-.13],[side*.29,1.23,.14],.13,uniform);beam(m,[side*.29,1.23,.14],[side*.30+steer*.04,1.11,.42],.115,uniform);if(lod<2)oval(m,side*.30+steer*.04,1.11,.42,.065,.060,.065,boot,lod);if(lod<2){m.box(side*.19,1.48,-.13,.105,.025,.13,'#c43736');m.box(side*.19,1.505,-.13,.04,.012,.04,'#f1d183');}}
 oval(m,0,1.19,-.13,.21,.28,.155,uniform,lod);m.box(0,.98,-.13,.39,.068,.28,boot);oval(m,0,1.53,-.10,.126,.16,.128,skin,lod);oval(m,0,1.64,-.115,.16,.14,.166,'#e5d9b9',lod);oval(m,0,1.60,.01,.143,.049,.09,'#394a53',lod);if(lod<2){m.box(0,1.32,.015,.025,.16,.013,'#9f8d6d');for(const x of [-.095,.095])m.box(x,1.28,.022,.10,.065,.015,'#b3a17b');m.box(-.094,1.41,.028,.05,.045,.015,'#c23e35');m.box(.10,1.41,.028,.07,.024,.015,'#ded0ad');m.box(0,1.68,.036,.055,.045,.013,'#bd433a');}}
export function drawVehicle(m,v,yaw=v.yaw||0,visual={},low=false,night=false,t=0){const start=m.v.length,id=v.id,bike=id==='VEH_BIKE',moto=id==='VEH_MOTO',bus=id==='BUS',truck=id==='VEH_TRUCK',col=validPaint(v.color)?v.color:collectionModel(id)?.color||colors[id]||colors.VEH_CAR,r=vehicleRadius(id),phase=(visual.wheelDistance??visual.distance??0)/r,steer=visual.steer||0,lightHealth=v.condition?.lights??100,lightOK=side=>lightHealth>8&&(lightHealth>=45||side!==-1);const lod=visual.lod??(low?2:0);m.beginVehicle?.(col,finishFor(v));
 if(bike||moto){
  for(const z of [-.68,.68])wheel(m,0,z,r,moto?.15:.081,phase,z>0?steer:0,lod,bike?18:6,bike?'bike':'motorcycle');
  drawTwoWheeler(m,id,col,lod,phase,steer,visual.braking,night,lightOK(0),v.service==='police');
 }else{
  const {w,d}=vehicleDimensions(id);
  if(bus)drawTransitBus(m,v,col,lod,visual.doorsOpen);
  else if(truck&&v.service==='fire')drawFireApparatus(m,w,d,lod,fireBeaconsActive(v),t);
  else if(truck)drawTruck(m,v,col,lod);
  else if(v.service==='ambulance')drawAmbulance(m,col,lod);
  else if(COACHWORK_ASSETS[id]){
   if(!visual.skipCoachwork)for(const [role,vertices] of Object.entries(visual.realistic?realisticCoachwork(id,lod):COACHWORK_ASSETS[id][lod])){
    const c=coachworkColor(role,rgb(col),night,visual.braking,lightHealth>8);
    withSurface(m,role==='head'||role==='tail'?(night||role==='tail'&&visual.braking?'emissive':'lamp'):role==='plate'?'trim':role,()=>{
     for(let i=0;i<vertices.length;i+=9){
      const color=(role==='head'||role==='tail')&&lightHealth<45&&vertices[i]<0?coachworkColor(role,rgb(col),false,false,false):c;
      m.tri(vertices.slice(i,i+3),vertices.slice(i+3,i+6),vertices.slice(i+6,i+9),color);
     }
    });
   }
  }else{
   sculptCar(m,id,w,d,col,lod);
   carRoadDetail(m,id,w,d,lod,VEHICLE_BODY_PROFILES[id]?.roof??1.02);
  }
  const commercial=truck||bus;
  for(const side of [-1,1])for(const z of [-d*.32,d*.32]){
   wheel(m,side*w*.46,z,r,commercial?.206:.192,phase,z>0?steer:0,lod,commercial?6:COACHWORK[id]?.rim||6,commercial?'commercial':'car',!!COACHWORK_ASSETS[id]&&!visual.assetWheels&&!visual.realistic);
   if(commercial&&z<0&&lod<2&&truck)wheel(m,side*w*.346,z,r,.183,phase,0,lod,6,'commercial');
  }
  for(const side of [-1,1]){
   if(!COACHWORK_ASSETS[id]){
    const xx=side*w*(commercial?.354:.335),zz=d*.507,headY=commercial?.55:.46,tailY=bus?.56:truck?.46:.51;
    const headSize=commercial?w*.225:w*.205, tailSize=bus?.193:.216;
    detailBox(m,'trim',xx,headY-.025,zz-.006,headSize+.032,.112,.046,'#26333d');
    detailBox(m,night&&lightOK(side)?'emissive':'lamp',xx,headY,zz+.020,headSize,.057,.025,lightOK(side)?night?'#fff4ad':'#dce9e6':'#354047');
    detailBox(m,'trim',xx,tailY-.02,-zz,tailSize+.044,bus?.18:.128,.043,'#432c36');
    detailBox(m,(night||visual.braking)&&lightOK(side)?'emissive':'lamp',xx,tailY+.034,-zz-.029,tailSize,.047,.026,
      lightOK(side)?visual.braking?'#ff4737':night?'#ff3028':'#ad3641':'#493033');
    if(lod<2&&lightOK(side)){
     detailBox(m,'lamp',xx,tailY-.038,-zz-.026,tailSize*.79,.023,.017,'#adbcc5');
     detailBox(m,'chrome',xx,headY+.037,zz+.023,headSize*.93,.008,.011,'#bcc9cf');
    }
   }
   if(visual.gear===-1&&lightOK(side))withSurface(m,'emissive',()=>m.box(side*w*.21,.40,-d*.522,.10,.055,.015,'#fff4ad'));if(visual.indicator===side&&Math.floor(t*2)%2===0){m.box(side*w*.47,.45,d*.51,.12,.11,.045,'#ffba32');m.box(side*w*.47,.45,-d*.51,.12,.11,.045,'#ffba32');}}if(!COACHWORK_ASSETS[id])m.box(0,.36,-d*.514,.33,.12,.025,'#e2e7de');if(lod<2){if(!COACHWORK_ASSETS[id])m.box(0,.33,d*.514,.31,.09,.025,'#e2e7de');if(collectionModel(id)){const digits=collectionPlate(id,v.key||v.owner||id).slice(-5),glyphs=['012345','12','01643','01236','5612','05623','056234','012','0123456','012356'];const seg=[[0,.022,.028,.005],[.015,.011,.005,.021],[.015,-.011,.005,.021],[0,-.022,.028,.005],[-.015,-.011,.005,.021],[-.015,.011,.005,.021],[0,0,.028,.005]];for(const sign of [-1,1])for(const [j,n] of [...digits].entries())for(const k of glyphs[Number(n)]){const [dx,dy,ww,hh]=seg[Number(k)],x=sign*((j-2)*.045+dx),y=.377+dy,z=sign*d*.535;withSurface(m,'trim',()=>m.quad([x-ww/2,y-hh/2,z],[x+ww/2,y-hh/2,z],[x+ww/2,y+hh/2,z],[x-ww/2,y+hh/2,z],rgb('#35434a')));}}else for(const sign of [-1,1])for(let i=0;i<4;i++)m.box((i-1.5)*.048,.355,sign*d*.535,.018,.025,.009,'#35434a');}}
 if(v.service==='police'&&moto)drawPoliceMotorcycle(m,v,lod,t,steer);
 if(!bike&&!moto&&v.service)drawFleetServiceKit(m,v,lod,t);
 const condition=v.condition;if(condition){const dent=(100-condition.body)/100;if(dent>.12){for(let i=start;i<m.v.length;i+=6){if(m.v[i+1]>.28&&Math.abs(m.v[i+2])>.85){m.v[i+2]*=1-dent*.12;m.v[i]*=1-dent*.045;}}}if(condition.glass<75&&!bike&&!moto){const {d}=vehicleDimensions(id);const p=VEHICLE_BODY_PROFILES[id]||VEHICLE_BODY_PROFILES.VEH_CAR;const glassPoint=(x,y)=>[x,y,bus||truck?d*.49+.019:d*(p.cabinFront+(p.roofFront-p.cabinFront)*(y-.65)/(p.roof-.65))+.018];const base=bus||truck?1.03:.65+(p.roof-.65)*.50;for(let k=0;k<3;k++){const x=-.20+k*.17;beam(m,glassPoint(x-.10,base-.07),glassPoint(x+.03,base+.025),.013,'#d0e1e2');beam(m,glassPoint(x+.03,base+.025),glassPoint(x+.08,base+.08),.012,'#d0e1e2');}}}const c=Math.cos(yaw),s=Math.sin(yaw),roll=visual.roll||0,rc=Math.cos(roll),rs=Math.sin(roll);for(let i=start;i<m.v.length;i+=6){const raw=m.v[i],y=m.v[i+1],x=raw*rc-y*rs,z=m.v[i+2];m.v[i+1]=Math.max(.015,raw*rs+y*rc);m.v[i]=v.pos.x+x*c+z*s;m.v[i+2]=v.pos.z-x*s+z*c;}}
export function drawSignal(m,x,z,phase,yaw=0){const start=m.v.length;m.box(0,0,0,.14,2.65,.14,'#657577');m.box(0,2.35,0,.32,.76,.22,'#263238');for(const [i,p,c] of [[0,'green','#45e875'],[1,'amber','#ffc344'],[2,'red','#ff5145']])m.box(0,2.40+i*.23,.125,.21,.18,.07,phase===p?c:'#475453');const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=start;i<m.v.length;i+=6){const a=m.v[i],b=m.v[i+2];m.v[i]=x+a*c+b*s;m.v[i+2]=z-a*s+b*c;}}
