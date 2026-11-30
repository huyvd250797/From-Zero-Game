import {freightMapActors} from './economy-carriers.js';
import {RAIL,STATIONS,metroPlaces} from './metro-layout.js';
import {trainPose} from './metro.js';
import {ALX,AIRFIELD} from './airport-layout.js';
import {aircraftPose} from './aviation.js';
import {portPlaces} from './maritime-chart.js';
import {shipRoute} from './maritime-route.js';
import {BEACHES,flag} from './coastal-water.js';
import {coastline} from './regional-world.js';
import {WORLD,inCore,regionalDistricts,regionalPlaces,regionalRoads,terrainMaterial,worldPlan} from './regional-world.js';
import {RING_ACCESS} from './road-standards.js';
import {BUS_LINES,busServices,scheduledBuses} from './mobility.js';
import {busStations} from './bus-stations.js';
import {businessPlace} from './business-state.js';
import {npcWorld} from './social.js';
import {parkedVehicles} from './transport-state.js';
import {currentHomePlace} from './housing-state.js';
import {SIZE, river, districts,roadNetwork,sites,places,roadPoint,urbanPlan} from './world.js';
const backgrounds=new Map();
function background(w,h){const key=w+':'+h;if(backgrounds.has(key))return backgrounds.get(key);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),sx=w/SIZE,sz=h/SIZE;g.fillStyle='#dbe4ce';g.fillRect(0,0,w,h);g.globalAlpha=.17;for(const d of districts){g.fillStyle=d.color;g.fillRect(d.minX*sx,d.minZ*sz,(d.maxX-d.minX)*sx,(d.maxZ-d.minZ)*sz)}g.globalAlpha=1;g.fillStyle='#398e9d';g.beginPath();for(const [i,b] of river.samples.entries())i?g.lineTo(b.left*sx,b.z*sz):g.moveTo(b.left*sx,b.z*sz);for(const b of [...river.samples].reverse())g.lineTo(b.right*sx,b.z*sz);g.closePath();g.fill();g.strokeStyle='#82b5a4';g.lineWidth=2*sx;g.stroke();for(const r of roadNetwork){g.strokeStyle=r.roadClass==='boulevard'?'#465763':r.kind==='avenue'?'#535d67':'#687378';g.lineWidth=r.width*(r.axis==='x'?sx:sz);g.lineJoin='round';g.beginPath();for(const [a,b] of urbanPlan.ranges(r,0,SIZE)){const n=Math.ceil(b-a);for(let i=0;i<=n;i++){const p=roadPoint(r,a+(b-a)*i/n);if(i)g.lineTo(p.x*sx,p.z*sz);else g.moveTo(p.x*sx,p.z*sz);}}g.stroke();if(w>=300){g.strokeStyle='#d4d7c6';g.lineWidth=.32*sx;g.setLineDash([2*sx,3*sx]);g.stroke();g.setLineDash([]);}}for(const d of urbanPlan.diagonals){g.strokeStyle=d.kind==='highway'?'#3c5068':d.kind==='ramp'?'#4d687b':d.kind==='shore'?'#67757a':'#687378';g.lineWidth=d.width*sx;g.lineJoin='round';g.lineCap='round';g.beginPath();d.points.forEach((p,i)=>i?g.lineTo(p.x*sx,p.z*sz):g.moveTo(p.x*sx,p.z*sz));if(d.kind==='shore'){g.strokeStyle='#a9b99c';g.lineWidth=(d.width+2.6)*sx;g.stroke();g.strokeStyle='#67757a';g.lineWidth=d.width*sx;}g.stroke();if(w>=300){g.strokeStyle='#d5dbca';g.lineWidth=.35*sx;g.setLineDash([2*sx,3*sx]);g.stroke();g.setLineDash([]);}}if(w>=300){g.font='bold 10px system-ui';g.save();g.translate(375*sx,140*sz);g.rotate(-Math.PI/2);g.strokeStyle='#263e39';g.lineWidth=2.5;g.strokeText('VÀNH ĐAI AN LẠC',0,0);g.fillStyle='#e8eddf';g.fillText('VÀNH ĐAI AN LẠC',0,0);g.restore();for(const r of RING_ACCESS){g.beginPath();g.arc(r.ring.x*sx,r.ring.z*sz,3,0,Math.PI*2);g.fillStyle='#e7bf6f';g.fill();}}g.lineCap='butt';for(const a of urbanPlan.alleys){g.strokeStyle='#c3c1ac';g.lineWidth=a.width*sx;g.beginPath();g.moveTo(a.x*sx,a.z1*sz);g.lineTo(a.x*sx,a.z2*sz);g.stroke();}for(const a of urbanPlan.organicAlleys){g.strokeStyle='#c3c1ac';g.lineWidth=a.width*sx;g.lineCap='square';g.beginPath();g.moveTo(a.a.x*sx,a.a.z*sz);g.lineTo(a.b.x*sx,a.b.z*sz);g.stroke();}g.lineCap='butt';for(const p of urbanPlan.yards){g.fillStyle='#789b6f';g.fillRect((p.x-p.w/2)*sx,(p.z-p.d/2)*sz,p.w*sx,p.d*sz);}for(const r of urbanPlan.roundabouts){for(const [rad,col] of [[r.outer,'#535d67'],[r.island,'#75966b']]){g.fillStyle=col;g.beginPath();g.ellipse(r.x*sx,r.z*sz,rad*sx,rad*sz,0,0,Math.PI*2);g.fill();}}for(const b of sites){g.fillStyle=b.h>0?b.color:b.style==='parking'?'#879398':'#79a474';g.fillRect((b.x-b.w/2)*sx,(b.z-b.d/2)*sz,b.w*sx,b.d*sz);if(w>=300){g.strokeStyle='#34433c40';g.lineWidth=.65;g.strokeRect((b.x-b.w/2)*sx,(b.z-b.d/2)*sz,b.w*sx,b.d*sz)}}if(w>=300){g.textAlign='center';for(const d of districts){const x=(d.minX+d.maxX)/2*sx,z=d.minZ*sz,available=(d.maxX-d.minX)*sx-6;g.save();g.beginPath();g.rect(d.minX*sx+2,z+1,(d.maxX-d.minX)*sx-4,(d.maxZ-d.minZ)*sz-2);g.clip();let font=11;g.font=`bold ${font}px system-ui`;while(font>8&&g.measureText(d.name).width>available){font--;g.font=`bold ${font}px system-ui`;}let lines=[d.name];if(g.measureText(d.name).width>available){const words=d.name.split(' ');lines=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>available){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);}if(lines.length>2)lines=[lines[0],lines.slice(1).join(' ')];for(const [i,raw] of lines.entries()){let label=raw;while(label.length>1&&g.measureText(label).width>available)label=label.endsWith('…')?label.slice(0,-2)+'…':label.slice(0,-1)+'…';g.strokeStyle='#263e39';g.lineWidth=2.5;g.strokeText(label,x,z+font+2+i*(font+2));g.fillStyle='#f4f5e9';g.fillText(label,x,z+font+2+i*(font+2));}g.restore();}}backgrounds.set(key,c);if(backgrounds.size>4)backgrounds.delete(backgrounds.keys().next().value);return c}

const worldBackgrounds=new Map();
function worldBackground(w,h){
 const key=w+':'+h;
 if(worldBackgrounds.has(key))return worldBackgrounds.get(key);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d'),sx=w/WORLD.span,sz=h/WORLD.span;
 const x=v=>(v-WORLD.min)*sx,z=v=>(v-WORLD.min)*sz;
 const colors={water:'#427e9c',sand:'#d0c099',rock:'#8d877e',forest:'#557f62',field:'#a6a878',earth:'#9c9685',grass:'#90a679'};
 for(let a=WORLD.min;a<WORLD.max;a+=8)for(let b=WORLD.min;b<WORLD.max;b+=8){
  g.fillStyle=colors[terrainMaterial(a+4,b+4)];g.fillRect(x(a),z(b),8*sx+.7,8*sz+.7);
 }
 g.drawImage(background(w,h),x(0),z(0),SIZE*sx,SIZE*sz);
 g.lineCap='round';
 for(const r of regionalRoads){
  g.strokeStyle=r.kind==='highway'?'#384e65':r.bridge?'#d0c9b4':'#5e6568';
  g.lineWidth=Math.max(.8,r.width*sx);g.beginPath();g.moveTo(x(r.a.x),z(r.a.z));g.lineTo(x(r.b.x),z(r.b.z));g.stroke();
 }
 g.setLineDash([4,4]);
 for(const route of worldPlan.metro){
  g.strokeStyle=route.level>0?'#e6b324':'#754a91';g.lineWidth=1.2;g.beginPath();
  for(const [i,p] of route.stations.entries())i?g.lineTo(x(p.x),z(p.z)):g.moveTo(x(p.x),z(p.z));g.stroke();
 }
 g.setLineDash([]);
 if(w>=400){
  g.font='bold 8px system-ui';g.fillStyle='#f6f5e7';g.strokeStyle='#263d3b';g.lineWidth=2;
  for(const d of regionalDistricts){const a=x(d.minX)+4,b=z(d.minZ)+12;g.strokeText(d.name,a,b,(d.maxX-d.minX)*sx-7);g.fillText(d.name,a,b,(d.maxX-d.minX)*sx-7);}
 }
 worldBackgrounds.set(key,canvas);
 if(worldBackgrounds.size>3)worldBackgrounds.delete(worldBackgrounds.keys().next().value);
 return canvas;
}

export function drawCityMap(c,state,path,renderer,selected='',busLayer='',view=null){const g=c.getContext('2d'),w=c.width,h=c.height,expanded=!!view?.regional||!inCore(state.pos.x,state.pos.z),span=expanded?WORLD.span:SIZE,origin=expanded?WORLD.min:0,sx=w/span,sz=h/span;g.clearRect(0,0,w,h);g.save();if(view){g.translate(w/2,h/2);g.scale(view.zoom,view.zoom);g.translate(-view.x*sx,-view.z*sz);}g.translate(-origin*sx,-origin*sz);g.drawImage(expanded?worldBackground(w,h):background(w,h),origin*sx,origin*sz);if(selected){const d=[...districts,...regionalDistricts].find(d=>d.id===selected);if(d){g.strokeStyle='#fff5bc';g.lineWidth=2;g.strokeRect(d.minX*sx+1,d.minZ*sz+1,(d.maxX-d.minX)*sx-2,(d.maxZ-d.minZ)*sz-2)}}
 if(expanded){
  const risk=flag(renderer.weather||{});
  g.strokeStyle={red:'#df5656',yellow:'#e5b649',green:'#5be8a9'}[risk];
  g.lineWidth=1.7;
  for(const b of BEACHES){
   g.beginPath();
   for(let z=b.z-b.band;z<=b.z+b.band;z+=4){const x=coastline(z)+3;z===b.z-b.band?g.moveTo(x*sx,z*sz):g.lineTo(x*sx,z*sz);}
   g.stroke();
  }
 }
 if(view?.freight&&state.realEconomy){
  g.fillStyle='#f0bf59';for(const l of Object.values(state.realEconomy.locations)){if(l.id==='GATEWAY')continue;g.fillRect(l.point.x*sx-2,l.point.z*sz-2,4,4);}
  for(const t of freightMapActors(state)){const j=t;g.fillStyle='#ff6f42';g.beginPath();g.arc(t.pos.x*sx,t.pos.z*sz,3,0,Math.PI*2);g.fill();
   if(view.zoom>=4&&j.path?.length){g.strokeStyle='#ffbf5a';g.lineWidth=1;g.setLineDash([2,2]);g.beginPath();j.path.forEach((p,i)=>i?g.lineTo(p.x*sx,p.z*sz):g.moveTo(p.x*sx,p.z*sz));g.stroke();g.setLineDash([]);}
  }
 }
 if(expanded&&view?.metro){
  g.strokeStyle='#218bd6';g.lineWidth=2.4;g.beginPath();
  RAIL.points.forEach((p,i)=>i?g.lineTo(p.x*sx,p.z*sz):g.moveTo(p.x*sx,p.z*sz));g.stroke();
  for(const s of STATIONS){g.fillStyle='#ffffff';g.beginPath();g.arc(s.x*sx,s.z*sz,2.6,0,Math.PI*2);g.fill();}
  for(const t of state.metro?.fleet||[]){if(['depot','maintenance'].includes(t.phase))continue;
   const p=trainPose(t,state.metro);g.fillStyle='#f5cc72';g.fillRect(p.x*sx-2,p.z*sz-2,4,4);
  }
 }
 if(expanded&&view?.aviation){
  const r=AIRFIELD.runway;
  g.strokeStyle='#acc8e5';g.lineWidth=2.1;g.beginPath();g.moveTo(r.x1*sx,r.z*sz);g.lineTo(r.x2*sx,r.z*sz);g.stroke();
  for(const plane of state.aviation?.planes||[]){
   if(['offworld','hold','parked'].includes(plane.phase))continue;
   const p=aircraftPose(plane,state.aviation);
   g.fillStyle='#f7dc85';g.fillRect(p.x*sx-2,p.z*sz-2,4,4);
  }
 }
 if(expanded&&view?.maritime){
  g.save();g.lineWidth=1.25;g.setLineDash([3,3]);
  for(const key of ['island','mainland','inbound','outbound','fishOut','fishIn']){
   g.strokeStyle=key==='island'||key==='mainland'?'#fff8c8':key.endsWith('bound')?'#f0af94':'#a1ebd8';
   g.beginPath();
   shipRoute(key).rows.forEach(({p},i)=>i?g.lineTo(p.x*sx,p.z*sz):g.moveTo(p.x*sx,p.z*sz));
   g.stroke();
  }
  g.setLineDash([]);
  for(const ship of Object.values(state.maritime?.ships||{})){
   if(ship.phase==='offmap')continue;
   g.fillStyle=ship.kind==='cargo'?'#ef835f':'#e7fbf7';
   g.fillRect(ship.pos.x*sx-1.5,ship.pos.z*sz-1.5,3,3);
  }
  g.restore();
 }
 if(busLayer){const lines=BUS_LINES.filter(l=>busLayer==='all'||l.id===busLayer);g.save();g.lineJoin='round';g.lineCap='round';for(const line of lines){for(const service of busServices().filter(s=>s.id===line.id)){g.strokeStyle=line.color;g.lineWidth=service.dir===1?2.8:1.5;g.setLineDash(service.dir===1?[]:[4,3]);for(const leg of service.legs){g.beginPath();g.moveTo(leg.a.x*sx,leg.a.z*sz);for(const p of leg.path)g.lineTo(p.x*sx,p.z*sz);g.stroke();}}}g.setLineDash([]);for(const s of busStations().filter(s=>s.lines.some(id=>lines.some(l=>l.id===id)))){g.fillStyle='#fff';g.strokeStyle='#173d45';g.lineWidth=1.5;g.beginPath();g.arc(s.center.x*sx,s.center.z*sz,4,0,Math.PI*2);g.fill();g.stroke();}for(const v of scheduledBuses(state.minutes).filter(v=>lines.some(l=>l.id===v.line))){g.fillStyle=v.color;g.strokeStyle='#fff';g.lineWidth=1;g.fillRect(v.pos.x*sx-3,v.pos.z*sz-3,6,6);g.strokeRect(v.pos.x*sx-3,v.pos.z*sz-3,6,6);}g.restore();}
 if(renderer.unit>0){const corners=[[0,0],[renderer.width,0],[renderer.width,renderer.height],[0,renderer.height]].map(([x,y])=>renderer.unproject(x,y));g.strokeStyle='#ffffffbb';g.lineWidth=1;g.beginPath();corners.forEach((p,i)=>i?g.lineTo(p.x*sx,p.z*sz):g.moveTo(p.x*sx,p.z*sz));g.closePath();g.stroke()}
 for(const p of expanded?[...places,...regionalPlaces.map(p=>{const beach=BEACHES.find(b=>b.id===p.id);return beach?{...p,name:beach.name}:p;}),...portPlaces,ALX,...metroPlaces]:places){if(view?.type&&mapCategory(p)!==view.type||view?.district&&p.district!==view.district||view?.query&&!p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').includes(view.query))continue;g.fillStyle='#f8d884';g.strokeStyle='#3e5149';g.lineWidth=.75;g.beginPath();g.arc(p.x*sx,p.z*sz,w>=300?3:1.8,0,Math.PI*2);g.fill();g.stroke();if(view&&(view.zoom>=1.8||view.type||view.query)){g.save();g.translate(p.x*sx,p.z*sz);g.scale(1/view.zoom,1/view.zoom);g.font='bold 11px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#fffdf5';g.strokeText(p.name,0,-7);g.fillStyle='#173b32';g.fillText(p.name,0,-7);g.restore();}}
 const incident=state.cityServices?.fire?.active,fire=incident&&places.find(p=>p.id===incident.site);if(fire){g.beginPath();g.arc(fire.x*sx,fire.z*sz,w>=300?7:4,0,Math.PI*2);g.fillStyle='#c63e36';g.fill();g.strokeStyle='#fff0c7';g.lineWidth=2;g.stroke();}
 const home=places.find(p=>p.id===currentHomePlace(state));if(home&&!view?.type){g.beginPath();g.arc(home.x*sx,home.z*sz,w>=300?7:4,0,Math.PI*2);g.fillStyle='#137d53';g.fill();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();if(w>=300){g.fillStyle='#fff';g.font='bold 10px system-ui';g.textAlign='center';g.fillText('⌂',home.x*sx,home.z*sz+3);}}
 const biz=state.business?.active,venue=biz&&places.find(p=>p.id===businessPlace(biz.type));if(venue&&!view?.type){const size=w>=300?12:7,x=venue.x*sx-size/2,z=venue.z*sz-size/2;g.fillStyle='#9d5d1d';g.strokeStyle='#fff';g.lineWidth=1.5;g.fillRect(x,z,size,size);g.strokeRect(x,z,size,size);}
 for(const v of view?.type?[]:parkedVehicles(state)){g.fillStyle='#45c7f4';g.strokeStyle='#173f58';g.lineWidth=1;g.fillRect(v.pos.x*sx-2,v.pos.z*sz-2,5,5);g.strokeRect(v.pos.x*sx-2,v.pos.z*sz-2,5,5);}
 for(const n of view?.type?[]:npcWorld(state.minutes,state)){g.beginPath();g.arc(n.pos.x*sx,n.pos.z*sz,w>=300?3:1.8,0,Math.PI*2);g.fillStyle=state.social?.contacts[n.id]?'#d9a4ff':'#a58bd2';g.fill();g.strokeStyle='#514164';g.lineWidth=.7;g.stroke();}
 if(path.length){g.strokeStyle='#fff0a5';g.lineWidth=w>=300?2.6:2;g.beginPath();g.moveTo(state.pos.x*sx,state.pos.z*sz);for(const p of path)g.lineTo(p.x*sx,p.z*sz);g.stroke();const p=path.at(-1);g.fillStyle='#ffdc86';g.beginPath();g.arc(p.x*sx,p.z*sz,3,0,Math.PI*2);g.fill()}
 g.beginPath();g.arc(state.pos.x*sx,state.pos.z*sz,w>=300?5:3.5,0,Math.PI*2);g.fillStyle='#f7fff6';g.fill();g.strokeStyle='#147650';g.lineWidth=2;g.stroke();g.fillStyle='#167d56';g.beginPath();g.arc(state.pos.x*sx,state.pos.z*sz,w>=300?2.5:1.5,0,Math.PI*2);g.fill();
 if(view?.pin){g.save();g.translate(view.pin.x*sx,view.pin.z*sz);g.scale(1/view.zoom,1/view.zoom);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-22,-23,-9,-32,0,-32);g.bezierCurveTo(9,-32,22,-23,0,0);g.fillStyle='#b94c36';g.fill();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();g.beginPath();g.arc(0,-21,4,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.restore();} g.restore();g.fillStyle='#fff';g.strokeStyle='#36473d';g.lineWidth=2;g.font='bold 11px system-ui';g.textAlign='left';g.strokeText('N ↑',6,13);g.fillText('N ↑',6,13);if(w<300){g.fillStyle='#102722dd';g.fillRect(w-43,3,40,15);g.fillStyle='#fff';g.textAlign='right';g.font='bold 10px system-ui';g.fillText(span+' m',w-6,14)}}
export function mapPoint(c,e,view=null){
 const r=c.getBoundingClientRect(),span=view?.regional?WORLD.span:SIZE;
 const x=(e.clientX-r.left)/r.width*span,z=(e.clientY-r.top)/r.height*span;
 return view?{x:view.x+(x-span/2)/view.zoom,z:view.z+(z-span/2)/view.zoom}:{x,z};
}
export function mapCategory(p){if(p.type==='BTY_SHOP'&&/siêu thị|chợ/i.test(p.name))return 'BTY_MARKET';if(p.id==='mini_mart'||p.type==='BTY_SHOP'||/cửa hàng tiện lợi|mini mart/i.test(p.name))return 'BTY_SHOP';return p.type||sites.find(s=>s.masterId===p.masterId)?.type||'other';}
export function pickMapPlace(point,rows,zoom=1){return rows.map(p=>({p,d:Math.hypot(p.x-point.x,p.z-point.z),inside:Math.abs(p.x-point.x)<=p.w/2&&Math.abs(p.z-point.z)<=p.d/2})).filter(x=>x.inside||x.d<Math.max(2,10/zoom)).sort((a,b)=>Number(b.inside)-Number(a.inside)||a.d-b.d)[0]?.p||null;}

