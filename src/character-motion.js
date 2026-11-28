const TAU = 2 * Math.PI;
export const WALK_STRIDE=1.16, RUN_STRIDE=1.44;
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a,b,t) => a+(b-a)*t;
const eased = t => t*t*(3-2*t);
const mod = x => ((x % 1) + 1) % 1;
const deltaAngle = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function blendPose(a,b,t) {
  return {bob:mix(a.bob,b.bob,t),rot:a.rot.map((joint,i)=>joint.map((angle,j)=>mix(angle,b.rot[i][j],t)))};
}

function groundLeg(rot, thigh, knee, ankle, forward, vertical, pitch) {
  const l1=.40,l2=.39;
  const length=Math.min(l1+l2-.0001,Math.hypot(forward,vertical));
  const bend=Math.acos((length*length-l1*l1-l2*l2)/(2*l1*l2));
  const upper=Math.atan2(-forward,-vertical)-Math.atan2(l2*Math.sin(bend),l1+l2*Math.cos(bend));
  rot[thigh][0]=upper;
  rot[knee][0]=bend;
  rot[ankle][0]=pitch-upper-bend;
}

// A planted foot moves backward in local space at the same rate the root advances.
export function walkingPose(base, phase, age, speed, run, turning) {
  const child=age<13, old=age>=75;
  const stance=run?.49:.63;
  const stride=run?RUN_STRIDE:WALK_STRIDE;
  const length=stride*stance;
  const lift=(run?.24:.095)*(old?.75:1);
  const weight=Math.min(1.12,Math.max(.42,speed/(run?4:1.42)));
  const roll=Math.sin(phase)*.052*weight;
  const {rot}=base;
  base.bob=-.079+(.012-(1-Math.cos(phase*2))*(run?.024:.013))*weight;
  rot[0][1]=Math.sin(phase)*.087*weight;
  rot[1][1]=-rot[0][1]*1.55+turning*.15;
  rot[1][0]=(run?.19:.038)+(old?.10:age>=55?.045:0);
  rot[1][2]=roll+turning*.055;
  rot[2][0]=-rot[1][0]*.48;
  rot[2][1]=-rot[1][1]*.50+turning*.15;
  for(const [thigh,knee,ankle,arm,forearm,shift] of [[7,8,9,3,4,0],[10,11,12,5,6,.5]]) {
    const cycle=mod(phase/TAU+shift), planted=cycle<stance;
    const progress=planted?cycle/stance:(cycle-stance)/(1-stance);
    const forward=(planted?(.5-progress):(eased(progress)-.5))*length;
    const elevation=planted?0:Math.sin(Math.PI*progress)*lift;
    const pitch=planted?0:-.32*Math.sin(Math.PI*progress*2);
    groundLeg(rot,thigh,knee,ankle,forward,-.790+elevation-base.bob,pitch);
    rot[arm][0]=Math.cos(cycle*TAU)*(run?.62:.31)*weight;
    rot[arm][2]=arm===3?-.12:.12;
    rot[forearm][0]=-(run?.92:child?.23:.20)-.12*Math.cos(cycle*TAU);
  }
  return base;
}

export function vehiclePose(a, id, phase=0, speed=0) {
  const {rot:p}=a;
  a.bob=0;
  if(id==='BUS') {
    p[1][0]=.065;
    p[7][0]=p[10][0]=-.92;
    p[8][0]=p[11][0]=.46;
    p[3][0]=-.25;p[5][0]=-.65;p[6][0]=-.75;
    return a;
  }
  if(id==='VEH_BIKE'||id==='VEH_MOTO'){
    const pedal=id==='VEH_BIKE'&&speed>.04?Math.sin(phase)*.27:0;
    p[1][0]=id==='VEH_BIKE'?.29:.19;
    p[7][0]=-.92+pedal;p[10][0]=-.92-pedal;
    p[8][0]=1.30-pedal;p[11][0]=1.30+pedal;
    p[9][0]=p[12][0]=-.27;
    p[3][0]=p[5][0]=-1.03;
    p[4][0]=p[6][0]=-.20;
    p[3][2]=-.14;p[5][2]=.14;
    a.bob=id==='VEH_BIKE'?-.145:-.175;
    return a;
  }
  p[1][0]=.12;p[7][0]=p[10][0]=-1.24;p[8][0]=p[11][0]=1.38;
  p[3][0]=p[5][0]=-.91;p[4][0]=p[6][0]=-.52;
  a.bob=-.32;
  return a;
}

export function boardingPose(foot, seated, transition) {
  const {id,progress}=transition;
  if(id==='BUS') {
    const pose=blendPose(foot,seated,eased(progress)*.58);
    pose.rot[7][0]-=.49*Math.sin(progress*Math.PI);
    pose.rot[8][0]+=.55*Math.sin(progress*Math.PI);
    pose.bob+=.19*eased(progress);
    return pose;
  }
  const pose=blendPose(foot,seated,eased(progress));
  const peak=Math.sin(progress*Math.PI);
  pose.rot[1][0]+=.18*peak;
  pose.rot[0][1]+=.24*peak;
  if(id==='VEH_BIKE'||id==='VEH_MOTO'){
    pose.rot[10][2]+=.74*peak;
    pose.rot[10][0]-=.37*peak;
    pose.rot[11][0]+=.38*peak;
    pose.bob+=.11*peak;
  }else{
    pose.rot[10][0]-=.30*peak;
    pose.rot[1][2]+=.19*peak;
    pose.bob-=.12*peak;
  }
  return pose;
}

const sideOffset=id=>id==='BUS'?1.31:id==='VEH_BIKE'?.40:id==='VEH_MOTO'?.51:.90;
const duration=id=>id==='BUS'?.58:id==='VEH_BIKE'?.53:id==='VEH_MOTO'?.63:.69;
export function vehicleAccessPoint(anchor,yaw,model,clear){
  const right={x:Math.cos(yaw),z:-Math.sin(yaw)};
  const side=['BUS','TAXI'].includes(model)?1:-1;
  return [side,-side].map(sign=>({x:anchor.x+right.x*sideOffset(model)*sign,z:anchor.z+right.z*sideOffset(model)*sign}))
    .find(p=>clear(anchor,p));
}

// Presentation-owned state. It never writes a position, inventory, fare or activity back to the save.
export class CharacterMotion {
  constructor(){this.actors=new Map();}
  reset(){this.actors.clear();}
  update(id, position, input, vehicle, dt, {active=true, timeScale=1, reduced=false, clear=()=>true}={}) {
    let actor=this.actors.get(id);
    const yaw=input.yaw||0;
    if(!actor){
      actor={vehicle,yaw,phase:0,ridePhase:0,distance:0,speed:0,blend:input.mode==='walk'||input.mode==='run'?1:0,
        last:{...position},mode:input.mode||'idle',from:null,modeElapsed:.22,transition:null,idleTime:0};
      this.actors.set(id,actor);
    }
    const step=active?Math.min(.1,Math.max(0,dt)):0;
    const jump=Math.hypot(position.x-actor.last.x,position.z-actor.last.z)>Math.max(2.8,step*25);
    const walking=input.mode==='walk'||input.mode==='run';
    const stride=(input.mode==='run'?RUN_STRIDE:WALK_STRIDE)*(input.bodyScale||1);
    if(jump||reduced||timeScale>4)actor.transition=null;
    if(vehicle!==actor.vehicle) {
      const model=vehicle||actor.vehicle;
      if(!jump&&!reduced&&timeScale<=4&&!(vehicle&&actor.vehicle)) {
        const anchor=vehicle?position:actor.last;
        const angle=vehicle?yaw:actor.yaw;
        const near=vehicleAccessPoint(anchor,angle,model,(a,b)=>clear(a,b)&&clear(position,b));
        if(near)actor.transition={id:model,boarding:!!vehicle,elapsed:0,duration:duration(model),anchor:{...anchor},near,yaw:angle};
      }
      actor.vehicle=vehicle;
      actor.ridePhase=0;
    }
    if(active) {
      const moved=Math.hypot(position.x-actor.last.x,position.z-actor.last.z);
      actor.distance+=jump?0:moved;
      if(walking&&!vehicle&&!jump)actor.phase+=moved*TAU/stride;
      if(vehicle&&!jump)actor.ridePhase+=moved*TAU/1.8;
      const nextSpeed=step>.001&&!jump?Math.min(12,moved/step):0;
      actor.speed+=(nextSpeed-actor.speed)*(1-Math.exp(-step*21));
      actor.blend+=(Number(walking&&!vehicle&&moved>.00002)-actor.blend)*(1-Math.exp(-step*13));
      actor.idleTime+=step;
      if(actor.mode!==input.mode){
        actor.from={mode:actor.mode,phase:actor.mode==='walk'||actor.mode==='run'?actor.phase:actor.idleTime*2.6,blend:actor.blend,speed:actor.speed,idleTime:actor.idleTime};
        actor.mode=input.mode;actor.modeElapsed=0;
      }
      actor.modeElapsed+=step;
      if(actor.transition) {
        actor.transition.elapsed+=step*Math.max(1,Math.min(timeScale,4));
        if(actor.transition.elapsed>=actor.transition.duration)actor.transition=null;
      }
      actor.last={...position};
    }
    const turning=step>0&&!jump?Math.max(-1,Math.min(1,deltaAngle(actor.yaw,yaw)/(step*5))):0;
    if(active)actor.yaw=yaw;
    let visualPosition=position, visualYaw=actor.yaw, boarding=null;
    const b=actor.transition;
    if(b){
      const t=eased(clamp(b.elapsed/b.duration));
      const progress=b.boarding?t:1-t;
      const anchor=b.boarding?position:b.anchor;
      visualPosition=b.boarding?{x:mix(b.near.x,anchor.x,t),z:mix(b.near.z,anchor.z,t)}
        :{x:mix(anchor.x,mix(b.near.x,position.x,t),t),z:mix(anchor.z,mix(b.near.z,position.z,t),t)};
      // Skip the cosmetic offset if a previously clear exit became invalid.
      if(!clear(position,visualPosition)) visualPosition=position;
      visualYaw=b.yaw;
      boarding={id:b.id,progress};
    }
    const phase=vehicle?actor.ridePhase:actor.mode==='walk'||actor.mode==='run'?actor.phase:actor.idleTime*2.6;
    return {...input,mode:actor.mode,phase,blend:actor.blend,speed:actor.speed,
      idleTime:actor.idleTime,vehiclePoseId:vehicle,characterPos:visualPosition,characterYaw:visualYaw,distanceGait:true,
      turning,boarding,transitionFrom:actor.modeElapsed<.22&&!jump&&!reduced&&!boarding&&!vehicle?actor.from:null,
      transitionBlend:eased(clamp(actor.modeElapsed/.22))};
  }
  retain(ids){for(const id of this.actors.keys())if(!ids.has(id))this.actors.delete(id);}
}
