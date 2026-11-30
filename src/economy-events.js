import {climateAt} from './dynamic-climate.js';import{places}from'./world.js';import{balance,declaredSource,transferMoney}from'./economic-ledger.js';
const record=(e,kind,data)=>{e.events.unshift({at:e.at,kind,...data});if(e.events.length>64)e.events.pop();};
export function economyEventsTick(s){const e=s.realEconomy;if(!e)return;const fire=s.cityServices?.fire?.active;
 if(fire&&e.fireEvent!==fire.id){e.fireEvent=fire.id;record(e,'fire-service-disruption',{incidentId:fire.id,site:fire.site});}
 if(!fire&&e.fireEvent!==null&&e.fireEvent!==undefined){record(e,'fire-service-restored',{incidentId:e.fireEvent});e.fireEvent=null;}
 if(fire?.responseAt!==null&&fire?.responseAt!==undefined&&fire.id>(e.emergencyPaidIncident||0)){
  e.accounts.PUBLIC_SERVICES??={id:'PUBLIC_SERVICES',kind:'public-service',balance:0};const cost=50000,missing=Math.max(0,cost-balance(s,'CITY'));
  if(missing){const available=Math.min(missing,balance(s,'EXTERNAL'));if(available)transferMoney(s,'EXTERNAL','CITY',available,'emergency-support',e.nextTransaction,'EMERGENCY_SUPPORT');const short=Math.max(0,cost-balance(s,'CITY'));if(short)declaredSource(s,'CITY',short,'emergency-reserve',fire.id,'EXTERNAL_EMERGENCY_AID');}
  if(transferMoney(s,'CITY','PUBLIC_SERVICES',cost,'emergency-response',fire.id,'EMERGENCY_RESPONSE')){e.emergencyPaidIncident=fire.id;record(e,'emergency-service-paid',{incidentId:fire.id,amount:cost});}
 }
 if(e.at%15===0){const w=climateAt(e.at),was=!!e.weatherImpact?.active,active=was?w.storm>.35:w.storm>.55;if(active!==was)record(e,active?'weather-supply-restriction':'weather-supply-restored',{storm:w.storm});e.weatherImpact={active,storm:w.storm,at:e.at,farmRate:active ? 0.5 : 1};}
}
export function productionDisruption(s,recipe){const f=s.cityServices?.fire?.active;if(f?.site===recipe.site)return {rate:0,reason:'incident_hold'};return {rate:recipe.biological?(s.realEconomy.weatherImpact?.farmRate??1):1,reason:null};}
export function freightTargetClosed(s,target){const f=s.cityServices?.fire?.active,p=f&&places.find(p=>p.id===f.site);return !!p&&Math.hypot(target.x-p.door[0],target.z-p.door[1])<3;}
