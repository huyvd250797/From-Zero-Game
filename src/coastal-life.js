import {BEACHES,flag,seaDepth,waterMode,moveInWater,beachAt} from './coastal-water.js';
import {coastline,terrainHeight,regionalPlace,coordinateNoise} from './regional-world.js';
import {cashChange,itemCount} from './survival-state.js';
import {advanceTime,MAX_MINUTES} from './life.js';
import {config} from './master-data.js';

export const coastalPlace=id=>BEACHES.find(b=>b.id===id);
export const coastalStatus=s=>s.coastal??={rod:false,bait:0,catches:0,rescues:0};
export function validCoastal(s){
 const c=s.coastal;if(c===undefined)return true;
 return c&&typeof c.rod==='boolean'&&[['bait',100],['catches',1000000],['rescues',1000000]].every(([k,max])=>
  Number.isSafeInteger(c[k])&&c[k]>=0&&c[k]<=max)&&
  (c.rescue===undefined||c.rescue&&Number.isSafeInteger(c.rescue.at)&&c.rescue.at>=0&&c.rescue.at<=s.minutes&&
   Number.isFinite(c.rescue.remaining)&&c.rescue.remaining>=0&&c.rescue.remaining<=12);
}
const names={rod:'Mua cần câu · 180.000 đ',bait:'Mua 3 mồi câu · 18.000 đ',fish:'Câu cá · 20 phút',sell:'Bán 1 cá · 32.000 đ',
 meal:'Suất hải sản · 65.000 đ',rest:'Nghỉ dưới dù · 20.000 đ',wash:'Tắm nước ngọt · 10.000 đ',walk:'Dạo bãi biển · 15 phút'};
const actions={rod:[180000,0],bait:[18000,0],fish:[0,20],sell:[-32000,0],meal:[65000,25],rest:[20000,18],wash:[10000,8],walk:[0,15]};
export function coastalActions(id){
 const keys=id===BEACHES[1].id?['rod','bait','fish','sell','meal','wash','walk']:['meal','rest','wash','walk'];
 return keys.map(key=>({key,label:names[key]}));
}
export function coastalReason(s,id,key,weather){
 const b=coastalPlace(id),site=regionalPlace(id),spec=actions[key];
 if(!b||!site||!spec||!coastalActions(id).some(a=>a.key===key)||Math.hypot(s.pos.x-site.door[0],s.pos.z-site.door[1])>4||
   s.transport?.active||s.riding)return 'Cần đến đúng địa điểm.';
 const minute=s.minutes%1440;
 if(minute<360||minute+spec[1]>1260||s.minutes+spec[1]>MAX_MINUTES)return 'Đã đóng cửa.';
 if(s.cash<spec[0])return 'Không đủ tiền.';
 const c=s.coastal;
 if(key==='rod'&&c?.rod)return 'Đã có cần câu.';
 if(key==='bait'&&(c?.bait??0)>97)return 'Hộp mồi đã đầy.';
 if(key==='fish'&&(!c?.rod||!c.bait||itemCount(s)>=config.inventoryCapacity))return 'Cần cần câu, mồi và chỗ trống trong túi.';
 if(key==='sell'&&!s.inventory.ITM_FISH)return 'Chưa có cá.';
 if(['fish','walk','rest'].includes(key)&&flag(weather)==='red')return 'Tạm đóng hoạt động ngoài trời.';
 return '';
}
const limit=v=>Math.max(0,Math.min(100,v));
export function performCoastal(s,id,key,weather={}){
 if(coastalReason(s,id,key,weather))return null;
 const [price,time]=actions[key];
 if(price&&!cashChange(s,-price,price<0?'INC_TEMP':key==='meal'?'EXP_FOOD':'EXP_TRANSPORT',names[key]))return null;
 const at=s.minutes,c=coastalStatus(s);
 if(time)advanceTime(s,time,{resting:key==='rest'});
 if(key==='rod')c.rod=true;
 if(key==='bait')c.bait+=3;
 if(key==='meal'){s.hunger=limit(s.hunger+35);s.happy=limit(s.happy+8);}
 if(key==='rest')s.energy=limit(s.energy+14);
 if(key==='wash')s.hygiene=limit(s.hygiene+24);
 if(key==='walk')s.happy=limit(s.happy+10);
 if(key==='sell'){if(--s.inventory.ITM_FISH===0)delete s.inventory.ITM_FISH;}
 if(key==='fish'){
  c.bait--;s.energy=limit(s.energy-5);
  if(coordinateNoise(at,c.catches,42)<(flag(weather)==='yellow'?.38:.74)){
   c.catches=Math.min(1000000,c.catches+1);
   s.inventory.ITM_FISH=(s.inventory.ITM_FISH||0)+1;return 'Bắt được cá. Đã thêm vào túi.';
  }
  return 'Cá chưa cắn câu.';
 }
 return 'Đã thực hiện.';
}
export function coastalMovement(s,dx,dz,dt,weather,landStep){
 const mode=waterMode(s.pos,s.minutes,s.energy),active=beachAt(s.pos.x,s.pos.z);
 if(!active)return landStep(s.pos,dx,dz);
 const deep=mode==='swim'||mode==='tired',moving=Math.hypot(dx,dz)>.0001;
 let rescue=s.coastal?.rescue;
 if(mode==='tired'&&s.energy<=2&&!rescue){
  rescue={at:s.minutes,remaining:5};coastalStatus(s).rescue=rescue;
 }
 if(rescue){
  rescue.remaining=Math.max(0,rescue.remaining-dt);
  if(rescue.remaining===0){dx=-dt*1.6;dz=0;}
  else dx=dz=0;
 }else if(deep||mode==='wade'){
  const rate=mode==='tired'?.26:mode==='swim'?.59:.76;dx*=rate;dz*=rate;
 }
 const moved=moveInWater(s.pos,dx,dz,s.minutes,weather,landStep);
 if(rescue){
  if(seaDepth(s.pos.x,s.pos.z,s.minutes)<.06&&terrainHeight(s.pos.x,s.pos.z)>=0){
   const c=coastalStatus(s);delete c.rescue;c.rescues=Math.min(1000000,c.rescues+1);s.energy=Math.max(13,s.energy);
  }
 }else if(deep){
  s.energy=limit(s.energy+dt*(moving?-1.75:.58));
 }
 return moved;
}
export function shoreReturn(pos){return {x:Math.min(pos.x-.5,coastline(pos.z)-5),z:pos.z};}
