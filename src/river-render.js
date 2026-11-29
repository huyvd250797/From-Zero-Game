import {markingClear} from './junction-layout.js';
import {roadSpec,RING_ACCESS,RING_MIN,RING_MAX} from './road-standards.js';
import {river,bridges,urbanPlan,SIZE,CHUNK} from './world.js';
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=s=>{const n=parseInt(s.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const bridgeAt=z=>bridges.some(b=>Math.abs(z-b.z)<b.width/2+.2);
export function riverSurfacePoint(z,u,y=.012){const b=river.banks(z);return [mix(b.left,b.right,u),y,z];}
// Static depth-gradient surface and shore promenade, one owner chunk per river strip.
export function drawRiverGround(m,c,low){const start=c.z,end=c.z+c.d;for(let z=start;z<end;z+=1){const q=Math.min(end,z+1),mid=river.banks((z+q)/2).center;if(mid<c.x||mid>=c.x+c.w)continue;for(const [u,v,col] of [[0,.15,'#519e9d'],[.15,.35,'#347c89'],[.35,.65,'#286878'],[.65,.85,'#347c89'],[.85,1,'#519e9d']])m.quad(riverSurfacePoint(z,u,.007),riverSurfacePoint(z,v,.007),riverSurfacePoint(q,v,.007),riverSurfacePoint(q,u,.007),rgb(col));if(!bridgeAt((z+q)/2)){for(const side of [0,1]){const a=riverSurfacePoint(z,side,.045),b=riverSurfacePoint(q,side,.045),d=side?1:-1;const p=[a[0]+d*.65,.045,a[2]],r=[b[0]+d*.65,.045,b[2]];m.quad(a,p,r,b,rgb('#b4b6a1'));m.quad([a[0],.009,a[2]],a,b,[b[0],.009,b[2]],rgb('#8c9e95'));const u=[a[0]+d*2.6,.038,a[2]],v=[b[0]+d*2.6,.038,b[2]];m.quad(p,u,v,r,rgb('#799a71'));if(z%4===0&&!low){const x=a[0]+d*1.5;m.box(x,.045,z,.14,.45,.14,'#899b87');}}}}
 for(const bridge of bridges){if(bridge.z<start||bridge.z>=end)continue;const b=river.banks(bridge.z),w=b.right-b.left,cx=(b.left+b.right)/2;if(cx<c.x||cx>=c.x+c.w)continue;m.box(cx,.018,bridge.z,w,.022,bridge.width,'#a8aaa5');for(const side of [-1,1]){const z=bridge.z+side*(bridge.width/2-.12),bank=river.banks(z);m.box((bank.left+bank.right)/2,.095,z,bank.right-bank.left,.28,.18,'#a8b5b8');if(!low)for(let px=bank.left+1;px<bank.right;px+=2.8)m.box(px,.375,z,.12,.42,.15,'#607c89');}}
}
// Finite, world-space downstream wave ribbons for Canvas and native WebGL.
// Moving vertices (not changing opacity of a still image), independent of simulation speed.
export function riverZAtFlow(flow){const rows=river.samples;let lo=0,hi=rows.length-1;while(hi-lo>1){const i=(lo+hi)>>1;if(rows[i].flow<=flow)lo=i;else hi=i;}return lo+Math.max(0,Math.min(1,(flow-rows[lo].flow)/(rows[hi].flow-rows[lo].flow||1)));}
export function riverWaves(t,{quality=1,eco=false,night=0,wind=.3,visible=()=>true}={}){const out=[],rows=eco||quality===0?3:quality===1?5:7;const spacing=eco||quality===0?9:6;const length=river.samples.at(-1).flow;for(let i=0;i<Math.ceil(length/spacing);i++){const flow=((i*spacing+t*(.95+wind*.65))%length+length)%length,z=riverZAtFlow(flow);if(z<1||z>SIZE-2||bridgeAt(z))continue;const b=river.banks(z);if(!visible((b.left+b.right)/2,z))continue;for(let j=0;j<rows;j++){const u=(j+.5)/rows+.035*Math.sin(i*2.39+j*1.1+t*.7),span=.23/rows+(.09/rows)*Math.sin(i*1.5+j),l=Math.max(.04,u-span),r=Math.min(.96,u+span),dz=.22*Math.sin(i*.9+j*1.7+t*1.1),p=riverSurfacePoint(z,l,.021),q=riverSurfacePoint(z+dz,r,.022),h=.07+.09*(.5+.5*Math.sin(i*3.1+j+t*1.3));const brightness=(1-night*.72)*(.63+.25*Math.sin(i*2.2+j*1.4+t*.85)**2);out.push({p,q,h,color:[.48*brightness,.76*brightness,.77*brightness]});}}return out;}
export function drawRiverWaves(m,renderer,t){const waves=riverWaves(t,{quality:renderer.quality,eco:renderer.eco||renderer.prefs?.eco,night:renderer.weather?.night||0,wind:renderer.weather?.wind||.3,visible:(x,z)=>{const p=renderer.project(x,0,z),pad=30+renderer.unit*10;return p.x>=-pad&&p.x<=renderer.width+pad&&p.y>=-pad&&p.y<=renderer.height+pad;}});for(const {p,q,h,color} of waves)m.quad(p,q,[q[0],q[1],q[2]+h],[p[0],p[1],p[2]+h],color);return waves.length;}
// Closed strips share the same miter at both copies of the ring seam.
export function roadStripJoins(points) {
 const same=(a,b)=>a.x===b.x&&a.z===b.z;
 const closed=same(points[0],points.at(-1)),last=points.length-1;
 const tangent=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return {x:-dz/l,z:dx/l};};
 return points.map((p,i)=>{
  const prev=i>0?points[i-1]:closed?points[last-1]:null;
  const next=i<last?points[i+1]:closed?points[1]:null;
  const incoming=prev?tangent(prev,p):tangent(p,next);
  const outgoing=next?tangent(p,next):incoming;
  const scale=Math.max(.5,1+incoming.x*outgoing.x+incoming.z*outgoing.z);
  return {x:(incoming.x+outgoing.x)/scale,z:(incoming.z+outgoing.z)/scale};
 });
}
const corridorCache=new Map();
let corridorIndex;
function corridorSpans(c) {
 if(!corridorIndex){
  const byChunk=new Map(),all=[];
  for(const road of urbanPlan.diagonals){
   const motorway=road.kind==='highway',ramp=road.kind==='ramp',spec=roadSpec(road);
   // A miter needs a straight run longer than its lateral reach.
   const fromCorner=v=>Math.min(Math.abs(v-RING_MIN),Math.abs(v-RING_MAX));
   const points=motorway?road.points.filter(p=>{
    const x=fromCorner(p.x),z=fromCorner(p.z);
    return x===0&&z===0||Math.max(x,z)>=6;
   }):road.points;
   const joins=roadStripJoins(points);
   let distance=0;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],na=joins[i-1],nb=joins[i],start=distance;
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    distance+=length;
    const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
    const key=`${Math.floor(mid.x/CHUNK)*CHUNK}:${Math.floor(mid.z/CHUNK)*CHUNK}`;
    const span={road,spec,motorway,ramp,a,b,na,nb,start,end:distance,length,mid};
    if(!byChunk.has(key))byChunk.set(key,[]);
    byChunk.get(key).push(span);all.push(span);
   }
  }
  corridorIndex={byChunk,all};
 }
 return c.id===`${c.x}:${c.z}`&&c.x%CHUNK===0&&c.z%CHUNK===0&&c.w===CHUNK&&c.d===CHUNK
  ?corridorIndex.byChunk.get(c.id)||[]
  :corridorIndex.all.filter(({mid})=>mid.x>=c.x&&mid.x<c.x+c.w&&mid.z>=c.z&&mid.z<c.z+c.d);
}
export function drawDiagonalRoads(m,c) {
 let cached=corridorCache.get(c.id);
 if(cached){for(const triangle of cached)m.tri(...triangle);return;}
 cached=[];
 const paint=(a,b,e,f,color)=>{
  cached.push([a,b,e,color],[a,e,f,color]);
  m.quad(a,b,e,f,color);
 };
 for(const {road:d,spec,motorway,ramp,a,b,na,nb,start,end,length,mid} of corridorSpans(c)){
   const surface=motorway?.086:ramp?.083:.081,half=d.width/2;
   const at=(t,s,y)=>[mix(a.x+na.x*s,b.x+nb.x*s,t),y,mix(a.z+na.z*s,b.z+nb.z*s,t)];
   const strip=(l,r,y,col,u=0,v=1)=>paint(at(u,l,y),at(u,r,y),at(v,r,y),at(v,l,y),rgb(col));
   strip(-half-.8,half+.8,motorway?.048:ramp?.047:.046,motorway?'#7c8881':'#c8c8ba');
   strip(-half,half,surface,motorway?'#404e58':'#525d62');
   for(let dash=Math.floor(start/6)*6;dash<end;dash+=6){
    const lo=Math.max(start,dash),hi=Math.min(end,dash+3.5);
    if(hi-lo<.01)continue;
    const u=(lo-start)/length,v=(hi-start)/length;
    if(![u,(u+v)/2,v].every(t=>markingClear({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)},d.id,.25)))continue;
    for(let lane=1;lane<spec.lanes;lane++){
     if(motorway&&lane===spec.lanes/2)continue;
     const l=-half+d.width*lane/spec.lanes;
     strip(l-.059,l+.059,surface+.012,lane===spec.lanes/2?'#e6d7a3':'#e9e9db',u,v);
    }
   }
   if(motorway&&!RING_ACCESS.some(r=>Math.hypot(mid.x-r.ring.x,mid.z-r.ring.z)<5)){
    strip(-.11,.11,.102,'#b4b8ae');
    for(const side of [-1,1]){
     const l=side*(half+.22);
     strip(l-.10,l+.10,.17,'#bbc5c5');
     const edge=side*(half-.15);
     strip(edge-.05,edge+.05,.102,'#e9e9db');
    }
   }
 }
 if(c.id)corridorCache.set(c.id,cached);
}
