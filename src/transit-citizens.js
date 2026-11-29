// Borrow existing citizens; no generated passenger identities. One current owner across M1/M2.
let current=null;
export function bindTransitCitizens(state){current=state;}
export function transitCitizen(id){
 for(const m of [current?.metro,current?.underground]){
  const n=[m?.npc,...(m?.npcs||[])].find(n=>n?.id===id);if(!n)continue;
  const j=n.journey;
  return {id,inside:true,place:n.stage==='working'?n.workId:n.stage==='home'?n.homeId:null,
   transit:true,status:j?.stage||n.stage,cash:n.cash,transportSpent:n.transportSpent||0};
 }
 return null;
}
