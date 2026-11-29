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
      mesh.quad(rings[j-1][k],rings[j-1][next],rings[j][next],rings[j][k],col);
    }
    const rear=rings[0],front=rings.at(-1);
    for(let i=1;i<front.length-1;i++){
      mesh.tri(rear[0],rear[i+1],rear[i],col);
      mesh.tri(front[0],front[i],front[i+1],col);
    }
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

// Nested contours use shared vertices at the seams. Each ring has its own
// material and each optical face sits in front of the body and its bracket.
export function lampModule(mesh, {x,y,z,width,height,sign=1,active=false,color,kind='head',lod=0}) {
  const contour=(w,h,depth)=>{
    const corners=lod===2?[[-1,-1],[1,-1],[1,1],[-1,1]]
      :[[-.75,-1],[.75,-1],[1,-.57],[1,.57],[.75,1],[-.75,1],[-1,.57],[-1,-.57]];
    return corners.map(([u,v])=>[x+u*w/2,y+v*h/2,z+sign*depth]);
  };
  const face=(role,tint,...p)=>panel(mesh,role,tint,...(sign<0?p.reverse():p));
  const rim=contour(width,height,0), inset=contour(width*.85,height*.69,.012);
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    face('trim','#19232b',rim[i],rim[j],inset[j],inset[i]);
  }
  face(active?'emissive':'lamp',color,...inset);
  if(lod===2)return;
  const railZ=z+sign*.013;
  const railY=y-height*.185;
  face('trim',kind==='tail'?'#592432':'#53636d',
    [x-width*.365,railY,railZ],[x+width*.365,railY,railZ],
    [x+width*.345,railY+height*.075,railZ],[x-width*.345,railY+height*.075,railZ]);
  if(lod===0&&kind==='head'){
    const y0=y+height*.062;
    for(const u of [-.21,.21]){
      const cx=x+width*u;
      face(active?'emissive':'chrome',active?'#fff5d4':'#c5dce4',
        [cx-width*.071,y0-height*.106,railZ],[cx+width*.071,y0-height*.106,railZ],
        [cx+width*.056,y0+height*.102,railZ],[cx-width*.056,y0+height*.102,railZ]);
    }
  }
}
