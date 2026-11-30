// Reuse unused inland tourism landmark footprints; never replace beaches or residences.
export const HOTELS=Object.freeze([
 {id:'SITE_REG_2_0_0',name:'Vịnh Ngọc Garden Resort',type:'Resort',height:8,style:'house',rooms:[['Villa',4,1200000,3],['Deluxe',2,650000,5]],attraction:'SITE_REG_2_1_0',gateway:'SITE_REG_2_0_1'},
 {id:'SITE_REG_5_0_0',name:'An Lạc Ocean Hotel',type:'Khách sạn',height:18,style:'office',rooms:[['Standard',2,350000,8],['Family',4,650000,4]],attraction:'SITE_REG_5_1_0',gateway:'SITE_REG_5_0_1'},
 {id:'SITE_REG_8_0_0',name:'Green Garden Homestay',type:'Homestay',height:5,style:'house',rooms:[['Standard',2,180000,6],['Family',4,320000,2]],attraction:'SITE_REG_5_4_0',gateway:'SITE_REG_8_0_1'}
]);
export const hotelById=id=>HOTELS.find(h=>h.id===id);
export const hotelRooms=h=>h.rooms.flatMap(([type,capacity,price,count],i)=>Array.from({length:count},(_,j)=>({id:`${h.id}:${i}:${j}`,type,capacity,price})));
