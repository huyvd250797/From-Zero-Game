// Keep the atlas stable during small changes around the transition.
export function overviewForZoom(zoom, showingOverview) {
 return zoom < (showingOverview ? .50 : .38);
}

export function chunkDistance(chunk, camera) {
 const parts=chunk.members || [chunk];
 const first=parts[0], last=parts.at(-1);
 return (first.x+(last.x+last.w-first.x)/2-camera.x)**2+
  (first.z+(last.z+last.d-first.z)/2-camera.z)**2;
}

// Cache insertion order is recency. Protect the visible set before making room.
export function streamView(cache, visible, {create,release,capacity,limit=capacity,camera,prefetch=[]}) {
 const rows=visible.slice().sort((a,b)=>chunkDistance(a.chunk,camera)-chunkDistance(b.chunk,camera)).slice(0,limit);
 const key=(chunk,low)=>chunk.id+':'+low;
 const protectedKeys=new Set();
 const missing=[], refinements=[];
 for(const {chunk,low} of rows) {
  const preferred=key(chunk,low), fallback=key(chunk,true);
  if(cache.has(preferred)) protectedKeys.add(preferred);
  else if(!low&&cache.has(fallback)) {
   protectedKeys.add(fallback);
   refinements.push({chunk,low,preferred,replaces:fallback});
  } else missing.push({chunk,low,preferred});
 }
 const next=missing[0] || refinements[0] || prefetch.find(chunk=>!cache.has(key(chunk,true))&&!cache.has(key(chunk,false)));
 const task=next?.preferred ? next : next&&{chunk:next,low:true,preferred:key(next,true)};
 const start=performance.now();
 let built=0;
 if(task?.replaces)protectedKeys.delete(task.replaces);
 // A quality change can shrink the cache even when there is no work to build.
 const targetSize=capacity-(task?1:0);
 for(const [k,entry] of cache){
  if(cache.size<=targetSize)break;
  if(protectedKeys.has(k))continue;
  release(entry);
  cache.delete(k);
 }
 if(task&&cache.size<capacity){
  cache.set(task.preferred,create(task.chunk,task.low));
  built=1;
 }
 const entries=[];
 const active=new Set();
 for(const {chunk,low} of rows) {
  const primary=key(chunk,low);
  const k=cache.has(primary)?primary:key(chunk,true);
  if(!cache.has(k)) continue;
  const entry=cache.get(k);
  cache.delete(k);
  cache.set(k,entry);
  entries.push(entry);
  active.add(k);
 }
 return {entries,active,built,pending:missing.length+refinements.length-built*(next===missing[0]||next===refinements[0]),ready:entries.length===rows.length,selected:rows.length,prepareMs:performance.now()-start};
}
