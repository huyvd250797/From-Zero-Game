import {catalogs} from './master-data.js';
const goods=[...catalogs.Food_Drinks,...catalogs.Items];
// Explicit gameplay conversion; canonical IDs and base prices are untouched.
export const extensions=[
 {id:'EC_SEED',name:'Giống lúa',unit:'gói',grams:100,base:2000,expiry:0},
 {id:'EC_PADDY',name:'Lúa thu hoạch',unit:'kg',grams:1000,base:7000,expiry:10080},
 {id:'EC_BRAN',name:'Phụ phẩm xay xát',unit:'kg',grams:1000,base:2000,expiry:10080},
 {id:'EC_RESIN',name:'Nguyên liệu hàng tiêu dùng',unit:'kg',grams:1000,base:5000,expiry:0},
 {id:'EC_CRUDE',name:'Nguyên liệu nhiên liệu (game)',unit:'lít',grams:1000,base:10000,expiry:0},
 {id:'EC_FUEL',name:'Nhiên liệu',unit:'mL',grams:1,base:20,expiry:0},
 {id:'EC_CASE',name:'Kiện hàng nhập cảng',unit:'kiện',grams:20000,base:40000,expiry:0}
];
export const products=new Map([...goods.map(g=>({id:g.id,name:g.name,base:g.price,unit:g.id==='ITM_RICE'?'phần 250 g':'đơn vị gameplay',grams:g.id==='ITM_RICE'?250:500,expiry:g.id.startsWith('FOOD_')||['ITM_FISH','ITM_CHICKEN','ITM_PORK','ITM_BEEF','ITM_TOFU','ITM_VEG','ITM_TOMATO'].includes(g.id)?2880:g.id==='ITM_EGG'?4320:0})),...extensions,...catalogs.Business_Products.map(p=>({id:p.id,name:p.name,base:p.salePrice,grams:p.id==='PRD_SOFT'?0:500,unit:p.id==='PRD_SOFT'?'gói công cụ/phần mềm':'đơn vị kinh doanh',expiry:0}))].map(p=>[p.id,p]));
export const recipes=[
 {id:'FARM_RICE',site:'south_farm',owner:'FARM',minutes:180,input:{EC_SEED:1},output:{EC_PADDY:10},biological:true},
 {id:'MILL',site:'new_factory',owner:'FACTORY',minutes:60,input:{EC_PADDY:10},output:{ITM_RICE:32,EC_BRAN:2}},
 {id:'UNPACK_IMPORT',site:'new_factory',owner:'FACTORY',minutes:30,input:{EC_CASE:1},output:{EC_RESIN:20}},
 {id:'CONSUMER',site:'new_factory',owner:'FACTORY',minutes:75,input:{EC_RESIN:1},output:{ITM_WIPES:2}},
 {id:'FUEL',site:'new_factory',owner:'FACTORY',minutes:90,input:{EC_CRUDE:20},output:{EC_FUEL:18000},lossGrams:2000}
];
