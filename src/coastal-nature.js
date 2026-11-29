const palettes=[
 ['#7e5a39','#64834b','#3e6943'],
 ['#5d5136','#526e40','#35583f'],
 ['#635139','#959b53','#597a46'],
 ['#726348','#71864d','#4d6d43'],
 ['#586049','#7b994e','#4b6a38']
];
export function naturalTree(m,x,z,type,low=false){
 const [bark,light,dark]=palettes[(type-3)%palettes.length];
 const palm=type===3,bamboo=type===7;
 const h=palm?6:bamboo?4.3:4.7;
 const stalks=bamboo?4:1;
 for(let k=0;k<stalks;k++)m.box(x+(k%2)*.38,0,z+Math.floor(k/2)*.26,palm?.32:.27,h+(k%3)*.42,palm?.35:.25,bark);
 if(palm){
  for(let i=0;i<(low?6:9);i++){
   const a=i*2.399963,dx=Math.sin(a),dz=Math.cos(a),length=2.25+(i%3)*.37;
   const p=[x,h+.06,z],q=[x+dx*length*.48,h+.67,z+dz*length*.48];
   const r=[x+dx*length,h-1+(i%3)*.22,z+dz*length];
   m.tri(p,q,[q[0]-dz*.5,q[1]-.15,q[2]+dx*.5],[.29,.44,.19]);
   m.tri(q,r,[q[0]+dz*.48,q[1]-.16,q[2]-dx*.48],[.23,.37,.18]);
   m.tri(r,p,[q[0]-dz*.5,q[1]-.15,q[2]+dx*.5],[.34,.48,.22]);
  }
  return;
 }
 for(let i=0;i<(low?5:9);i++){
  const a=i*2.399963,dx=Math.sin(a),dz=Math.cos(a),radius=bamboo?.74:1.3+(i%3)*.22;
  const px=x+dx*(bamboo?.63:1.17),pz=z+dz*(bamboo?.63:1.22),base=h+(i%3)*.4-.65;
  m.tri([x,2.45,z],[px,base,pz],[x+.19,3,z+.17],[.36,.27,.17]);
  m.cone(px,base-.38,pz,radius,1.45, i%2?dark:light,low?5:8);
  if(!low)m.cone(px,base+.17,pz,radius*.76,1.45,light,7);
 }
}
