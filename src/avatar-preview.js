import {avatarTriangles,MODES} from './avatar.js';

export function paintAvatar(canvas, appearance, age, mode='idle', phase=0, yaw=-.35, portrait=false) {
  const g=canvas.getContext('2d');
  if(!g)return;
  const w=canvas.width,h=canvas.height, scale=h/(portrait?.53:2.28), cs=Math.cos(yaw),sn=Math.sin(yaw);
  const action=portrait?'idle':MODES.includes(mode)?mode:'idle';
  const mesh=avatarTriangles(appearance,age,{mode:action,phase,distanceGait:true,
    speed:action==='run'?4:1.4,blend:1,idleTime:phase/2.4,
    vehiclePoseId:action==='ride'?'VEH_BIKE':null},false);
  const faces=[], elevation=portrait?1.765:0;
  g.clearRect(0,0,w,h);
  const backdrop=g.createRadialGradient(w*.41,h*.32,0,w*.5,h*.48,h*.78);
  backdrop.addColorStop(0,'#47605d');
  backdrop.addColorStop(1,'#172927');
  g.fillStyle=backdrop;g.fillRect(0,0,w,h);
  if(!portrait){
    g.fillStyle='#0005';g.beginPath();
    g.ellipse(w/2,h*.91,scale*.31,scale*.078,0,0,Math.PI*2);g.fill();
  }
  for(let i=0;i<mesh.length;i+=18){
    const points=[];
    for(let j=0;j<18;j+=6){
      const x=mesh[i+j], y=mesh[i+j+1]-elevation, z=mesh[i+j+2];
      points.push([x*cs+z*sn,y,-x*sn+z*cs]);
    }
    const [a,b,c]=points,u=b.map((v,k)=>v-a[k]),v=c.map((value,k)=>value-a[k]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const light=Math.max(0,(normal[0]*-.40+normal[1]*.71+normal[2]*.58)/(Math.hypot(...normal)||1));
    const shade=.69+.32*light;
    const projected=points.map(([x,y,z])=>[w/2+x*scale,h*(portrait?.48:.90)-(y+z*.12)*scale]);
    if(projected.every(p=>p[1]>h||p[1]<0))continue;
    faces.push({points:projected,modelPoints:points,normal,channels:[mesh[i+3],mesh[i+4],mesh[i+5]],depth:points.reduce((sum,p)=>sum+p[2]+p[1]*.12,0),
      color:`rgb(${[3,4,5].map(k=>Math.round(Math.min(1,mesh[i+k]*shade)*255)).join(' ')})`});
  }
  if(portrait&&g.getImageData&&g.putImageData){shadePortrait(g,w,h,faces);return;}
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {points,color} of faces){
    g.fillStyle=color;g.strokeStyle=color;g.lineWidth=.55;
    g.beginPath();g.moveTo(...points[0]);g.lineTo(...points[1]);g.lineTo(...points[2]);g.closePath();g.fill();g.stroke();
  }
}

// Interpolate normals and depth in the close-up so the preview agrees with the smooth 3D mesh.
function shadePortrait(g,w,h,faces){
  const normals=new Map();
  for(const face of faces){
    face.vertices=face.modelPoints.map(p=>{
      const key=p.map(v=>Math.round(v*20000)).join(',');
      let n=normals.get(key);
      if(!n){n=[0,0,0];normals.set(key,n);}
      const size=Math.hypot(...face.normal)||1;
      for(let i=0;i<3;i++)n[i]+=face.normal[i]/size;
      return n;
    });
  }
  const image=g.getImageData(0,0,w,h),depth=new Float32Array(w*h).fill(-Infinity);
  for(const {points,modelPoints,vertices,channels} of faces){
    const [[ax,ay],[bx,by],[cx,cy]]=points;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<1e-5)continue;
    const firstX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),lastX=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
    const firstY=Math.max(0,Math.floor(Math.min(ay,by,cy))),lastY=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
    const brightness=vertices.map(n=>.72+.37*Math.max(0,(-.43*n[0]+.66*n[1]+.62*n[2])/(Math.hypot(...n)||1)));
    const z=modelPoints.map(p=>p[2]+p[1]*.12);
    for(let y=firstY;y<=lastY;y++)for(let x=firstX;x<=lastX;x++){
      const a=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det;
      const b=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det;
      const c=1-a-b;
      if(a<0||b<0||c<0)continue;
      const p=y*w+x, d=z[0]*a+z[1]*b+z[2]*c;
      if(d<depth[p])continue;
      depth[p]=d;
      const light=brightness[0]*a+brightness[1]*b+brightness[2]*c;
      for(let i=0;i<3;i++)image.data[p*4+i]=Math.round(channels[i]*light*255);
    }
  }
  g.putImageData(image,0,0);
}
