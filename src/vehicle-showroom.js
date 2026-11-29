import {studioShade} from './automotive-rendering.js';
import {vehicleAssetURL} from './vehicle-asset-mesh.js';
import {drawCabin,cabinPose} from './automotive-interior.js';
import {professionalAssetURL,inspectProfessionalGLB} from './professional-vehicle-assets.js';
import {rgb,withSurface} from './vehicle-design.js';
import {Mesh} from './renderer.js';
import {drawVehicle} from './vehicle-visual.js';
import {createVehicleBatch,VEHICLE_SURFACES,PAINT_FINISHES} from './vehicle-design.js';
export function previewTriangles(id,yaw=0,color,finish,professional=null,cabin=null,mode='studio',variant={}){const m=createVehicleBatch(Mesh);if(cabin){m.beginVehicle(color||'#ffffff',finish||'gloss');drawCabin(m,id,cabinPose(cabin),{cutaway:true,color:color||'#ffffff',yaw});}else drawVehicle(m,{id,pos:{x:0,z:0},color,finish,service:variant.service,line:variant.line,priority:variant.priority},
 yaw,{lod:0,realistic:true,studio:true,skipCoachwork:!!professional,braking:variant.braking,doorsOpen:variant.doorsOpen},
 false,mode==='night',variant.time||0);const smooth=new Map(),roles=new Map();if(professional&&!cabin){m.beginVehicle(color||'#ffffff',finish||'gloss');const c=Math.cos(yaw),s=Math.sin(yaw);for(const g of professional.groups){const brake=g.role==='tail'&&variant.braking;const col=brake?[1,.27,.21]:g.role==='paint'?rgb(color||'#ffffff'):g.color.map(v=>Math.max(0,Math.min(1,v))**(1/2.2));const role=g.role==='head'||g.role==='tail'?'lamp':g.role==='plate'?'trim':g.role;const pt=i=>{const [x,y,z]=g.vertices.slice(i,i+3);return [x*c+z*s,y,-x*s+z*c];};withSurface(m,role,()=>{for(let i=0;i<g.vertices.length;i+=9){roles.set(m.v.length/18,brake?'emissive':g.role);if(g.normals?.length===g.vertices.length){const normals=[i,i+3,i+6].map(k=>{const [x,y,z]=g.normals.slice(k,k+3);return [x*c+z*s,y,-x*s+z*c];});smooth.set(m.v.length/18,normals);}m.tri(pt(i),pt(i+3),pt(i+6),col);}});}}return shadeMesh(m,smooth,roles,finish,mode);}

function shadeMesh(mesh,imported,roles,finish,mode) {
 const faces=[],neighbors=new Map(),softRoles=['glass','rubber',...Object.keys(PAINT_FINISHES)];
 for(let i=0;i<mesh.v.length;i+=18){
  const verts=[0,6,12].map(j=>mesh.v.slice(i+j,i+j+3));
  const [a,b,c]=verts,u=b.map((v,j)=>v-a[j]),q=c.map((v,j)=>v-a[j]);
  const normal=[u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];
  const area=Math.hypot(...normal)||1;
  const [x,y,z]=a.map((v,j)=>(v+b[j]+c[j])/3);
  const orient=normal[0]*x+normal[1]*(y-.4)+normal[2]*z<0?-1:1;
  const unit=normal.map(v=>v*orient/area);
  const group=roles.get(i/18),role=['head','tail','emissive'].includes(group)?group:VEHICLE_SURFACES[mesh.tags[i/18]];
  const base=mesh.v.slice(i+3,i+6),smooth=imported.get(i/18);
  const keys=!smooth&&softRoles.includes(role)?verts.map(p=>role+':'+base.join(',')+':'+p.map(v=>Math.round(v*20000)).join(',')):null;
  if(keys)for(const key of keys){
   if(!neighbors.has(key))neighbors.set(key,[]);
   neighbors.get(key).push({unit,weight:Math.sqrt(area)});
  }
  faces.push({verts,unit,keys,smooth,role,base});
 }
 return faces.map(({verts,unit,keys,smooth,role,base})=>{
  const normals=smooth||keys?.map(key=>{
   const sum=[0,0,0];
   for(const entry of neighbors.get(key)){
    if(entry.unit.reduce((dot,v,i)=>dot+v*unit[i],0)<.78)continue;
    for(let i=0;i<3;i++)sum[i]+=entry.unit[i]*entry.weight;
   }
   return sum.some(v=>Math.abs(v)>1e-8)?sum:unit;
  });
  const pts=verts.map(([x,y,z])=>({x,y:y*.91-z*.42,depth:z*.91+y*.42}));
  const colors=(normals||[unit]).map(n=>studioShade(base,n,role,finish,mode));
  return {pts,depth:pts.reduce((sum,p)=>sum+p.depth,0)/3,color:colors[0],colors:normals?colors:null};
 });
}

// Software z-buffer: no second WebGL context; no painter-order holes between the body and lamps.
const showroomBuffers=new WeakMap();
// Coalesce unchanged redraws (e.g. final animation frame and input events).
export function renderShowroom(canvas,id,yaw,color,finish,professional=null,cabin=null,mode='studio',variant={}){const ctx=canvas.getContext('2d');if(!ctx)return;if(canvas.clientWidth>0){
 const ratio=Math.min(2.5,Math.max(1.5,globalThis.devicePixelRatio||1));
 const width=Math.min(1100,Math.round(canvas.clientWidth*ratio));
 const height=Math.round(width*.59);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
}
const {width:w,height:h}=canvas;if(!w||!h)return;let buffer=showroomBuffers.get(canvas);if(!buffer||buffer.w!==w||buffer.h!==h){buffer={w,h,image:ctx.createImageData(w,h),depth:new Float32Array(w*h)};showroomBuffers.set(canvas,buffer);}const key=JSON.stringify([id,yaw,color,finish,cabin,mode,variant]);if(buffer.key===key&&buffer.asset===professional)return;buffer.key=key;buffer.asset=professional;const data=buffer.image.data,depth=buffer.depth;depth.fill(-Infinity);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,shadow=Math.max(0,1-((x-w*.5)/(w*.40))**2-((y-h*.73)/(h*.14))**2);const glow=Math.max(0,1-Math.hypot((x-w*.5)/(w*.85),(y-h*.29)/(h*.85))),level=mode==='night'?7:18;data[i]=Math.round(level+glow*(19-15*shadow));data[i+1]=Math.round(level+glow*(24-18*shadow));data[i+2]=Math.round(level+glow*(28-20*shadow));data[i+3]=255;}const tris=previewTriangles(id,yaw,color,finish,professional,cabin,mode,variant),bounds=tris.reduce((b,t)=>{for(const p of t.pts){b[0]=Math.max(b[0],Math.abs(p.x));b[1]=Math.min(b[1],p.y);b[2]=Math.max(b[2],p.y);}return b;},[0,Infinity,-Infinity]),[maxX,viewMinY,viewMaxY]=bounds,scale=Math.min(w*.40/Math.max(.01,maxX),h*.72/Math.max(.01,viewMaxY-viewMinY));for(const t of tris){const [a,b,c]=t.pts.map(p=>({x:w/2+p.x*scale,y:h*.52-(p.y-(viewMinY+viewMaxY)/2)*scale,z:p.depth}));const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-8)continue;const minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y))),rgb=t.color.map(v=>Math.round(Math.min(1,Math.max(0,v))*255));for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const u=((b.y-c.y)*(x+.5-c.x)+(c.x-b.x)*(y+.5-c.y))/den,v=((c.y-a.y)*(x+.5-c.x)+(a.x-c.x)*(y+.5-c.y))/den,q=1-u-v;if(Math.min(u,v,q)<-1e-6)continue;const z=u*a.z+v*b.z+q*c.z,i=y*w+x;if(z<=depth[i])continue;depth[i]=z;if(t.colors){for(let k=0;k<3;k++)data[i*4+k]=Math.round(255*(u*t.colors[0][k]+v*t.colors[1][k]+q*t.colors[2][k]));}else{data[i*4]=rgb[0];data[i*4+1]=rgb[1];data[i*4+2]=rgb[2];}}}ctx.putImageData(buffer.image,0,0);}

// Fetch only on entering the showroom, not during gameplay frames. CPU preview uses the imported mesh, not its texture maps.
export async function loadProfessionalShowroom(id,fetcher=globalThis.fetch){const url=professionalAssetURL(id,0);if(!url)return null;const response=await fetcher(url);if(!response.ok)throw Error(`Vehicle asset HTTP ${response.status}`);return inspectProfessionalGLB(await response.arrayBuffer(),id,0,{preview:true});}

// Load the bundled GLB too, so showroom uses the actual smooth normals of the road asset.
export async function loadVehicleShowroom(id,fetcher=globalThis.fetch){const local=vehicleAssetURL(id,0);if(!local)return null;const external=professionalAssetURL(id,0);const read=async(url,professional)=>{const response=await fetcher(url);if(!response.ok)throw Error(`Vehicle asset HTTP ${response.status}`);return {...inspectProfessionalGLB(await response.arrayBuffer(),id,0,{preview:true}),professional};};if(external){try{return await read(external,true);}catch{}}return read(local,false);}
