import {paths,distance,bearing,mix,headingMix,vesselSpecs,hullClear} from './maritime-chart.js';

const cache=new Map();
function chart(points,roundness=11){
 const rounded=[points[0]];
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const d=Math.min(roundness,distance(a,b)*.37,distance(b,c)*.37);
  const start=mix(b,a,d/distance(b,a)),end=mix(b,c,d/distance(b,c));
  rounded.push(start);
  for(let j=1;j<=12;j++){const t=j/12;rounded.push(mix(mix(start,b,t),mix(b,end,t),t));}
 }
 rounded.push(points.at(-1));
 let total=0;
 const rows=rounded.map((p,i)=>({p,at:i?(total+=distance(rounded[i-1],p)):0,
  yaw:i===0?bearing(p,rounded[1]):i===rounded.length-1?bearing(rounded[i-1],p):
  headingMix(bearing(rounded[i-1],p),bearing(p,rounded[i+1]),.5)}));
 return {rows,total};
}
export function shipRoute(key){
 if(!cache.has(key)&&Object.hasOwn(paths,key))cache.set(key,chart(paths[key],['inbound','outbound'].includes(key)?19:10));
 return cache.get(key);
}
export function routePoint(route,at){
 const {rows,total}=route;
 const s=Math.max(0,Math.min(total,at));
 let lo=0,hi=rows.length-1;
 while(hi-lo>1){const i=(hi+lo)>>1;if(rows[i].at<=s)lo=i;else hi=i;}
 const a=rows[lo],b=rows[hi],t=(s-a.at)/(b.at-a.at||1);
 return {...mix(a.p,b.p,t),yaw:headingMix(a.yaw,b.yaw,t)};
}
export function routeDepthPasses(key,kind,minute,loaded=false){
 const route=shipRoute(key);
 for(let d=0;d<=route.total;d+=.8){
  const q=routePoint(route,d);
  if(!hullClear(q,q.yaw,minute,vesselSpecs[kind],loaded))return q;
 }
 const q=routePoint(route,route.total);
 return hullClear(q,q.yaw,minute,vesselSpecs[kind],loaded)?null:q;
}
