import {inCore,inWorld,portals,pedestrianPortals,regionalRoads,regionalRoadAt,roadProjection,roadRows} from './regional-world.js';
import {segmentClear,planRoute} from './navigation.js';
import {urbanRoadRoute,entersRoadRestriction} from './urban-routing.js';
import {restrictedActor} from './road-standards.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cache=new Map(), LIMIT=96;
export const regionalRouteCacheSize=()=>cache.size;
const allowed=(edge,id)=>edge.kind!=='highway'||!restrictedActor(id);
function endpoints(point,id,clear){
 const rows=roadRows(point.x,point.z);
 const nearby=(rows.length?rows:regionalRoads).filter(r=>allowed(r,id)).map(edge=>{
  const projected=roadProjection(edge,point.x,point.z);
  return {edge,projected,gap:distance(point,projected)};
 }).sort((a,b)=>a.gap-b.gap).slice(0,10);
 const results=[];
 for(const {edge,projected,gap} of nearby){
  if(!clear(point,projected))continue;
  for(const node of [edge.a,edge.b]){
   if(!clear(projected,node))continue;
   results.push({node,path:[projected,node],cost:gap+distance(projected,node)});
  }
 }
 return results.sort((a,b)=>a.cost-b.cost).slice(0,6);
}
function graphPath(from,to,id,restriction,clear){
 const key=from.id+'>'+to.id+':'+id;
 if(!restriction&&cache.has(key)){
  const result=cache.get(key);cache.delete(key);cache.set(key,result);return result;
 }
 const open=[from],cost=new Map([[from.id,0]]),prev=new Map();
 while(open.length){
  open.sort((a,b)=>(cost.get(b.id)+distance(b,to)/4)-(cost.get(a.id)+distance(a,to)/4));
  const at=open.pop();
  if(at===to){
   const result=[at];
   while(result.at(-1)!==from)result.push(prev.get(result.at(-1).id));
   result.reverse();
   if(!restriction){cache.set(key,result);if(cache.size>LIMIT)cache.delete(cache.keys().next().value);}
   return result;
  }
  for(const {edge,to:next} of at.links){
   if(!allowed(edge,id)||restriction&&!clear(at,next))continue;
   const step=edge.length*45/(id==='walk'?45:edge.kmh),total=cost.get(at.id)+step;
   if(total>=(cost.get(next.id)??Infinity))continue;
   cost.set(next.id,total);prev.set(next.id,at);if(!open.includes(next))open.push(next);
  }
 }
 return null;
}
function outerPath(start,end,id,restriction,clear){
 const same=regionalRoadAt(start.x,start.z);
 if(same&&same===regionalRoadAt(end.x,end.z)&&allowed(same,id)&&clear(start,end))return [end];
 let best=null,bestLength=Infinity;
 for(const a of endpoints(start,id,clear))for(const b of endpoints(end,id,clear)){
  const mid=graphPath(a.node,b.node,id,restriction,clear);
  if(!mid)continue;
  const path=[...a.path,...mid.slice(1),b.path[0],end];
  let prev=start,length=0;
  for(const p of path){length+=distance(prev,p);prev=p;}
  if(length<bestLength){best=path;bestLength=length;}
 }
 return best;
}
export function regionalRoute(start,end,id='walk',restriction=null){
 if(!inWorld(start.x,start.z)||!inWorld(end.x,end.z))return null;
 const a=inCore(start.x,start.z),b=inCore(end.x,end.z);
 if(a&&b)return null;
 const clear=(p,q)=>segmentClear(p,q)&&!entersRoadRestriction(p,q,restriction);
 if(!clear(start,start)||!clear(end,end))return null;
 let result;
 if(!a&&!b)result=outerPath(start,end,id,restriction,clear);
 else{
  const inside=a?start:end,outside=a?end:start;
  const candidates=[...(id==='walk'?pedestrianPortals:!restrictedActor(id)?portals:[])].sort((p,q)=>distance(p.city,inside)+distance(p.outer,outside)-distance(q.city,inside)-distance(q.outer,outside));
  for(const gate of candidates){
   if(!clear(gate.city,gate.outer))continue;
   const outer=a?outerPath(gate.outer,outside,id,restriction,clear):outerPath(outside,gate.outer,id,restriction,clear);
   if(!outer)continue;
   const from=a?inside:gate.city,to=a?gate.city:inside;
   const inner=id==='walk'||id==='VEH_BIKE'?planRoute(from,to,id):urbanRoadRoute(from,to,id,restriction);
   if(!inner||restriction&&!inner.path.every((p,i)=>clear(inner.path[i-1]||from,p)))continue;
   result=a?[...inner.path,gate.outer,...outer]:[...outer,gate.city,...inner.path];
   break;
  }
 }
 if(!result)return null;
 const path=[];
 let previous=start;
 for(const p of result){
  if(distance(previous,p)<.001)continue;
  const x=(previous.x+p.x)/2,z=(previous.z+p.z)/2,edge=regionalRoadAt(x,z);
  if(id!=='walk'&&edge&&!edge.portal&&distance(previous,p)>23&&
     regionalRoadAt(previous.x,previous.z)===edge&&regionalRoadAt(p.x,p.z)===edge){
   const len=distance(previous,p),lx=(p.z-previous.z)/len*edge.width/edge.lanes*.5,lz=(previous.x-p.x)/len*edge.width/edge.lanes*.5;
   const a={x:previous.x+(p.x-previous.x)*.16+lx,z:previous.z+(p.z-previous.z)*.16+lz};
   const b={x:p.x+(previous.x-p.x)*.16+lx,z:p.z+(previous.z-p.z)*.16+lz};
   if(clear(previous,a)&&clear(a,b)&&clear(b,p))path.push(a,b);
  }
  path.push({x:p.x,z:p.z});previous=p;
 }
 return {target:{...end},path,roadIds:[...new Set(path.map(p=>regionalRoadAt(p.x,p.z)?.id).filter(Boolean))],speedLimit:45};
}
