import {RAIL,STATIONS} from './metro-layout.js';
import {trainPose} from './metro.js';
import {WORLD,regionalDistricts,regionalRoads,terrainHeight,terrainMaterial} from './regional-world.js';
import {SIZE,river,roadNetwork,roadPoint,sites,urbanPlan} from './world.js';
import {ALX,AIRFIELD} from './airport-layout.js';
import {aircraftPose} from './aviation.js';
import {portPlaces} from './maritime-chart.js';
import {shipRoute} from './maritime-route.js';

const SIZE_PX=768, SCALE=SIZE_PX/WORLD.span, STEP=12;
const pixel=v=>(v-WORLD.min)*SCALE;
const palette={water:[37,85,110],sand:[195,178,131],rock:[118,119,112],forest:[54,98,74],field:[143,151,89],earth:[140,126,98],grass:[112,142,95]};
const maritimeRoutes=['island','mainland','inbound','outbound'];

function terrainRow(ctx,z,step) {
 for(let x=WORLD.min;x<WORLD.max;x+=step){
  const a=x+step/2,b=z+step/2,h=terrainHeight(a,b), type=terrainMaterial(a,b,h);
  const relief=type==='water'?Math.max(.65,1+h*.028):
   1+Math.max(-.22,Math.min(.24,(h-terrainHeight(a-6,b-6))*.037));
  ctx.fillStyle='rgb('+palette[type].map(channel=>Math.round(channel*relief)).join(',')+')';
  ctx.fillRect(pixel(x),pixel(z),step*SCALE+.5,step*SCALE+.5);
 }
}

function stroke(ctx,points,color,width) {
 if(points.length<2)return;
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
 points.forEach((p,i)=>i?ctx.lineTo(pixel(p.x),pixel(p.z)):ctx.moveTo(pixel(p.x),pixel(p.z)));
 ctx.stroke();
}

function infrastructure(ctx) {
 ctx.clearRect(0,0,SIZE_PX,SIZE_PX);
 ctx.lineCap='round';
 for(const p of sites){
  if(!p.w||!p.d)continue;
  const x=p.x-p.w/2,z=p.z-p.d/2;
  ctx.fillStyle='#263934';ctx.fillRect(pixel(x)+1,pixel(z)+2,p.w*SCALE,p.d*SCALE);
  ctx.fillStyle='#c7b9a2';ctx.fillRect(pixel(x),pixel(z),p.w*SCALE,p.d*SCALE);
 }
 const banks=river.samples;
 ctx.fillStyle='#346879';ctx.beginPath();
 banks.forEach((p,i)=>i?ctx.lineTo(pixel(p.left),pixel(p.z)):ctx.moveTo(pixel(p.left),pixel(p.z)));
 for(let i=banks.length-1;i>=0;i--)ctx.lineTo(pixel(banks[i].right),pixel(banks[i].z));
 ctx.closePath();ctx.fill();
 for(const road of roadNetwork){
  for(const [a,b] of urbanPlan.ranges(road,0,SIZE)){
   const points=[];
   for(let p=a;p<b;p+=8)points.push(roadPoint(road,p));
   points.push(roadPoint(road,b));
   stroke(ctx,points,'#435053',Math.max(1,road.width*SCALE));
  }
 }
 for(const r of regionalRoads)stroke(ctx,[r.a,r.b],r.kind==='highway'?'#c2a875':r.bridge?'#c3c4b7':'#4e5857',Math.max(.9,r.width*SCALE*.66));
 stroke(ctx,RAIL.points,'#53b8f0',2.4);
 const r=AIRFIELD.runway;
 stroke(ctx,[{x:r.x1,z:r.z},{x:r.x2,z:r.z}],'#dce0dc',r.width*SCALE);
 stroke(ctx,[{x:r.x1,z:AIRFIELD.taxiZ},{x:r.x2,z:AIRFIELD.taxiZ}],'#4f635d',2.6);
 ctx.setLineDash([4,4]);
 for(const key of maritimeRoutes)stroke(ctx,shipRoute(key).rows.map(row=>row.p),key==='island'||key==='mainland'?'#9fe6e0':'#d4be8e',1.2);
 ctx.setLineDash([]);
}

export class WorldOverview {
 constructor(canvas){
  this.canvas=canvas;
  this.ctx=canvas.getContext('2d',{alpha:false});
  this.layers=null;
  this.nextRow=WORLD.min;
 }
 prepare(){
  if(!this.ctx||this.nextRow>=WORLD.max)return;
  if(!this.layers){
   this.layers=Array.from({length:2},()=>{
    const layer=this.canvas.ownerDocument.createElement('canvas');
    layer.width=layer.height=SIZE_PX;
    return layer.getContext('2d');
   });
   for(let z=WORLD.min;z<WORLD.max;z+=64)terrainRow(this.layers[0],z,64);
   infrastructure(this.layers[1]);
   return;
  }
  // A complete coarse map is available during refinement.
  const until=performance.now()+1.5;
  for(let i=0;i<4&&this.nextRow<WORLD.max;i++){
   terrainRow(this.layers[0],this.nextRow,STEP);
   this.nextRow+=STEP;
   if(performance.now()>=until)break;
  }
 }
 setVisible(visible){
  if(this.canvas.hidden===!visible)return;
  this.canvas.hidden=!visible;
  this.canvas.ownerDocument.body.classList.toggle('overview-active',visible);
 }
 draw(renderer,state,loading=false,route=[]){
  if(!this.ctx)return;
  this.prepare();
  const {width,height}=renderer,dpr=Math.min(1.5,globalThis.devicePixelRatio||1),w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  const g=this.ctx;
  const a=renderer.project(WORLD.min,0,WORLD.min),b=renderer.project(WORLD.max,0,WORLD.min),c=renderer.project(WORLD.min,0,WORLD.max);
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#152a35';g.fillRect(0,0,width,height);
  g.transform((b.x-a.x)/SIZE_PX,(b.y-a.y)/SIZE_PX,(c.x-a.x)/SIZE_PX,(c.y-a.y)/SIZE_PX,a.x,a.y);
  for(const layer of this.layers)g.drawImage(layer.canvas,0,0);
  if(route.length)stroke(g,[state.pos,...route],'#f7d788',2.8);
  g.setTransform(dpr,0,0,dpr,0,0);
  const labels=[];
  g.font='600 11px system-ui';g.textAlign='center';g.strokeStyle='#132832';g.lineWidth=3;g.lineJoin='round';
  const mark=(pos,name,color,radius=3)=>{

   const p=renderer.project(pos.x,0,pos.z);
   if(p.x<-70||p.x>width+70||p.y<-15||p.y>height+15)return;
   g.fillStyle=color;
   if(radius){
    g.beginPath();g.arc(p.x,p.y,radius,0,Math.PI*2);g.fill();
   }
   if(!name)return;
   const half=g.measureText(name).width/2+4;
   const y=p.y-8,left=p.x-half,right=p.x+half;
   if(left<3||right>width-3||labels.some(b=>Math.abs(b.y-y)<16&&left<b.right&&right>b.left))return;
   labels.push({left,right,y});
   g.strokeText(name,p.x,y);g.fillText(name,p.x,y);
  };
  for(const ship of Object.values(state.maritime?.ships||{}))if(ship.phase!=='offmap')mark(ship.pos,null,'#d2f6f2',2.5);
  for(const plane of state.aviation?.planes||[])if(!['offworld','hold','parked'].includes(plane.phase))mark(aircraftPose(plane,state.aviation),null,'#ffd58a',2.5);
  for(const t of state.metro?.fleet||[]){if(['depot','maintenance'].includes(t.phase))continue;mark(trainPose(t,state.metro),null,'#ffda7e',3);}
  for(const s of STATIONS)mark(s,null,'#79ceff',2);
  mark(state.pos,'Bạn','#ffffff',5.5);
  mark(ALX,'ALX','#f8d88a',4.5);
  mark({x:SIZE/2,z:SIZE/2},'An Lạc','#fcf0cf',0);
  for(const p of portPlaces)mark(p,width>630?p.name:null,'#8be0d3',3.5);
  for(const d of regionalDistricts)mark({x:(d.minX+d.maxX)/2,z:(d.minZ+d.maxZ)/2},d.name,'#eef5dc',0);
  g.font='600 12px system-ui';g.textAlign='center';
  const text=loading?'Đang chuẩn bị cảnh 3D…':'Toàn cảnh vùng An Lạc',wLabel=g.measureText(text).width+24;
  const labelY=height-Math.min(165,height*.26);
  g.fillStyle='#142e2be8';g.beginPath();g.roundRect((width-wLabel)/2,labelY-15,wLabel,25,8);g.fill();
  g.fillStyle='#fff0cb';g.fillText(text,width/2,labelY+1);
 }
}
