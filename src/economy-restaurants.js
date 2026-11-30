import {businessCost,earnMeal,lotCost} from './economic-accounting.js';
import {products} from './economic-catalog.js';
import {catalogs,config} from './master-data.js';
import {places} from './world.js';
import {quantity,consumeStock,issueLot} from './real-economy.js';
import {transferMoney} from './economic-ledger.js';
import {cashChange,itemCount} from './survival-state.js';
import {isOpen} from './life.js';
import {driving} from './transport-state.js';
const recipes=catalogs.Food_Drinks.filter(r=>r.ingredients.length);
const near=(s,id)=>{const p=places.find(p=>p.id===id);return !!p&&!driving(s)&&Math.hypot(s.pos.x-p.door[0],s.pos.z-p.door[1])<=2.5;};
export function restaurantMenu(s,id){const loc=s.realEconomy?.locations[id];if(!loc)return [];return recipes.filter(r=>r.ingredients.every(i=>loc.products?.includes(i))).map(r=>({id:r.id,name:r.name,minutes:r.cookMinutes,price:Math.max(1,r.price,Math.round(r.ingredients.reduce((n,id)=>n+(catalogs.Items.find(p=>p.id===id)?.price||0),0)*1.15)),available:r.ingredients.every(i=>quantity(s,id,i)>=1)}));}
export function orderMeal(s,id,recipeId,expectedId){const e=s.realEconomy,r=recipes.find(r=>r.id===recipeId),menu=restaurantMenu(s,id).find(r=>r.id===recipeId);
 if(!e||!r||!menu?.available||!near(s,id)||!isOpen(id,s.minutes,r.cookMinutes)||expectedId!==(e.nextMeal||1)||(e.meals||[]).filter(m=>!['collected','refunded'].includes(m.state)).length>=16)return false;
 const n=structuredClone(s),en=n.realEconomy,seq=en.nextMeal||1,owner=en.locations[id].owner;
 if(!transferMoney(n,'PLAYER',owner,menu.price,'meal-order',seq,'MEAL_PREPAY',d=>cashChange(n,d,'EXP_FOOD','Đặt món '+r.name)))return false;
 let materialCost=0;for(const ingredient of r.ingredients)if(!consumeStock(n,id,ingredient,1,'used',c=>materialCost+=c))return false;
 en.nextMeal=seq+1;en.meals??=[];en.meals.push({id:seq,place:id,recipe:recipeId,price:menu.price,owner,materialCost,start:s.minutes,due:s.minutes+r.cookMinutes,state:'cooking'});
 if(en.meals.length>64)en.meals=en.meals.filter(m=>!['collected','refunded'].includes(m.state)).concat(en.meals.filter(m=>['collected','refunded'].includes(m.state)).slice(-40));
 Object.assign(s,n);return true;
}
export function restaurantTick(s){const e=s.realEconomy;if(!e)return;for(const m of e.meals||[]){
 if(m.state==='cooking'&&e.at>=m.due){const l=issueLot(s,m.recipe,m.place,1,'RESTAURANT_BATCH_'+m.id,true);if(!l){m.reason='WAIT_STORAGE';continue;}l.costTotal=m.materialCost??l.costTotal;l.reservation='MEAL-'+m.id;m.lotId=l.id;m.state='ready';m.reason=null;}
 if(m.state==='ready'&&!e.lots.some(l=>l.id===m.lotId&&l.qty>0)){m.state='refund_due';}
 if(m.state==='refund_due'&&transferMoney(s,m.owner,'PLAYER',m.price,'meal-refund',e.nextTransaction,'MEAL_REFUND',d=>cashChange(s,d,'INC_TEMP','Hoàn món hết hạn #'+m.id)))m.state='refunded';
 }}
export function collectMeal(s,id){const e=s.realEconomy,m=e?.meals?.find(m=>m.id===id),lot=e?.lots.find(l=>l.id===m?.lotId);if(!m||m.state!=='ready'||!lot?.qty||lot.expiryAt<=s.minutes||!near(s,m.place)||itemCount(s)>=config.inventoryCapacity)return false;
 businessCost(s,m.owner,lotCost(lot,products.get(m.recipe)));earnMeal(s,m.owner,m.price);lot.costTotal=0;lot.qty--;e.book[m.recipe].removed++;s.inventory[m.recipe]=(s.inventory[m.recipe]||0)+1;m.state='collected';m.collectedAt=s.minutes;return true;
}

export function validRestaurants(s){const e=s.realEconomy;if(!e||e.meals===undefined)return true;const ids=new Set();return Array.isArray(e.meals)&&e.meals.length<=64&&Number.isSafeInteger(e.nextMeal)&&e.nextMeal>0&&e.meals.every(m=>{if(!m||!Number.isSafeInteger(m.id)||m.id<1||m.id>=e.nextMeal||ids.has(m.id)||!recipes.some(r=>r.id===m.recipe)||!e.locations[m.place]||!e.accounts[m.owner]||!Number.isSafeInteger(m.price)||m.price<=0||!Number.isSafeInteger(m.start)||m.start>s.minutes||!Number.isSafeInteger(m.due)||m.due<m.start||!['cooking','ready','refund_due','refunded','collected'].includes(m.state))return false;ids.add(m.id);return m.state!=='ready'||e.lots.some(l=>l.id===m.lotId&&l.reservation==='MEAL-'+m.id);});}
