// Optional gameplay catalog. Does not mutate frozen Properties or World master data.
export const districtHomes=Object.freeze([
 {id:'PROP_RIVER_GARDEN',name:'Căn hộ Vườn Sông',building:'lot_188_124',capacity:2,rentMonthly:3500000,price:0,maintenanceMonthly:150000,utilitiesMonthly:400000},
 {id:'PROP_LOTUS_EAST',name:'Căn hộ Tháp Sen Đông',building:'gac_320_32_b',capacity:4,rentMonthly:7000000,price:0,maintenanceMonthly:300000,utilitiesMonthly:700000},
 {id:'PROP_BLUE_QUAY',name:'Căn hộ Bến Xanh',building:'gac_256_96_a',capacity:4,rentMonthly:5000000,price:0,maintenanceMonthly:200000,utilitiesMonthly:500000}
].map(Object.freeze));
