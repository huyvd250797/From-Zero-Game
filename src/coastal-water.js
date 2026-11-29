import {coastline,terrainHeight,inWorld,regionalRoadAt} from './regional-world.js';

export const BEACHES=Object.freeze([
 {id:'SITE_REG_5_1_0',name:'Bãi biển An Hải',z:32,band:27},
 {id:'SITE_REG_5_3_1',name:'Bãi biển Bình Minh',z:198.08,band:24},
 {id:'SITE_REG_2_1_0',name:'Vịnh Ngọc',z:-333.6,band:26}
]);
export const beachAt=(x,z)=>x>coastline(z)-34?BEACHES.find(b=>Math.abs(b.z-z)<=b.band):undefined;
export const tide=minute=>.24*Math.sin(minute*Math.PI/372)+.085*Math.sin(minute*Math.PI/743+.8);
export const seaDepth=(x,z,minute)=>inWorld(x,z)&&x>coastline(z)-8?tide(minute)-terrainHeight(x,z):0;
export const flag=w=>w.storm>.44||w.rain>.82?'red':w.wind>.61||w.rain>.43?'yellow':'green';
export function waterMode(pos,minute,energy=100){
 const depth=seaDepth(pos.x,pos.z,minute);
 return depth<.12?'walk':depth<.6?'wade':energy<=12?'tired':'swim';
}
export function swimAllowed(from,to,minute,w={}){
 if(!inWorld(to.x,to.z)||!beachAt(to.x,to.z)||regionalRoadAt(to.x,to.z))return false;
 const depth=seaDepth(to.x,to.z,minute),before=seaDepth(from.x,from.z,minute);
 if(depth<=.06)return terrainHeight(to.x,to.z)<0||before>.06;
 return depth<=4&&Math.abs(terrainHeight(to.x,to.z)-terrainHeight(from.x,from.z))<.35&&
 (flag(w)!=='red'||depth<before);
}
export function moveInWater(pos,dx,dz,minute,w,landStep){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.22));
 let moved=0;
 for(let i=0;i<steps;i++){
  const next={x:pos.x+dx/steps,z:pos.z+dz/steps};
  if(swimAllowed(pos,next,minute,w)&&(seaDepth(next.x,next.z,minute)>.06||terrainHeight(next.x,next.z)<0)){
   moved+=Math.hypot(dx,dz)/steps;Object.assign(pos,next);
  }else if(seaDepth(next.x,next.z,minute)<=.06){
   moved+=landStep(pos,dx/steps,dz/steps);
  }
 }
 return moved;
}
export function immersion(pos,minute){
 const depth=seaDepth(pos.x,pos.z,minute);
 return beachAt(pos.x,pos.z)&&depth>.1?Math.min(depth,.74):0;
}

export function coastalSound(pos,wind=0){
 if(!pos||pos.x<520)return 0;
 const distance=Math.abs(pos.x-coastline(pos.z));
 return Math.max(0,1-distance/110)*(.31+(wind||0)*.28);
}
export function roadWaterSafe(pos){
 return pos.x<coastline(pos.z)-7||terrainHeight(pos.x,pos.z)>.34||!!regionalRoadAt(pos.x,pos.z);
}

export const beachEntrance=beach=>({x:coastline(beach.z+13)-8,z:beach.z+13});
