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
  const [{fresh},{ThreeRenderer},{graphicsPrefs},u,l,m,ml]=await Promise.all(['game','renderer-three','graphics','underground','underground-layout','metro','metro-layout'].map(m=>import(dir+m+'.js')));
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100vw;height:100vh;display:block';document.body.style.margin='0';document.body.replaceChildren(canvas);
  const r=new ThreeRenderer(canvas,graphicsPrefs({quality:2,adaptive:false},false));
  const s=fresh('Transit Runtime',undefined,399);s.metro=m.newMetro(399);s.underground=u.undergroundEngine.newMetro(399);
  let found=false;
  for(let i=0;i<1800;i++){s.minutes++;m.metroTick(s);u.undergroundTick(s);if([s.underground.npc,...s.underground.npcs||[]].some(n=>n?.journey?.stage==='aboard')){found=true;break;}}
  if(!found)throw Error('No real M2 NPC boards');
  const people=u.undergroundCall(s,'metroResidents'),n=people.find(n=>n.mode==='sit');
  r.camera={x:n.pos.x,z:n.pos.z,yaw:35,pitch:55,zoom:3};r.floorView='B2';r.npcFrame=people;r.presentationActive=true;
  const frames=[];
  for(let i=0;i<45;i++){const start=performance.now();r.render(s,[],{yaw:0},i*.05);r.gl.finish();frames.push(performance.now()-start);}
  const visible=people.filter(n=>r.characters.actors.get(n.id)?.rig.root.position.y<0).map(n=>({id:n.id,y:r.characters.actors.get(n.id).rig.root.position.y}));
  const samples=frames.slice(15).sort((a,b)=>a-b);
  window.qaTransit={r,s,m,u};
  return {error:r.gl.getError(),calls:r.metrics.drawCalls,triangles:r.metrics.triangles,geometry:r.underground.geometry.size,realNpc:people.map(n=>({id:n.id,stage:n.status})),visible,
   softwareFrameP50:samples[Math.floor(samples.length*.5)],softwareFrameP95:samples[Math.floor(samples.length*.95)]};
 })()`);
 assert.equal(result.error,0);assert(result.geometry>0);assert(result.visible.length>0);console.log('PASS M2 real NPC runtime',JSON.stringify(result));
 await shot('docs/qa/v480-continuation/metro-'+kind+'-M2-NPC.png');
 await run(`qaTransit.r.floorView='surface';qaTransit.r.camera={x:144,z:96,yaw:35,pitch:55,zoom:2};qaTransit.r.npcFrame=qaTransit.m.metroResidents(qaTransit.s);for(let i=0;i<30;i++)qaTransit.r.render(qaTransit.s,[],{yaw:0},i*.05);`);
 await shot('docs/qa/v480-continuation/metro-'+kind+'-M1.png');
 assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
}finally{ws.close();}
