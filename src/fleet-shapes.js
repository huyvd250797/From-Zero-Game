import {rgb,withSurface} from './vehicle-design.js';

// Longitudinal stations: [Z, half width, sill, roof, corner radius].
export function roundedShell(mesh, stations, role, color, lod) {
  const segments=lod===2?1:lod===1?2:3;
  const rings=stations.map(([z,width,sill,top,radius])=>{
    const r=Math.min(radius,width,(top-sill)/2);
    const corners=[[width-r,top-r,0],[-width+r,top-r,90],[-width+r,sill+r,180],[width-r,sill+r,270]];
    return corners.flatMap(([x,y,start])=>Array.from({length:segments+1},(_,i)=>{
      const angle=(start+90*i/segments)*Math.PI/180;
      return [x+r*Math.cos(angle),y+r*Math.sin(angle),z];
    }));
  });
  const col=rgb(color);
  withSurface(mesh,role,()=>{
    for(let j=1;j<rings.length;j++)for(let k=0;k<rings[j].length;k++){
      const next=(k+1)%rings[j].length;
      mesh.quad(rings[j-1][k],rings[j][k],rings[j][next],rings[j-1][next],col);
    }
    for(const ring of [rings[0],rings.at(-1)])for(let i=1;i<ring.length-1;i++)mesh.tri(ring[0],ring[i],ring[i+1],col);
  });
}

export function panel(mesh, role, color, ...points) {
  const col=rgb(color);
  withSurface(mesh,role,()=>{
    for(let i=1;i<points.length-1;i++)mesh.tri(points[0],points[i],points[i+1],col);
  });
}

export function detailBox(mesh,role,x,y,z,w,h,d,color) {
  withSurface(mesh,role,()=>mesh.box(x,y,z,w,h,d,color));
}

export function tube(mesh, start, end, r0, r1, role, color, lod) {
  const d=end.map((v,i)=>v-start[i]), length=Math.hypot(...d);
  if(length<.0001)return;
  const a=d.map(v=>v/length), ref=Math.abs(a[1])>.85?[1,0,0]:[0,1,0];
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const u=cross(a,ref), size=Math.hypot(...u), v=cross(a,u);
  const count=lod===0?12:lod===1?8:5;
  const sample=(p,r,j)=>p.map((k,i)=>k+(u[i]*Math.cos(j*2*Math.PI/count)+v[i]*Math.sin(j*2*Math.PI/count))*r/size);
  const col=rgb(color);
  withSurface(mesh,role,()=>{
    for(let i=0;i<count;i++){
      const p=sample(start,r0,i),q=sample(start,r0,i+1),s=sample(end,r1,i+1),t=sample(end,r1,i);
      mesh.quad(p,t,s,q,col);
      if(i>=1&&i<count-1){mesh.tri(sample(start,r0,0),p,q,col);mesh.tri(sample(end,r1,0),s,t,col);}
    }
  });
}
