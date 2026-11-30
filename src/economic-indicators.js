import {config} from './master-data.js';import {products} from './economic-catalog.js';
const basket=Object.freeze({FOOD_MEAL:1,FOOD_WATER:2,ITM_RICE:2,ITM_VEG:1,EC_FUEL:1000});
export function basketIndex(e){let base=0,current=0;for(const [id,qty]of Object.entries(basket)){const p=products.get(id);base+=p.base*qty;current+=Math.max(1,Math.round(p.base*(e.prices[id]||1)))*qty;}return {base,current,index:current/base*100,weights:basket};}
const dateAt=min=>new Date(Date.UTC(config.startYear,0,1)+min*60000);
export function economicIndicatorsTick(s){const e=s.realEconomy;if(!e||e.at%1440)return;const day=Math.floor((e.at-1)/1440);e.indicators??={lastDay:-1,days:[],months:{},years:{}};const h=e.indicators;if(day<=h.lastDay)return;
 const date=dateAt(e.at-1),month=date.toISOString().slice(0,7),year=month.slice(0,4),b=basketIndex(e);h.lastDay=day;h.days.push({day,date:date.toISOString().slice(0,10),cost:b.current,index:b.index});if(h.days.length>400)h.days.shift();
 const m=h.months[month]??={sum:0,count:0,expected:new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()};m.sum+=b.index;m.count++;m.index=m.sum/m.count;m.complete=m.count===m.expected;
 const y=h.years[year]??={sum:0,count:0,expected:(Date.UTC(date.getUTCFullYear()+1,0,1)-Date.UTC(date.getUTCFullYear(),0,1))/86400000};y.sum+=b.index;y.count++;y.index=y.sum/y.count;y.complete=y.count===y.expected;
 for(const key of Object.keys(h.months).sort().slice(0,-14))delete h.months[key];for(const key of Object.keys(h.years).sort().slice(0,-10))delete h.years[key];
}
export function indicatorReport(s){const e=s.realEconomy;if(!e)return null;const h=e.indicators,now=dateAt(e.at),month=now.toISOString().slice(0,7),year=month.slice(0,4),months=Object.entries(h?.months||{}).filter(([key,m])=>key<month&&m.complete).sort(([a],[b])=>a.localeCompare(b)),years=Object.entries(h?.years||{}).filter(([key,y])=>key<year&&y.complete).sort(([a],[b])=>a.localeCompare(b));
 const prev=months.at(-2),last=months.at(-1),priorYear=years.at(-2),lastYear=years.at(-1);
 const adjacent=prev&&last&&new Date(last[0]+'-01T00:00:00Z').getUTCFullYear()*12+new Date(last[0]+'-01T00:00:00Z').getUTCMonth()-(new Date(prev[0]+'-01T00:00:00Z').getUTCFullYear()*12+new Date(prev[0]+'-01T00:00:00Z').getUTCMonth())===1;
 return {basket:basketIndex(e),monthlyInflation:adjacent?(last[1].index/prev[1].index-1)*100:null,monthlyPeriods:adjacent?[prev[0],last[0]]:null,annualInflation:priorYear&&lastYear&&Number(lastYear[0])-Number(priorYear[0])===1?(lastYear[1].index/priorYear[1].index-1)*100:null,annualPeriods:priorYear&&lastYear?[priorYear[0],lastYear[0]]:null,history:h||null,gdp:null,cityUnemployment:null,method:'Fixed canonical basket; monthly/yearly averages require every daily closing sample and consecutive complete periods.'};
}
