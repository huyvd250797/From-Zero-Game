import {DEFAULT_AVATAR,JOINTS,appearanceAgeKey,bindGeometry,cachedParts} from './avatar.js';
import {meshArrays} from './three-bridge.js';
export const TEMPLATE_KEYS=Object.freeze(['male-high','male-low','female-high','female-low']);
export const templateKey=(a,low)=>`${a.body}-${low?'low':'high'}`;
export function templateAppearance(body){return {...DEFAULT_AVATAR,body};}
// Weld equal vertices for the GPU asset while keeping color and joint boundaries.
const dataCache=new Map();
const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
export function characterGeometryData(appearance,age,low){
 const cacheKey=JSON.stringify(appearance)+':'+appearanceAgeKey(age)+':'+low;
 if(dataCache.has(cacheKey)){
  const result=dataCache.get(cacheKey);
  dataCache.delete(cacheKey);
  dataCache.set(cacheKey,result);
  return result;
 }
 const skin=bindGeometry(cachedParts(appearance,age,low));
 const mesh=meshArrays(skin.raw,{grouped:false,withUV:false});
 const vertices=new Map(),normals=[],positions=[],colors=[],joints=[],weights=[];
 const index=new Uint32Array(mesh.count);
 for(let i=0;i<mesh.count;i++){
  const j=i*3,bone=skin.skinIndex[i*4],p=mesh.position.subarray(j,j+3),c=mesh.color.subarray(j,j+3);
  const key=bone+':'+p.map(x=>Math.round(x*100000)).join(',')+':'+c.map(x=>Math.round(x*2550)).join(',');
  let vertex=vertices.get(key);
  if(vertex===undefined){
   vertex=vertices.size;
   vertices.set(key,vertex);
   positions.push(...p);colors.push(...Array.from(c,linear));
   joints.push(bone,0,0,0);weights.push(1,0,0,0);
   normals.push(0,0,0);
  }
  index[i]=vertex;
  for(let axis=0;axis<3;axis++)normals[vertex*3+axis]+=mesh.normal[j+axis];
 }
 for(let i=0;i<normals.length;i+=3){
  const m=Math.hypot(normals[i],normals[i+1],normals[i+2]);
  if(m>1e-6)for(let axis=0;axis<3;axis++)normals[i+axis]/=m;
  else normals[i+1]=1;
 }
 const result={count:vertices.size,position:new Float32Array(positions),normal:new Float32Array(normals),
  color:new Float32Array(colors),index,skinIndex:new Uint16Array(joints),skinWeight:new Float32Array(weights)};
 dataCache.set(cacheKey,result);
 if(dataCache.size>24)dataCache.delete(dataCache.keys().next().value);
 return result;
}
export function chooseCharacterLOD(quality,zoom,unit,prior=false){if(quality===0)return true;const pixels=Number.isFinite(unit)?unit*1.9:zoom*24;const enter=quality===1?48:32;return prior?pixels<enter+8:pixels<enter-8;}
export function templateBoneOffsets(){return JOINTS.map(([name,parent,x,y,z])=>({name,parent,translation:[x,y,z]}));}
