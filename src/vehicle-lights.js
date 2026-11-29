import {groundHeight} from './regional-world.js';
import {COACHWORK} from './vehicle-coachwork.js';
import {lampLayout} from './vehicle-fascia.js';
import {vehicleDimensions} from './vehicle-design.js';

// The glow originates at the lens face, using the same mounting coordinates.
export function lensPosition(id,sign,side=1,service) {
  const profile=COACHWORK[id],{w,d}=vehicleDimensions(id);
  if(profile){
    const {sill,low,rise,centerX,lensOffset}=lampLayout(profile,sign);
    const end=profile.body[sign===1?profile.body.length-1:0];
    return [side*w*centerX,sill+(end[3]+.015-sill)*(low+rise/2),sign*(d/2+lensOffset)];
  }
  if(id==='VEH_BIKE'||id==='VEH_MOTO'){
    if(service==='police'&&sign===1)return [0,.82,.742];
    const bicycle=id==='VEH_BIKE';
    return [0,sign===1?(bicycle?.744:.738):(bicycle?.780:.717),
      sign===1?(bicycle?.634:.668):(bicycle?-.408:-.725)];
  }
  const commercial=id==='BUS'||id==='VEH_TRUCK';
  const tailDepth=service==='tow'?d*.523+.026:d*.507+.045;
  return [side*w*(commercial?.354:.335),sign===1?(commercial?.55:.46):id==='BUS'?.56:id==='VEH_TRUCK'?.46:.51,
    sign===1?d*.507+.035:-tailDepth];
}

export function vehicleLampPoints(v,yaw=v.yaw||0,visual={},night=0) {
  if(visual.parked||v.moving===false)return [];
  const bike=v.id==='VEH_BIKE'||v.id==='VEH_MOTO',c=Math.cos(yaw),s=Math.sin(yaw);
  const condition=v.condition?.lights??100;
  const power=condition<=8?0:condition/100;
  const dent=Math.max(0,100-(v.condition?.body??100))/100;
  const depthScale=dent>.12?1-dent*.12:1;
  const roll=visual.roll||0,rc=Math.cos(roll),rs=Math.sin(roll);
  const out=[];
  const put=([x,y,z],kind,intensity)=>{
    if(intensity<=.015)return;
    if(Math.abs(z)>.85&&y>.28){z*=depthScale;if(dent>.12)x*=1-dent*.045;}
    const lateral=x*rc-y*rs, height=Math.max(.015,x*rs+y*rc);
    out.push({x:v.pos.x+lateral*c+z*s,y:height+groundHeight(v.pos.x,v.pos.z),z:v.pos.z-lateral*s+z*c,yaw,kind,intensity,vehicle:v.id});
  };
  for(const side of bike?[0]:[-1,1]){
    const damage=condition<45&&side===-1?0:power;
    put(lensPosition(v.id,1,side,v.service),'head',night*damage);
    put(lensPosition(v.id,-1,side,v.service),'tail',Math.max(night*.64,visual.braking?1:0)*damage);
    const {w,d}=vehicleDimensions(v.id);
    if(visual.gear===-1&&!bike)put([side*w*.21,.427,-d*.522-.009],'reverse',.65*damage);
  }
  return out;
}

export function beamPoint(p,d){return {x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d};}
