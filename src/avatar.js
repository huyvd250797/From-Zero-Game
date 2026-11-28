import {walkingPose,vehiclePose,boardingPose,blendPose} from './character-motion.js';
import {humanMesh,childStage} from './human-mesh.js';
// Presentation data only: fixed enumerations, backward-compatible schema 1.
export const APPEARANCE=Object.freeze({body:['male','female'],face:['oval','round','angular'],skin:['#e5b28c','#c68c66','#98684b','#f0c8a7'],hair:['short','side','long','bun','ponytail','bob','crop','wavy'],hairColor:['#293334','#50382e','#754b32','#bfa878'],shirt:['#e6ba60','#487a9c','#59866e','#b56a79','#e4e4da','#424952','#96545b','#b8aa91'],pants:['#304b60','#48494d','#9b886b','#52665a'],shoe:['#263a3e','#e9e5db','#785844'],accessory:['bag','none','glasses']});
export const DEFAULT_AVATAR=Object.freeze({body:'male',face:'oval',skin:APPEARANCE.skin[0],hair:'short',hairColor:APPEARANCE.hairColor[0],shirt:APPEARANCE.shirt[0],pants:APPEARANCE.pants[0],shoe:APPEARANCE.shoe[0],accessory:'bag'});
export function validAvatar(a){return !!a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(APPEARANCE).length&&Object.entries(APPEARANCE).every(([k,v])=>v.includes(a[k]));}
export function avatarOf(s){return validAvatar(s?.appearance)?s.appearance:DEFAULT_AVATAR;}
export function npcAvatar(n,activity=null){let h=0;for(const c of n.id||'npc')h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;const pick=(key,shift)=>APPEARANCE[key][(h>>>shift)%APPEARANCE[key].length];return {...DEFAULT_AVATAR,body:n.gender==='female'?'female':'male',face:pick('face',1),skin:pick('skin',2),hair:n.gender==='female'?['side','long','bun','ponytail','bob','wavy'][h%6]:['short','side','crop','wavy'][h%4],hairColor:pick('hairColor',4),shirt:activity==='work'&&n.behavior==='work'?'#e4e4da':n.behavior==='study'?'#e4e4da':pick('shirt',6),pants:n.behavior==='study'||activity==='work'&&n.behavior==='work'?'#304b60':pick('pants',8),shoe:pick('shoe',10),accessory:h%5===0?'glasses':'none'};}
export function visualAge(age=18){return age>=75?'elder':age>=55?'senior':age>=40?'mature':'young';}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
export function agedHair(a,age){return mix(a.hairColor,'#d4d3cb',({young:0,mature:.14,senior:.62,elder:.92})[visualAge(age)]);}
// Rigid-weight skeletal hierarchy. Joint offsets are in parent coordinates. +Z is forward.
export const JOINTS=Object.freeze([
 ['hips',-1,0,0.91,0],['spine',0,0,.10,0],['head',1,0,.60,0],
 ['armL',1,-.30,.49,0],['forearmL',3,0,-.30,0],['armR',1,.30,.49,0],['forearmR',5,0,-.30,0],
 ['thighL',0,-.145,0,0],['shinL',7,0,-.40,0],['footL',8,0,-.39,0],['thighR',0,.145,0,0],['shinR',10,0,-.40,0],['footR',11,0,-.39,0]
].map(Object.freeze));
export const MODES=Object.freeze(['idle','walk','run','ride','sit','wave']);
export const NPC_MODES=Object.freeze(['talk','work','read','eat','shop']);
export const ACTIVITY_MODES=Object.freeze(['sleep','drink','cook','wash','exercise','deskwork','deskread','seatdrink']);
export const DURATIONS=Object.freeze({idle:2.4,walk:.85,run:.56,ride:.8,sit:1.4,wave:1.5,talk:1.8,work:1.2,read:2.6,eat:2.2,shop:2.1,sleep:3.4,drink:2.0,cook:1.7,wash:1.6,exercise:1.9,deskwork:1.2,deskread:2.6,seatdrink:2.0});
export function pose(mode='idle',phase=0,age=18){const p=JOINTS.map(()=>[0,0,0]);const s=Math.sin(phase),c=Math.cos(phase),old=age>=75?.72:age>=55?.88:1;let bob=0,raise=0;
 if(mode==='walk'||mode==='run'){const r=mode==='run',amp=(r?.83:.48)*old;p[1][0]=r?.14:.035;p[7][0]=s*amp;p[10][0]=-s*amp;p[8][0]=Math.max(0,-s)*amp*.95;p[11][0]=Math.max(0,s)*amp*.95;p[3][0]=-s*amp*.85;p[5][0]=s*amp*.85;p[4][0]=p[6][0]=r?-.85:-.16;p[9][0]=-p[8][0]*.35;p[12][0]=-p[11][0]*.35;bob=Math.abs(c)*(r?.045:.022);}
 else if(mode==='ride'||mode==='sit'){p[7][0]=p[10][0]=-1.16;p[8][0]=p[11][0]=1.42;p[3][0]=p[5][0]=-.82;p[4][0]=p[6][0]=-.35;p[1][0]=.17;raise=mode==='ride'?-.12:-.38;if(mode==='ride'){p[7][0]+=s*.27;p[10][0]-=s*.27;}}
 else if(mode==='talk'){p[3][0]=-.25-s*.16;p[4][0]=-.65-c*.2;p[5][2]=.15+s*.18;p[6][0]=-.45;p[2][1]=s*.11;}
 else if(mode==='work'){p[3][0]=p[5][0]=-.55;p[4][0]=-.7+s*.15;p[6][0]=-.7-s*.15;p[2][0]=.12;}
 else if(mode==='read'){p[3][0]=p[5][0]=-.45;p[4][0]=-.95-s*.035;p[6][0]=-.95+s*.06;p[2][0]=.22+s*.025;}
 else if(mode==='eat'){p[5][0]=-.45;p[6][0]=-.9-s*.4;p[3][0]=-.25;p[4][0]=-.6;p[2][0]=.08+c*.05;}
 else if(mode==='shop'){p[5][0]=-.3-s*.2;p[6][0]=-.5;p[2][1]=s*.25;}
 else if(mode==='sleep'){p[3][2]=-.12;p[5][2]=.12;p[4][0]=p[6][0]=-.08;bob=.008*s;}
 else if(mode==='drink'||mode==='seatdrink'){if(mode==='seatdrink'){p[7][0]=p[10][0]=-1.16;p[8][0]=p[11][0]=1.42;raise=-.38;}p[5][0]=-.58-.32*(1+s);p[6][0]=-1.12-.40*s;p[2][0]=-.07*(1+s);}
 else if(mode==='cook'){p[3][0]=-.72;p[4][0]=-.65;p[5][0]=-.72+s*.22;p[6][0]=-.85+c*.22;p[6][1]=s*.32;p[2][0]=.20;}
 else if(mode==='wash'){p[3][0]=-.9+s*.18;p[5][0]=-.9-s*.18;p[4][0]=p[6][0]=-1.0;p[3][2]=-.25;p[5][2]=.25;}
 else if(mode==='exercise'){p[7][0]=p[10][0]=-.25*(1+s);p[8][0]=p[11][0]=.48*(1+s);p[3][2]=-.8-.55*s;p[5][2]=.8+.55*s;bob=-.10*(1+s);}
 else if(mode==='deskwork'||mode==='deskread'){p[7][0]=p[10][0]=-1.16;p[8][0]=p[11][0]=1.42;raise=-.38;p[3][0]=p[5][0]=-.66;p[4][0]=-.78+s*.12;p[6][0]=-.78-s*.12;p[2][0]=mode==='deskread'?.22:.12;}
 else if(mode==='wave'){p[5][2]=1.95;p[6][2]=.25+s*.42;p[2][1]=s*.10;}
 else {p[1][0]=s*.012;p[3][2]=-.055;p[5][2]=.055;p[2][1]=s*.045;bob=(1+c)*.007;}
 p[1][0]+=age>=75?.105:age>=55?.045:0;p[2][0]+=-p[1][0]*.40;return {rot:p,bob:bob+raise};}
function samplePose(m,age,riding) {
 const mode=riding?'ride':(MODES.includes(m.mode)||NPC_MODES.includes(m.mode)||ACTIVITY_MODES.includes(m.mode))?m.mode:'idle';
 const phase=mode==='idle'?(m.idleTime||0)*2.4:m.phase||0;
 let a=pose(mode,phase,age);
 if(m.boarding){
  const standing=pose('idle',(m.idleTime||0)*2.4,age),seated=vehiclePose(pose('sit',0,age),m.boarding.id);
  return boardingPose(standing,seated,m.boarding);
 }
 if(m.vehiclePoseId)return vehiclePose(pose('sit',0,age),m.vehiclePoseId,phase,m.speed||0);
 if(mode==='walk'||mode==='run'){
  const idle=pose('idle',(m.idleTime||0)*2.4,age),b=Math.max(0,Math.min(1,m.blend??1));
  if(m.distanceGait)a=walkingPose(a,phase,age,m.speed||0,mode==='run',m.turning||0);
  a.rot=a.rot.map((rot,i)=>rot.map((v,j)=>idle.rot[i][j]+(v-idle.rot[i][j])*b));
  a.bob*=b;
 }else if(m.distanceGait&&mode==='idle'&&Math.abs(m.turning)>.06){
  a.rot[0][1]=m.turning*.09;a.rot[1][1]=m.turning*.18;a.rot[2][1]=m.turning*.24;
 }
 return a;
}
export function motionPose(m={},age=18,riding=false){
 let a=samplePose(m,age,riding);
 if(m.transitionFrom)a=blendPose(samplePose({...m.transitionFrom,distanceGait:true},age,false),a,m.transitionBlend);
 if(m.umbrella&&!riding&&!m.vehiclePoseId&&!m.boarding){a.rot[5]=[-.24,0,0];a.rot[6]=[-1.45,0,0];}
 return a;
}
export function avatarParts(a=DEFAULT_AVATAR,age=18,low=false){
 return humanMesh(a,age,agedHair(a,age),low);
}
export const appearanceAgeKey=age=>childStage(age)||visualAge(age);
export function rotateXYZ(p,r){let [x,y,z]=p;const [a,b,c]=r;let co=Math.cos(c),si=Math.sin(c);[x,y]=[x*co-y*si,x*si+y*co];co=Math.cos(b);si=Math.sin(b);[x,z]=[x*co+z*si,z*co-x*si];co=Math.cos(a);si=Math.sin(a);[y,z]=[y*co-z*si,y*si+z*co];return [x,y,z];}
export function jointPoint(bone,p,rot){let i=bone;while(i>=0){const j=JOINTS[i];p=rotateXYZ(p,rot[i]);p=[p[0]+j[2],p[1]+j[3],p[2]+j[4]];i=j[1];}return p;}
const zero=JOINTS.map(()=>[0,0,0]);
export function bindGeometry(parts){let count=0;for(const p of parts)count+=p.v.length/6;const raw=new Float32Array(count*6),skinIndex=new Uint16Array(count*4),skinWeight=new Float32Array(count*4);let k=0;for(const part of parts)for(let i=0;i<part.v.length;i+=6,k++){raw.set(jointPoint(part.bone,Array.from(part.v.subarray(i,i+3)),zero),k*6);raw.set(part.v.subarray(i+3,i+6),k*6+3);skinIndex[k*4]=part.bone;skinWeight[k*4]=1;}return {raw,skinIndex,skinWeight};}
const cache=new Map();export function cachedParts(a,age,low){const key=JSON.stringify(a)+':'+appearanceAgeKey(age)+':'+low;let p=cache.get(key);if(p)cache.delete(key);else p=avatarParts(a,age,low);cache.set(key,p);if(cache.size>64)cache.delete(cache.keys().next().value);return p;}
export function avatarTriangles(a,age,motion,low=false,riding=false){const p=motionPose(motion,age,riding),parts=cachedParts(a,age,low),out=new Float32Array(parts.reduce((n,q)=>n+q.v.length,0));const transforms=JOINTS.map((_,i)=>{const o=jointPoint(i,[0,0,0],p.rot),axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>jointPoint(i,v,p.rot).map((x,j)=>x-o[j]));return {o,axes};});let offset=0;for(const part of parts){const {o,axes:[u,v,w]}=transforms[part.bone],q=part.v;for(let i=0;i<q.length;i+=6){const x=q[i],y=q[i+1],z=q[i+2];out.set([o[0]+u[0]*x+v[0]*y+w[0]*z,o[1]+u[1]*x+v[1]*y+w[1]*z+p.bob,o[2]+u[2]*x+v[2]*y+w[2]*z,q[i+3],q[i+4],q[i+5]],offset);offset+=6;}}return out;}

export function npcWardrobe(n){if(['Đi làm','Đi học','Đang giảng dạy','Đang đi làm / học','Chờ vào ca / học','Đang làm việc','Đang học','Nghỉ trưa'].includes(n.status))return n.npc?.behavior==='study'?'read':'work';return n.activity;}
