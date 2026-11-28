import {PREMIUM_SEDANS} from './premium-sedan-design.js';
import {PREMIUM_SUVS} from './premium-suv-design.js';
// Original, individually authored coachwork. Reference generations: City RS 2023,
// Civic RS 2022, K3/K5 2022, Vios 2023, Fortuner 2021, VF6/7/8 first generation.
// Normalized longitudinal stations: [z, half-width multiplier, belt height, hood/deck crown].
// Facia polygons: [x (fraction of full width), y (world units)]. Mirrored where noted.
const D={
VEH_CITY:{body:[[-.5,.88,.53,.56],[-.43,.99,.59,.63],[-.32,1,.61,.65],[0,1,.61,.65],[.31,.99,.57,.62],[.44,.96,.53,.58],[.5,.84,.47,.54]],roof:[[-.31,.84,.64],[-.23,.76,.86],[-.14,.69,1.01],[.05,.69,1.01],[.13,.74,.91],[.24,.85,.61]],head:[[.18,.49],[.44,.55],[.47,.50],[.42,.45],[.19,.46]],tail:[[.18,.54],[.46,.59],[.47,.51],[.35,.48],[.19,.50]],grille:[[ -.20,.53],[.20,.53],[.24,.45],[.15,.39],[-.15,.39],[-.24,.45]],lower:[[-.33,.34],[.33,.34],[.27,.24],[-.27,.24]],style:'city',rim:5},
VEH_CIVIC:{body:[[-.5,.90,.50,.55],[-.44,.99,.57,.61],[-.32,1,.59,.63],[0,1,.57,.61],[.28,.99,.56,.61],[.44,.97,.53,.57],[.5,.89,.49,.53]],roof:[[-.40,.83,.61],[-.31,.77,.74],[-.22,.72,.89],[-.10,.70,.96],[.07,.70,.96],[.19,.83,.60]],head:[[.15,.52],[.46,.55],[.47,.49],[.15,.48]],tail:[[.13,.51],[.46,.58],[.47,.49],[.34,.44],[.25,.45],[.29,.49]],grille:[[-.21,.53],[.21,.53],[.21,.46],[-.21,.46]],lower:[[-.37,.36],[.37,.36],[.31,.24],[-.31,.24]],style:'civic',rim:10},
VEH_K3:{body:[[-.5,.86,.51,.56],[-.42,1,.57,.64],[-.32,1,.59,.65],[0,.99,.61,.65],[.30,1,.58,.63],[.43,.96,.52,.58],[.5,.87,.48,.54]],roof:[[-.34,.85,.64],[-.24,.77,.83],[-.13,.71,1.00],[.07,.71,1.00],[.14,.75,.90],[.22,.84,.63]],head:[[.17,.52],[.44,.58],[.47,.52],[.39,.46],[.18,.47]],tail:[[.06,.54],[.45,.57],[.47,.51],[.37,.47],[.06,.50]],grille:[[-.23,.53],[-.12,.56],[0,.52],[.12,.56],[.23,.53],[.18,.44],[0,.46],[-.18,.44]],lower:[[-.32,.35],[.32,.35],[.24,.24],[-.24,.24]],style:'k3',rim:5},
VEH_K5:{body:[[-.5,.91,.51,.58],[-.44,1,.58,.65],[-.32,1,.59,.65],[0,1,.58,.63],[.30,1,.56,.62],[.44,.97,.52,.58],[.5,.89,.47,.54]],roof:[[-.43,.83,.65],[-.31,.79,.76],[-.20,.74,.91],[-.06,.72,.99],[.06,.72,.99],[.17,.85,.62]],head:[[.18,.51],[.45,.56],[.47,.50],[.35,.47],[.19,.47]],tail:[[.02,.52],[.44,.57],[.47,.52],[.39,.46],[.02,.48]],grille:[[-.34,.53],[-.15,.55],[0,.51],[.15,.55],[.34,.53],[.28,.43],[-.28,.43]],lower:[[-.34,.35],[.34,.35],[.30,.23],[-.30,.23]],style:'k5',rim:8},
VEH_VIOS:{body:[[-.5,.84,.53,.58],[-.43,.96,.60,.66],[-.32,1,.62,.67],[0,1,.61,.65],[.30,.99,.57,.61],[.44,.92,.49,.55],[.5,.80,.43,.51]],roof:[[-.30,.84,.66],[-.21,.77,.87],[-.12,.70,1.03],[.09,.70,1.03],[.17,.76,.91],[.26,.86,.61]],head:[[.12,.49],[.44,.56],[.46,.50],[.34,.45],[.18,.45]],tail:[[.16,.55],[.44,.60],[.47,.53],[.35,.49],[.18,.51]],grille:[[-.10,.50],[.10,.50],[.16,.45],[-.16,.45]],lower:[[-.29,.44],[.29,.44],[.40,.26],[.31,.22],[-.31,.22],[-.40,.26]],style:'vios',rim:5},
VEH_FORTUNER:{body:[[-.5,.93,.85,.90],[-.43,1,.88,.93],[-.32,1,.88,.92],[0,1,.84,.89],[.29,1,.79,.84],[.44,.98,.75,.81],[.5,.90,.68,.76]],roof:[[-.47,.89,.91],[-.39,.80,1.30],[-.30,.77,1.39],[.03,.77,1.39],[.12,.82,1.27],[.25,.90,.83]],head:[[.17,.69],[.44,.75],[.47,.68],[.37,.63],[.18,.64]],tail:[[.16,.77],[.46,.87],[.47,.78],[.38,.73],[.19,.73]],grille:[[-.24,.73],[.24,.73],[.30,.49],[.19,.40],[-.19,.40],[-.30,.49]],lower:[[-.28,.34],[.28,.34],[.23,.25],[-.23,.25]],style:'fortuner',rim:6},
VEH_VF6:{body:[[-.5,.85,.69,.74],[-.43,.98,.74,.80],[-.32,1,.77,.82],[0,1,.76,.80],[.30,1,.67,.72],[.44,.95,.60,.67],[.5,.84,.53,.62]],roof:[[-.44,.83,.76],[-.33,.77,1.10],[-.22,.72,1.17],[.06,.72,1.17],[.15,.77,1.03],[.26,.85,.71]],head:[[.30,.52],[.44,.56],[.45,.40],[.32,.38]],tail:[[.16,.67],[.45,.73],[.47,.65],[.36,.60],[.19,.62]],grille:[],lower:[[-.22,.36],[.22,.36],[.30,.26],[-.30,.26]],style:'vf6',rim:5},
VEH_VF7:{body:[[-.5,.91,.70,.77],[-.43,1,.76,.81],[-.32,1,.77,.82],[0,1,.75,.81],[.30,1,.68,.74],[.44,.98,.63,.70],[.5,.88,.56,.65]],roof:[[-.46,.85,.77],[-.35,.77,.94],[-.23,.74,1.06],[-.11,.72,1.14],[.05,.71,1.14],[.23,.85,.74]],head:[[.25,.57],[.44,.61],[.47,.42],[.39,.34],[.30,.44]],tail:[[.03,.69],[.46,.76],[.47,.68],[.34,.64],[.03,.65]],grille:[],lower:[[-.20,.43],[.20,.43],[.35,.25],[-.35,.25]],style:'vf7',rim:5},
VEH_VF8:{body:[[-.5,.91,.78,.84],[-.43,1,.83,.88],[-.32,1,.83,.87],[0,1,.81,.86],[.29,1,.74,.80],[.44,.98,.68,.76],[.5,.88,.61,.70]],roof:[[-.45,.88,.84],[-.35,.81,1.17],[-.25,.76,1.31],[.05,.76,1.31],[.14,.81,1.19],[.25,.89,.80]],head:[[.21,.59],[.46,.65],[.45,.53],[.38,.48],[.23,.52]],tail:[[.04,.73],[.45,.80],[.47,.72],[.36,.66],[.04,.69]],grille:[],lower:[[-.30,.39],[.30,.39],[.24,.24],[-.24,.24]],style:'vf8',rim:10}
};
for(const [id,design] of Object.entries({...PREMIUM_SEDANS,...PREMIUM_SUVS}))Object.assign(D[id],design);
export const COACHWORK=Object.freeze(D);
const rgb=s=>{const n=parseInt(s.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
// Explicit polygons, no shared generic headlamp or grille rectangles.
export function authorCoachwork(m,id,w,d,lod,refined=false){const p=D[id],suvDesign=PREMIUM_SUVS[id],premium=PREMIUM_SEDANS[id]||suvDesign,near=lod<2,hi=lod===0,suv=id==='VEH_FORTUNER'||id.startsWith('VEH_VF');
 const emit=(role,a,b,c)=>m.add(role,a,b,c),quad=(role,a,b,c,e)=>{emit(role,a,b,c);emit(role,a,c,e)},poly=(role,pts)=>{for(let i=1;i<pts.length-1;i++)emit(role,pts[0],pts[i],pts[i+1]);};
 const interpolate=(rows,i,t,j)=>{const a=rows[i],b=rows[i+1],v=a[j],u=b[j],prev=rows[Math.max(0,i-1)],next=rows[Math.min(rows.length-1,i+2)],span=b[0]-a[0];if(!refined)return v+(u-v)*t;const m0=(u-prev[j])*span/(b[0]-prev[0]),m1=(next[j]-v)*span/(next[0]-a[0]);return Math.max(Math.min(v,u),Math.min(Math.max(v,u),(2*t**3-3*t*t+1)*v+(t**3-2*t*t+t)*m0+(-2*t**3+3*t*t)*u+(t**3-t*t)*m1));};
 const at=z=>{let i=p.body.findIndex(a=>a[0]>=z);if(i===0)return p.body[0];if(i<0)return p.body.at(-1);const a=p.body[i-1],b=p.body[i],t=(z-a[0])/(b[0]-a[0]);return [z,...a.slice(1).map((v,j)=>interpolate(p.body,i-1,t,j+1))];};
 // Wheel arch cutouts in rocker/side surface, not tyres intersecting a solid box.
 const arc=z=>{const x=Math.min(Math.abs((z-.32)*d),Math.abs((z+.32)*d)),r=.34;return x<r?.19+.40*(suvDesign?.arch==='angular'?Math.min(1,1.22*Math.sqrt(1-(x/r)**2)):Math.sqrt(1-(x/r)**2)):.19;};
 let zs=p.body.map(a=>a[0]);if(refined&&near)for(let i=0;i<p.body.length-1;i++)for(let k=1;k<(hi?5:3);k++)zs.push(p.body[i][0]+(p.body[i+1][0]-p.body[i][0])*k/(hi?5:3));for(const c of [-.32,.32])for(let k=0;k<=(refined&&near?(hi?20:12):near?8:4);k++){const n=refined&&near?(hi?20:12):near?8:4;zs.push(c+(.34/d)*Math.cos(Math.PI*k/n));}zs=[...new Set(zs.map(x=>Math.round(x*100000)/100000))].sort((a,b)=>a-b);
 const section=z=>{const [,width,belt,crown]=at(z),x=w*width/2,h=arc(z),bot=Math.min(h,belt-.025),k=suv?.92:.94;
  const hood=z>.19?Math.sin(Math.PI*Math.min(1,(z-.19)/.31)):0;
  const creases=hood*(suv?.021:p.style==='k5'||p.style==='civic'?.016:.010);
  return [[-x*k,bot,z*d],[-x,Math.max(bot,belt-.14),z*d],[-x*.94,belt,z*d],[-x*.73,crown+creases,z*d],
    [0,crown+.018,z*d],[x*.73,crown+creases,z*d],[x*.94,belt,z*d],[x,Math.max(bot,belt-.14),z*d],[x*k,bot,z*d]];};
 const rings=zs.map(z=>{const r=section(z);if(refined&&near){const smooth=[];for(let i=0;i<r.length-1;i++){smooth.push(r[i]);const a=r[i],b=r[i+1],prev=r[Math.max(0,i-1)],next=r[Math.min(r.length-1,i+2)];for(let k=1;k<(hi?3:2);k++){const t=k/(hi?3:2);smooth.push(a.map((v,j)=>Math.max(Math.min(v,b[j]),Math.min(Math.max(v,b[j]),.5*((2*v)+(-prev[j]+b[j])*t+(2*prev[j]-5*v+4*b[j]-next[j])*t*t+(-prev[j]+3*v-3*b[j]+next[j])*t**3)))));}}smooth.push(r.at(-1));return smooth;}return near?r:[r[0],r[2],r[4],r[6],r[8]];});for(let i=0;i<rings.length-1;i++)for(let j=0;j<rings[i].length-1;j++)quad('paint',rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1]);
 for(const i of [0,rings.length-1]){const r=rings[i];poly('paint',r);}
 // Roof and windows are a continuous profiled shell; separate windshield, side glazing and rear glass.
 const roofRows=refined&&near?p.roof.flatMap((row,i)=>i===p.roof.length-1?[row]:Array.from({length:hi?4:2},(_,k)=>{const t=k/(hi?4:2),next=p.roof[i+1];return [row[0]+(next[0]-row[0])*t,interpolate(p.roof,i,t,1),interpolate(p.roof,i,t,2)];})):p.roof;
 const roofs=roofRows.map(([z,width,y])=>{const [,bw,belt]=at(z),xb=w*bw*.43,xt=w*width*.46;return {z:z*d,y,xb,xt,base:belt+.012};});
 const top=(a,s)=>[s*a.xt,a.y,a.z],base=(a,s)=>[s*a.xb,a.base,a.z];
 for(let i=0;i<roofs.length-1;i++){const a=roofs[i],b=roofs[i+1],end=refined&&near?(i<(hi?4:2)||i>=roofs.length-1-(hi?4:2)):i===0||i===roofs.length-2;const crown=(r,t)=>[r.xt*t,r.y+.035*(1-t*t),r.z];const glazed=premium?((a.z+b.z)/2/d<premium.rearGlassEnd||(a.z+b.z)/2/d>premium.windshieldStart):end;const steps=refined&&near?(hi?12:6):near?4:2;for(let k=0;k<steps;k++){const u=-1+2*k/steps,v=-1+2*(k+1)/steps;const panoramic=near&&suvDesign?.roofStyle==='panoramic'&&!glazed&&Math.max(Math.abs(u),Math.abs(v))<=.68&&Math.min(a.y,b.y)>Math.max(...p.roof.map(r=>r[2]))-.08;quad(glazed||panoramic?'glass':'paint',crown(a,u),crown(b,u),crown(b,v),crown(a,v));}for(const side of [-1,1]){if(premium){const edge=(r,t)=>{const lo=base(r,side),up=top(r,side);return lo.map((v,k)=>v+(up[k]-v)*t);};const aZ=a.z/d,bZ=b.z/d;const cuts=[aZ,bZ,...[premium.pillar-.012,premium.pillar+.012,premium.quarter-.010,premium.quarter+.010].filter(z=>z>aZ&&z<bZ)].sort((u,v)=>u-v);const mix=z=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*(z-aZ)/(bZ-aZ)]));for(let j=0;j<cuts.length-1;j++){const l=mix(cuts[j]),r=mix(cuts[j+1]),mid=(cuts[j]+cuts[j+1])/2,post=Math.abs(mid-premium.pillar)<.012||Math.abs(mid-premium.quarter)<.010;if(near){quad('paint',edge(l,0),edge(r,0),edge(r,.09),edge(l,.09));quad(post?'trim':'glass',edge(l,.09),edge(r,.09),edge(r,.91),edge(l,.91));quad('paint',edge(l,.91),edge(r,.91),edge(r,1),edge(l,1));}else quad(post?'trim':'glass',edge(l,0),edge(r,0),edge(r,1),edge(l,1));}}else quad('glass',base(a,side),base(b,side),top(b,side),top(a,side));if(near&&!premium){const z=a.z,zz=b.z;quad('trim',[side*(a.xb+.003),a.base+.01,z],[side*(b.xb+.003),b.base+.01,zz],[side*(b.xb+.003),b.base+.033,zz],[side*(a.xb+.003),a.base+.033,z]);if(refined&&near?(i===(hi?4:2)||i===(hi?8:4)||i===roofs.length-1-(hi?4:2)):(i===2||i===1||i===roofs.length-2))quad('trim',base(a,side),[side*(a.xb+.002),a.base,z+.028],[side*(a.xt+.002),a.y,z+.028],top(a,side));}}}
 // Facias sit on a curved wraparound surface matching the front/rear silhouettes.
 // For the updated SUVs, wrap each fascia vertex onto the actual curved shell cross-section.
 const shellHalfWidth=(z,y)=>{const ring=section(z).slice(4);let max=0;for(let i=0;i<ring.length-1;i++){const a=ring[i],b=ring[i+1];if(y<Math.min(a[1],b[1])-1e-6||y>Math.max(a[1],b[1])+1e-6)continue;const t=Math.abs(a[1]-b[1])<1e-6?1:(y-a[1])/(b[1]-a[1]);max=Math.max(max,a[0]+(b[0]-a[0])*t);}return max;};
 const fasciaPoint=([x,y],sign,layer)=>{
  const xx=x*w;
  for(let i=0;i<=24;i++){
   const z=.5-i*.004;
   if(shellHalfWidth(sign*z,y)>=Math.abs(xx)-.007)return [xx,y,sign*(d*z+.015+layer)];
  }
  return [xx,y,sign*(d*.471+.009+layer)];
 };
 const face=(role,pts,sign,layer=0)=>poly(role,pts.map(pt=>fasciaPoint(pt,sign,layer)));
 const mir=(role,pts,sign,layer=0)=>{for(const side of [-1,1])face(role,pts.map(([x,y])=>[x*side,y]),sign,layer);};
 const line=(role,pts,sign,th=.018,layer=.006)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,e]=pts[i];face(role,[[a,b-th/2],[c,e-th/2],[c,e+th/2],[a,b+th/2]],sign,layer);}};
 if(p.grille.length)face('trim',p.grille,1);face('trim',p.lower,1);
 mir('head',p.head,1,.009);mir('tail',p.tail,-1,.009);
 // Front-end signatures and rear lighting deliberately differ at the same scale and paint colour.
 switch(p.style){
 case 'city': line('trim',[[-.44,.55],[-.17,.53],[.17,.53],[.44,.55]],1,.025);mir('chrome',[[.32,.37],[.46,.41],[.45,.28],[.34,.27]],1,.004);line('trim',[[-.36,.60],[.36,.60]],-1,.022);break;
 case 'civic':line('trim',[[-.40,.52],[.40,.52]],1,.018);mir('trim',[[.37,.36],[.45,.38],[.43,.24],[.38,.25]],1);mir('chrome',[[.23,.49],[.39,.51],[.40,.50],[.23,.475]],1,.016);mir('trim',[[.32,.475],[.42,.49],[.42,.47],[.35,.46]],-1,.014);break;
 case 'k3':for(const s of [-1,1]){line('head',[[s*.19,.49],[s*.30,.49],[s*.42,.535],[s*.45,.50]],1,.015,.016);line('chrome',[[s*.24,.50],[s*.36,.50]],1,.007,.020);}line('tail',[[-.42,.51],[.42,.51]],-1,.012,.016);break;
 case 'k5':for(const s of [-1,1])line('head',[[s*.19,.46],[s*.29,.47],[s*.36,.43],[s*.43,.51],[s*.46,.50]],1,.018,.022);line('tail',[[-.44,.48],[.44,.48]],-1,.018,.016);break;
 case 'vios':line('chrome',[[-.38,.49],[-.16,.43],[.16,.43],[.38,.49]],1,.012,.016);mir('trim',[[.32,.33],[.40,.37],[.40,.25],[.34,.24]],1);break;
 case 'fortuner':for(let i=0;i<4;i++)line('chrome',[[-.24+i*.012,.69-i*.06],[.24-i*.012,.69-i*.06]],1,.022,.010);mir('trim',[[.33,.61],[.46,.63],[.44,.35],[.36,.35]],1);line('chrome',[[-.39,.77],[.39,.77]],-1,.023);break;
 case 'vf6':case 'vf7':case 'vf8':{const h=p.style==='vf6'?.61:p.style==='vf7'?.65:.70,tip=p.style==='vf7'?.085:.065;for(const sign of [-1,1]){const y=sign===1?h:h+.06;const half=sign===1?suvDesign?.signature:suvDesign?.rearSignature;const points=half?[...half,...half.slice(0,-1).reverse().map(([x,y])=>[-x,y])]:[[-.46,y+.025],[-.13,y+.005],[0,y-tip],[.13,y+.005],[.46,y+.025]];line(sign===1?'head':'tail',points,sign,p.style==='vf7'?.014:.020,.018);}if(p.style==='vf6')mir('trim',[[.29,.54],[.46,.59],[.47,.36],[.34,.36]],1,.001);if(p.style==='vf7')mir('trim',[[.25,.61],[.46,.66],[.47,.36],[.37,.32]],1,.001);if(p.style==='vf8')mir('trim',[[.19,.62],[.47,.68],[.45,.47],[.24,.47]],1,.001);break;}}
 if(suvDesign){const bumper=p.style==='fortuner'?[[-.37,.35],[.37,.35],[.32,.23],[-.32,.23]]:p.style==='vf7'?[[-.40,.34],[-.30,.28],[.30,.28],[.40,.34],[.34,.23],[-.34,.23]]:p.style==='vf8'?[[-.34,.34],[.34,.34],[.30,.23],[-.30,.23]]:[[-.27,.33],[.27,.33],[.32,.24],[-.32,.24]];face('trim',bumper,-1,.006);if(near&&p.style==='fortuner')line('chrome',[[-.30,.29],[.30,.29]],-1,.013,.014);}
 if(near&&suvDesign){for(const side of [-1,1]){for(let i=0;i<zs.length-1;i++){const a=section(zs[i]),b=section(zs[i+1]),j=side<0?0:8,k=side<0?1:7;const edge=(r,t)=>r[j].map((v,n)=>v+(r[k][n]-v)*t+(n===0?side*.002:0));quad('trim',edge(a,0),edge(b,0),edge(b,.22),edge(a,.22));}}}
 if(near){for(const side of [-1,1]){ // body side shoulder, wheel arch moulding and handles
 const s=side;if(!premium)for(const z of [-.32,.32])for(let i=0;i<8;i++){const a=Math.PI*i/8,b=Math.PI*(i+1)/8;const f=(r,t)=>{const zz=z+r/d*Math.cos(t),[,width]=at(zz);return [s*w*width*.497,.28+r*Math.sin(t),zz*d]};quad(suv?'trim':'paint',f(.34,a),f(.34,b),f(.365,b),f(.365,a));}
 for(const z of [-.15,.09]){const [,width,belt]=at(z),x=s*w*width*(premium?.493:.481);quad('chrome',[x,belt-.08,z*d-.07],[x,belt-.08,z*d+.07],[x,belt-.06,z*d+.07],[x,belt-.06,z*d-.07]);}
 const mirrorZ=premium?Math.min(.16,premium.windshieldStart+.045):.17,z=mirrorZ*d,x=s*w*(premium?.412:.40),y=at(mirrorZ)[2]+(premium?.028:.09);const t=(u,v,k)=>[x+s*u*(premium?.78:1),y+v,z+k];quad('trim',t(0,0,-.04),t(.12,0,-.02),t(.12,.025,.04),t(0,.025,.03));const a=t(.10,.012,-.055),b=t(.23,.018,-.042),c=t(.24,.075,.015),e=t(.12,.082,.055),A=t(.10,.050,-.065),B=t(.23,.058,-.048);quad('paint',a,b,c,e);quad('paint',A,B,c,e);quad('trim',a,A,e,t(.10,.012,.04));quad('glass',a,b,B,A);
 }if(hi){for(const side of [-1,1])for(const z of [-.17,.09]){const [,width,belt]=at(z),x=side*w*width*(premium?.496:.48);quad('trim',[x,belt-.02,z*d],[x,belt-.02,z*d+.008],[x,.24,z*d+.008],[x,.24,z*d]);}}}
 // Lamp lenses wrap into the front/rear fenders; visible also from the game overhead camera.
 for(const sign of [-1,1])for(const side of [-1,1]){const pts=sign===1?p.head:p.tail;const hiY=Math.max(...pts.map(q=>q[1])),loY=Math.min(...pts.map(q=>q[1]));const outer=Math.max(...pts.map(q=>q[0]));const q=at(sign*.44),x0=w*q[1]*.5;const edgeX=side*w*outer,z=suvDesign?fasciaPoint([side*outer,(hiY+loY)/2],sign,.009)[2]:sign*(d*.5+.015);const zz=sign*d*.435;const sideY=Math.min(q[2]-.008,hiY-.012);quad(sign===1?'head':'tail',[edgeX,loY+.01,z],[edgeX,hiY-.008,z],[side*(x0+.006),sideY,zz],[side*(x0+.008),sideY-Math.max(.035,(hiY-loY)*.56),zz]);}
 if(near){for(const sign of [-1,1]){const y=sign===1?.27:.26;mir('trim',[[.33,y+.025],[.44,y+.025],[.43,y-.025],[.35,y-.025]],sign,.006);}if(suv&&(!suvDesign||suvDesign.roofStyle==='rails')){for(const side of [-1,1]){const rr=roofs.slice(1,-1);for(let i=0;i<rr.length-1;i++){const a=rr[i],b=rr[i+1];quad('trim',[side*a.xt*.84,a.y+.044,a.z],[side*b.xt*.84,b.y+.044,b.z],[side*b.xt*.72,b.y+.044,b.z],[side*a.xt*.72,a.y+.044,a.z]);}}}}
 if(refined&&near){
 // Model-specific fascia inserts, separate lens strips and dark gaps; no brand badge copied.
 const lines={city:3,civic:2,k3:4,k5:5,vios:6,fortuner:5,vf6:2,vf7:3,vf8:4}[p.style];
 const xmin=Math.min(...p.lower.map(a=>a[0])),xmax=Math.max(...p.lower.map(a=>a[0])),ymin=Math.min(...p.lower.map(a=>a[1])),ymax=Math.max(...p.lower.map(a=>a[1]));
 for(let i=1;i<=lines;i++){const y=ymin+(ymax-ymin)*i/(lines+1),span=(xmax-xmin)*((premium?.60:.65)+.10*i/lines)/2;line(premium?'trim':'chrome',[[-span,y],[span,y]],1,.007,.012);}
 for(const side of [-1,1]){const [hx,hy]=p.head.reduce((a,b)=>[a[0]+b[0]/p.head.length,a[1]+b[1]/p.head.length],[0,0]);const span=p.style==='vf6'?.035:p.style==='vf7'?.05:.075;line('chrome',[[side*(hx-span),hy+.009],[side*(hx+span),hy+.009]],1,.007,.016);
 const [tx,ty]=p.tail.reduce((a,b)=>[a[0]+b[0]/p.tail.length,a[1]+b[1]/p.tail.length],[0,0]);line('trim',[[side*(tx-.055),ty-.012],[side*(tx+.055),ty-.012]],-1,.006,.017);
 // Character line on door shoulder, following the curved belt.
 const zz=[-.21,-.12,0,.12,.20];for(let j=0;j<zz.length-1;j++){const a=at(zz[j]),b=at(zz[j+1]),x=a[1]*w*.49,x2=b[1]*w*.49,dy=p.style==='civic'||p.style==='k5'?.055:.085;quad('trim',[side*x,a[2]-dy,a[0]*d],[side*x2,b[2]-dy,b[0]*d],[side*x2,b[2]-dy-.008,b[0]*d],[side*x,a[2]-dy-.008,a[0]*d]);}
 }
 if(hi&&(p.style==='city'||p.style==='civic'||p.style==='k5')){const z=-d*.445,top=at(-.445)[3]+(premium?.002:.03);quad('paint',[-w*.35,top,z-.09],[w*.35,top,z-.09],[w*.35,top+.025,z+.025],[-w*.35,top+.025,z+.025]);}
 }
 if(refined){
  // Separate lower diffuser and lamp housings around each original sedan/SUV fascia.
  for(const sign of [-1,1]){
   const y=sign===-1?.215:.195,span=suv?.36:.32;
   face('trim',[[-span,y+.055],[span,y+.055],[span*.86,y],[ -span*.86,y]],sign,.003);
   if(near){
    const light=sign===1?p.head:p.tail;
    const surround=light.map(([x,y])=>[x+(x>.32?.008:-.010),y+(y>.5?.010:-.013)]);
    mir('trim',surround,sign,.004);
    const [x,y]=light.reduce((sum,v)=>[sum[0]+v[0]/light.length,sum[1]+v[1]/light.length],[0,0]);
    for(const side of [-1,1])for(let k=0;k<(hi?3:1);k++){
     const cx=side*(x+(k-(hi?1:0))*.039);
     line(sign===1?'head':'tail',[[cx-side*.011,y+.009],[cx+side*.013,y+.012]],sign,.012,.025);
    }
   }
  }
  if(near)for(const side of [-1,1]){
   // Wheel-arch return under the fender gives an actual lip visible from above.
   for(const center of [-.32,.32]){
    const count=hi?16:10;
    const edge=(theta,out)=>{
     const wheelR=.348+out*.024,z=center+wheelR*Math.cos(theta)/d,q=at(z);
     return [side*w*q[1]*(.492-out*.018),Math.min(q[2]-.023,.253+wheelR*.91*Math.sin(theta)),z*d];
    };
    for(let i=0;i<count;i++){
     const a=i*Math.PI/count,b=(i+1)*Math.PI/count;
     quad('trim',edge(a,0),edge(b,0),edge(b,1),edge(a,1));
    }
   }
   // Dark lower glass border follows each windshield profile.
   for(const i of [0,roofs.length-2]){
    const a=roofs[i],b=roofs[i+1],z=i===0?.18:.73;
    const corner=(u,t)=>[side*(a.xt+(b.xt-a.xt)*t)*u,a.y+(b.y-a.y)*t+.039+(1-u*u)*.034,a.z+(b.z-a.z)*t];
    quad('trim',corner(.02,z),corner(.94,z),corner(.94,Math.min(1,z+.075)),corner(.02,Math.min(1,z+.075)));
   }
  }
 }
 // License plate recesses, no fictional brand logo assets.
 for(const s of [-1,1])face('plate',[[-.11,.34],[.11,.34],[.11,.41],[-.11,.41]],s,.021);
}
export function coachworkColor(role,paint,night,braking,lights){if(role==='paint')return paint;if(role==='head')return rgb(lights?night?'#fff4bb':'#cadbe2':'#354047');if(role==='tail')return rgb(lights?braking?'#ff4737':night?'#ff3028':'#a63431':'#493033');return rgb(({glass:'#344f63',trim:'#20282c',chrome:'#b6c3c9',plate:'#e2e7de'})[role]||'#263138');}
