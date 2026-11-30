import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const base=process.argv[2],kind=process.argv[3],info=await(await fetch('http://127.0.0.1:'+process.argv[4]+'/json/list')).json();
const ws=new WebSocket(info.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.addEventListener('open',r,{once:true}));
let id=0;const pending=new Map(),errors=[],shaderErrors=[];
ws.onmessage=({data})=>{const m=JSON.parse(data),f=pending.get(m.id);if(f){pending.delete(m.id);if(m.error)f.reject(m.error);else f.resolve(m.result);}if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'&&m.params.args.some(a=>String(a.value).includes('Shader Error')))shaderErrors.push(m.params.args.map(a=>a.value));if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);};
const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
const run=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function arrives(expression,description,limit=75){
 for(let i=0;i<limit;i++){if(await run(expression))return;await sleep(300);}
 throw Error(description);
}
async function shot(name){const data=await call('Page.captureScreenshot',{format:'png'});await writeFile(name,Buffer.from(data.data,'base64'));}


try{
 await call('Page.enable');await call('Runtime.enable');
 const index=await(await fetch(base)).text(),dir=kind==='source'?'./src/':index.match(/\.\/assets\/[0-9a-f]+\//)[0];
 const map=index.match(/<script type="importmap">(.*?)<\/script>/s)?.[1];
 await call('Emulation.setDeviceMetricsOverride',{width:1100,height:760,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:base+'/qa-underground'});await sleep(300);
 const result=await run(`(async()=>{
  if(${JSON.stringify(map)}){const el=document.createElement('script');el.type='importmap';el.textContent=${JSON.stringify(map)};document.head.append(el);}
  const dir=${JSON.stringify(dir)};
  const [{fresh},{ThreeRenderer},{graphicsPrefs},u,m,{WorldOverview},{overviewForZoom}]=await Promise.all(['game','renderer-three','graphics','underground','metro','world-overview','view-streaming'].map(m=>import(dir+m+'.js')));
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100vw;height:100vh';document.body.replaceChildren(canvas);
  const r=new ThreeRenderer(canvas,graphicsPrefs({quality:2,adaptive:false},false));
  const s=fresh('Populated render benchmark',undefined,1010);const econ=await import(dir+'real-economy.js'),cit=await import(dir+'economy-citizens.js'),mar=await import(dir+'maritime.js'),pop=await import(dir+'scheduled-citizens.js');s.maritime=mar.setupMaritime(s.minutes);econ.initializeEconomy(s);cit.initializeCitizenEconomy(s);s.metro=m.newMetro(350);s.underground=u.undergroundEngine.newMetro(350);
  const atlasCanvas=document.createElement('canvas');document.body.append(atlasCanvas);const overview=new WorldOverview(atlasCanvas);let atlas=false;
  const {visibleAmbient}=await import(dir+'population.js');let frameNo=0;const allCitizens=pop.scheduledCitizens(s.minutes,s);r.npcFrame=allCitizens.filter(n=>!n.inside);r.presentationActive=true;const outside=allCitizens.filter(n=>!n.inside),hot=outside.map(n=>({p:n.pos,count:outside.filter(k=>Math.hypot(k.pos.x-n.pos.x,k.pos.z-n.pos.z)<35).length})).sort((a,b)=>b.count-a.count)[0];r.camera={x:104.95000000000005,z:84.15,yaw:35,pitch:55,zoom:3};r.floorView='surface';const rows=[];
  for(const zoom of [3,.15,3,.15,3]){
   r.camera.zoom=zoom;r.resize();r.npcFrame=visibleAmbient(s.minutes,r,false,true,1,s);const times=[];
   for(let i=0;i<45;i++){await new Promise(requestAnimationFrame);const now=frameNo++*.05;const start=performance.now();atlas=overviewForZoom(zoom,atlas);if(atlas){r.resize();r.updateWorldActors(s,{yaw:0},now);overview.draw(r,s);r.metrics.viewMode='atlas';}else{r.render(s,[],{yaw:0},now);r.gl.finish();r.metrics.viewMode='3d';}if(i>=15)times.push(performance.now()-start);}
   times.sort((a,b)=>a-b);rows.push({zoom,visibleCandidates:r.npcFrame.length,p50:times[15],p95:times[28],calls:atlas?0:r.metrics.drawCalls??null,triangles:atlas?0:r.metrics.triangles??null,geometries:r.web.info.memory.geometries,textures:r.web.info.memory.textures,cache:r.underground.cache.size,viewMode:r.metrics.viewMode});
  }
  const error=r.gl.getError();r.dispose();return {error,renderer:'SwiftShader software; wall time render + gl.finish, not device FPS/GPU timer',seed:'baseline default',width:1100,height:760,quality:2,camera:{x:r.camera.x,z:r.camera.z},npc:allCitizens.length,renderedCandidates:r.npcFrame.length,economyInitialized:!!s.realEconomy,trains:8,rows};
 })()`);
 assert.equal(result.error,0);console.log('PASS profile-budget populated near/far render benchmark',JSON.stringify(result));
 assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
}finally{ws.close();}
