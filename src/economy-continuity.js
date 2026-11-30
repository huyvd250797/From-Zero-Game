import{balance,transferMoney}from'./economic-ledger.js';
// Explicit, finite city working-capital credit. No cash is minted and payroll debt is never erased.
export const CONTINUITY_POLICY=Object.freeze({retailReserve:500000,industrialReserve:2000000,retailCredit:5000000,industrialCredit:15000000,repaymentPercent:5});
export function purchaseCommitments(s,id){return(s.realEconomy?.orders||[]).filter(o=>o.buyer===id&&o.buyer!==o.supplier&&!['settled','cancelled'].includes(o.state)).reduce((n,o)=>n+(o.qty-o.delivered)*o.unit+Math.max(0,(o.freightFee||0)-(o.freightPaid||0)),0);}
export function payrollLiquidity(s,id){const e=s.realEconomy,credit=e.continuity?.credits?.[id];return Math.max(0,(balance(s,id)||0)-purchaseCommitments(s,id));}
export function continuityTick(s){const e=s.realEconomy;if(!e||!e.citizenEconomyInitialized||e.at%30)return;
 const c=e.continuity??={credits:{},day:-1},day=Math.floor(e.at/1440),borrowers=new Set(['FARM','FACTORY',...Object.keys(e.accounts).filter(k=>k.startsWith('SHOP:'))]);
 for(const id of borrowers){const retail=id.startsWith('SHOP:'),reserve=retail?CONTINUITY_POLICY.retailReserve:CONTINUITY_POLICY.industrialReserve,cap=retail?CONTINUITY_POLICY.retailCredit:CONTINUITY_POLICY.industrialCredit;let loan=c.credits[id];
  if(!loan&&balance(s,id)<reserve){const amount=cap;if(!transferMoney(s,'CITY',id,amount,'working-capital',e.nextTransaction,'CITY_WORKING_CAPITAL_LOAN'))continue;loan=c.credits[id]={id,principal:amount,repaid:0,reserve,issuedAt:e.at,lastRepayDay:day};e.events.unshift({at:e.at,kind:'working-capital-loan',borrower:id,amount,source:'CITY',repayPercent:5});e.events.length=Math.min(64,e.events.length);}
  if(loan&&loan.lastRepayDay<day){const due=Math.min(loan.principal-loan.repaid,Math.floor(Math.max(0,balance(s,id)-Math.max(reserve,purchaseCommitments(s,id)))*CONTINUITY_POLICY.repaymentPercent/100));if(due&&transferMoney(s,id,'CITY',due,'working-capital-repayment',e.nextTransaction,'CITY_CREDIT_REPAYMENT'))loan.repaid+=due;loan.lastRepayDay=day;}
 }
 c.day=day;
}
export function continuityIssues(s){const c=s.realEconomy?.continuity;if(!c)return[];const issues=[];for(const [id,l]of Object.entries(c.credits)){if(id!==l.id||!s.realEconomy.accounts[id]||![l.principal,l.repaid,l.reserve,l.issuedAt,l.lastRepayDay].every(n=>Number.isSafeInteger(n)&&n>=0)||l.repaid>l.principal)issues.push('invalid-working-capital:'+id);}return issues;}
