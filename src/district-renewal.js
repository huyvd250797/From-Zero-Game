// Optional world extension. Original IDs, footprints and canonical master data stay intact.
export const renewalPlan=[
 ['gac_224_32_b','Chợ Vườn Sông','market','retail',6],
 ['gac_352_32_b','Siêu thị Đông An','shop','retail',6],
 ['gac_224_96_b','Café Bờ Đông','cafe','retail',5],
 ['lot_188_124','Chung cư Vườn Sông',null,'tower',20],
 ['gac_320_32_b','Tháp Sen Đông',null,'tower',36],
 ['gac_256_96_a','Căn hộ Bến Xanh',null,'tower',18]
];
export const newParkingIds=['gac_320_64_b','gac_288_96_a','gac_288_96_b','gac_320_96_a','gac_320_96_b','gac_352_96_a','gac_352_96_b','gac_288_128_b','gac_224_224_b','gac_288_224_b','gac_352_224_b','gac_224_288_b'];
export function renewDistrict(sites,canonical){
 for(const [i,id]of newParkingIds.entries()){const b=sites.find(b=>b.id===id);if(!b||b.interactive)continue;Object.assign(b,{h:0,style:'parking',name:'Bãi đỗ Bờ Đông '+(i+1),parkingType:'mixed',renewalParking:true});}
 for(const [id,name,alias,style,h]of renewalPlan){const b=sites.find(b=>b.id===id);if(!b||b.interactive)continue;
  const candidates=[[b.x,b.z+b.d/2+1.3],[b.x,b.z-b.d/2-1.3],[b.x+b.w/2+1.3,b.z],[b.x-b.w/2-1.3,b.z]];
  const clear=([x,z])=>!sites.some(a=>a!==b&&a.h>0&&Math.abs(a.x-x)<a.w/2+.7&&Math.abs(a.z-z)<a.d/2+.7);
  const door=candidates.map(p=>p.map(Math.round)).find(clear);if(!door)continue;
  Object.assign(b,{name,style,h,interactive:true,door,serviceAlias:alias,renewal:true,hours:[0,1440],icon:alias?'▣':'⌂',capacity:24});
 }
}
