import {STATIONS,stationWalk} from './underground-layout.js';
export const spaces=STATIONS.flatMap(s=>[
 {id:s.id+':B1',station:s.id,floor:'B1',minX:s.x-9,maxX:s.x+9,minZ:s.z-10,maxZ:s.z+10,minY:-6,maxY:-2,surfaceY:-5},
 {id:s.id+':B2',station:s.id,floor:'B2',minX:s.x-9,maxX:s.x+9,minZ:s.z-10,maxZ:s.z+10,minY:-12.5,maxY:-8,surfaceY:-11.1}
]);
export const spaceById=id=>spaces.find(s=>s.id===id)??null;
export const spacesAt=p=>spaces.filter(s=>p.x>=s.minX&&p.x<=s.maxX&&p.z>=s.minZ&&p.z<=s.maxZ&&p.y>=s.minY&&p.y<=s.maxY);
export const connectors=STATIONS.map(s=>({id:s.id+':stairs',from:'surface',to:s.id+':B2',path:stationWalk(s,1),mode:'stairs'}));
export const heightOverlaps=(a,b)=>a.minY<b.maxY&&b.minY<a.maxY;
