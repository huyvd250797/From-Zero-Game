// Presentation budget only: economic schedules still run for the entire population.
export function budgetResidentActors(rows,renderer,player,mobile=null,eco=false){
 const unique=new Map();for(const n of rows)if(n?.id&&!n.inside)unique.set(n.id,n);
 const limit=mobile?mobile.ambient:eco?12:[12,20,30,40][renderer.quality??1];
 const dist=(n,p)=>Math.hypot(n.pos.x-p.x,n.pos.z-p.z);
 const visible=n=>{const p=renderer.project(n.pos.x,1,n.pos.z);return p.x>=-90&&p.x<=renderer.width+90&&p.y>=-90&&p.y<=renderer.height+90;};
 const priority=[],ordinary=[];for(const n of unique.values()){
  if(!n.pos)continue;if(n.vehicleId||n.metro||n.marineAboard||n.arrivalPending||dist(n,player)<=8){priority.push(n);continue;}
  if(visible(n))ordinary.push(n);
 }
 ordinary.sort((a,b)=>dist(a,renderer.camera)-dist(b,renderer.camera)||a.id.localeCompare(b.id));
 const reserved=priority.filter(n=>!n.vehicleId&&!n.metro&&!n.marineAboard).length;
 return [...priority,...ordinary.slice(0,Math.max(0,limit-reserved))];
}
