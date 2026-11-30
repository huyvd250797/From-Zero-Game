import {transferMoney,balance,declaredSource} from './economic-ledger.js';
export function ensureEconomicBank(s){const e=s.realEconomy;if(!e||e.bankMapped)return;
 const custody=(s.banking?.deposits||[]).reduce((n,d)=>n+d.principal,0);
 e.accounts.BANK={id:'BANK',kind:'bank',balance:custody};e.bankMapped=true;
 const capital=Math.min(500000000,balance(s,'EXTERNAL')||0);if(capital)transferMoney(s,'EXTERNAL','BANK',capital,'bank-capital',1,'BANK_OPENING_CAPITAL');
}
export function bankMoney(s,from,to,amount,category,change){if(!s.realEconomy)return change(from==='PLAYER'||from==='PLAYER_ACCOUNT'?-amount:amount);
 ensureEconomicBank(s);if(category==='LOAN_DRAW'&&balance(s,'BANK')-(s.banking?.deposits||[]).reduce((n,d)=>n+d.principal,0)<amount)return false;return transferMoney(s,from,to,amount,'bank-operations',s.realEconomy.nextTransaction,category,change);
}

export function settleSavingsProvider(s,deposit,amount){if(!s.realEconomy||!amount)return true;ensureEconomicBank(s);const e=s.realEconomy,missing=Math.max(0,amount-balance(s,'EXTERNAL'));if(missing&&!declaredSource(s,'EXTERNAL',missing,'savings-provider-source',e.nextTransaction,'OUTSIDE_SAVINGS_CONTRACT_RETURN'))return false;return transferMoney(s,'EXTERNAL','BANK',amount,'bank-operations',e.nextTransaction,'SAVINGS_PROVIDER_YIELD',null,{relatedDepositId:deposit.id});}
