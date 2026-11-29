// Return routes are saved with the mission and live independently of render visibility.
import {inWorld} from './regional-world.js';
export function beginServiceReturn(c,minute){
 const d=c.dispatch;
 if(!d?.returnPath?.length)return;
 const length=d.returnPath.reduce((n,p,i)=>{const a=i?d.returnPath[i-1]:d.target;return n+Math.hypot(p.x-a.x,p.z-a.z);},0);
 c.returning??={};
 c.returning[d.kind]={kind:d.kind,origin:d.target,target:d.origin,start:minute,
  arrive:minute+Math.max(2,Math.min(2000,Math.ceil(length/8))),path:d.returnPath};
}
export function finishServiceReturns(c,minute){
 if(!c?.returning)return;
 for(const [kind,row] of Object.entries(c.returning))if(minute>=row.arrive)delete c.returning[kind];
}
export function validServiceReturns(c,minute){
 if(c.returning===undefined)return true;
 if(!c.returning||typeof c.returning!=='object'||Array.isArray(c.returning))return false;
 const point=p=>p&&inWorld(p.x,p.z);
 const path=(p,target)=>Array.isArray(p)&&p.length>0&&p.length<=600&&p.every(point)&&
  Math.hypot(p.at(-1).x-target.x,p.at(-1).z-target.z)<.01;
 return Object.entries(c.returning).every(([kind,d])=>['fire','tow','ambulance','police'].includes(kind)&&
  d?.kind===kind&&Number.isSafeInteger(d.start)&&d.start>=0&&d.start<=minute&&Number.isSafeInteger(d.arrive)&&
  d.arrive>d.start&&d.arrive<=d.start+2000&&point(d.origin)&&point(d.target)&&path(d.path,d.target));
}
