import * as layout from './underground-layout.js';
import {createMetroEngine} from './metro.js';
export const undergroundEngine=createMetroEngine(layout);
export function undergroundCall(state,method,...args){
 const original=state.metro;
 const owner=method==='buyMetroTicket'?args[2]??'player':args[0]??'player';
 if(['buyMetroTicket','enterMetro'].includes(method)&&owner==='player'&&original?.journey)return false;
 state.metro=state.underground;
 try{return undergroundEngine[method](state,...args);}finally{state.underground=state.metro;state.metro=original;}
}
export const undergroundPose=(s,fraction=0)=>s.underground?.journey?undergroundCall(s,'metroPassengerPose','player',fraction):null;
export function undergroundTick(s,minute=s.minutes){if(s.underground)undergroundCall(s,'metroTick',minute);}
export function validUnderground(s){
 if(s.underground===undefined)return true;
 return undergroundCall(s,'validMetro');
}
