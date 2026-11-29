export function lampLayout(profile, sign) {
  const electric=profile.style.startsWith('vf');
  const tall=profile.style==='vf6'||profile.style==='vf7';
  return {
    sill:.188,
    low:electric?(sign===1?.50:.62):.67,
    rise:electric&&sign===-1?.17:sign===1&&tall?.31:.235,
    centerX:.303,
    lensOffset:.033
  };
}
// The bumper parts share a forward-facing mounting plane. Depth is explicit and
// never inferred from independent intersections against curved body triangles.
export function authorFascia(add, profile, width, length, front, rear, lod) {
  const electric=profile.style.startsWith('vf');
  const suv=electric||profile.style==='fortuner';
  const ring=(role, outer, inner, issue)=>{
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      issue(role,outer[i],outer[j],inner[j]);
      issue(role,outer[i],inner[j],inner[i]);
    }
  };
  const hull=points=>{
    const sorted=[...points].sort(([a,b],[x,y])=>a-x||b-y);
    const stack=rows=>{
      const out=[];
      for(const p of rows){
        while(out.length>1){
          const a=out.at(-2),b=out.at(-1);
          if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-8)break;
          out.pop();
        }
        out.push(p);
      }
      return out.slice(0,-1);
    };
    return [...stack(sorted),...stack(sorted.reverse())];
  };
  const inset=(points,sx,sy)=>{
    const x=points.reduce((s,p)=>s+p[0],0)/points.length;
    const y=points.reduce((s,p)=>s+p[1],0)/points.length;
    return points.map(([a,b])=>[x+sx*(a-x),y+sy*(b-y)]);
  };
  const rect=(x,y,w,h,cut=.10)=>lod===2?[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]:[
    [x-w/2+w*cut,y-h/2],[x+w/2-w*cut,y-h/2],[x+w/2,y-h/2+h*cut],
    [x+w/2,y+h/2-h*cut],[x+w/2-w*cut,y+h/2],[x-w/2+w*cut,y+h/2],
    [x-w/2,y+h/2-h*cut],[x-w/2,y-h/2+h*cut]
  ];
  for(const sign of [1,-1]){
    const end=sign===1?front:rear;
    const {sill,low,rise,lensOffset}=lampLayout(profile,sign);
    const top=end[3]+.015,height=top-sill;
    const face=(role,points,depth)=>{
      const p=points.map(([x,y])=>[x*width,sill+y*height,sign*(length/2+depth)]);
      for(let i=1;i<p.length-1;i++)add(role,p[0],p[i],p[i+1]);
    };
    const frame=(role,outer,inner,from,to)=>{
      const make=([x,y],z)=>[x*width,sill+y*height,sign*(length/2+z)];
      ring(role,outer.map(p=>make(p,from)),inner.map(p=>make(p,to)),add);
    };

    const intake=rect(0,sign===1?.285:.193,sign===1?(suv?.65:.59):.65,sign===1?.26:.17,.22);
    face('trim',intake,.013);
    if(lod<2&&sign===1&&!electric){
      for(let i=0;i<3;i++)face('chrome',rect(0,.222+i*.057,.47+i*.025,.013),.021);
    }
    const plate=rect(0,sign===1?.49:.40,.215,.15,.05);
    if(lod<2)frame('trim',plate,inset(plate,.94,.88),.019,.024);
    face('plate',inset(plate,.94,.88),.024);

    const role=sign===1?'head':'tail';
    const authored=(sign===1?profile.head:profile.tail);
    const minX=Math.min(...authored.map(p=>p[0])),maxX=Math.max(...authored.map(p=>p[0]));
    const minY=Math.min(...authored.map(p=>p[1])),maxY=Math.max(...authored.map(p=>p[1]));
    for(const side of [-1,1]){
      const lamp=inset(hull(authored.map(([x,y])=>[side*(.205+.196*(x-minX)/(maxX-minX)),
        low+rise*(y-minY)/(maxY-minY)])),1,.94);
      // A bevel connects the dark mount to the lens plane. The LED modules
      // occupy raised faces wholly within the lens boundary.
      const inner=inset(lamp,.86,.76);
      if(lod<2)frame('trim',lamp,inner,.008,lensOffset);
      face(role,inner,lensOffset);
      if(lod<2){
        frame('chrome',inner,inset(inner,.91,.79),.034,.038);
        const innerModule=inset(inner,.52,.37);
        face(sign===1?'trim':'chrome',innerModule,.039);
      }
    }
    // A contiguous ribbon, tessellated at each joint, keeps the signature
    // clear regardless of tessellation used by the body mesh.
    if(electric){
      const tips=lod===2?[[-.391,.924],[0,.835],[.391,.924]]:[[-.391,.924],[-.235,.898],[-.086,.869],[0,.835],[.086,.869],[.235,.898],[.391,.924]];
      for(let i=1;i<tips.length;i++){
        const [x,y]=tips[i-1], [a,b]=tips[i];
        face(role,[[x,y-.012],[a,b-.012],[a,b+.012],[x,y+.012]],.026);
      }
    }
  }
}
