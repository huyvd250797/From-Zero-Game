import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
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
 const html=await(await fetch(base)).text(),dir=kind==='source'?'./src/':html.match(/\.\/assets\/[0-9a-f]+\//)[0],map=html.match(/<script type="importmap">(.*?)<\/script>/s)?.[1];
 const loaded=JSON.parse(await readFile(new URL('../v480-finish/freight-loaded.json',import.meta.url),'utf8')),parked=JSON.parse(await readFile(new URL('../v480-finish/freight-parked-night.json',import.meta.url),'utf8'));
 await call('Emulation.setDeviceMetricsOverride',{width:1100,height:760,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:base+'/qa-freight'});await sleep(300);
 const active=await run(`(async()=>{const el=document.createElement('script');el.type='importmap';el.textContent=${JSON.stringify(map)};document.head.append(el);const dir=${JSON.stringify(dir)};const [{ThreeRenderer},{graphicsPrefs},{validate}]=await Promise.all(['renderer-three','graphics','game'].map(p=>import(dir+p+'.js')));const data=${JSON.stringify(loaded)},s=data.state;if(!validate(s))throw Error('invalid actual road fixture');const t=s.maritime.freightVehicles.find(t=>t.id===data.vehicleId);const canvas=document.createElement('canvas');canvas.style.cssText='width:100vw;height:100vh';document.body.replaceChildren(canvas);const r=new ThreeRenderer(canvas,graphicsPrefs({quality:2,adaptive:false},false));r.npcFrame=[];r.presentationActive=false;r.floorView='surface';r.camera={x:t.pos.x,z:t.pos.z,yaw:35,pitch:55,zoom:9};for(let i=0;i<35;i++){await new Promise(requestAnimationFrame);r.render(s,[],{yaw:0},i/60);}const m=r.maritime.freightTrucks.get(t.id);if(!m?.visible||!m.userData.cargo.visible)throw Error('loaded actual carrier mesh missing');const lamps=m.userData.lamps.filter(l=>l.visible).length;if(lamps!==4)throw Error('active night lamps not visible');window.freightQA={r,id:t.id};return{id:t.id,sourceKind:data.kind,loadedLotIds:t.economyLoad,lamps,drawCalls:r.metrics.drawCalls,triangles:r.metrics.triangles,glError:r.gl.getError()};})()`);
 assert.equal(active.glError,0);assert(active.loadedLotIds.length>0);await shot('docs/qa/v480-scope/freight-loaded-night.png');
 const stopped=await run(`(async()=>{const {r,id}=window.freightQA,s=${JSON.stringify(parked.state)},t=s.maritime.freightVehicles.find(t=>t.id===id);if(t.economyJobId)throw Error('carrier did not actually finish trip');r.camera.x=t.pos.x;r.camera.z=t.pos.z;for(let i=0;i<25;i++){await new Promise(requestAnimationFrame);r.render(s,[],{yaw:0},1+i/60);}const m=r.maritime.freightTrucks.get(id),lamps=m.userData.lamps.filter(l=>l.visible).length;if(lamps!==0||m.userData.cargo.visible)throw Error('parked night vehicle lit or contains delivered cargo');return{id,lamps,minutes:s.minutes,phase:t.phase,glError:r.gl.getError()};})()`);
 assert.equal(stopped.glError,0);await shot('docs/qa/v480-scope/freight-parked-night.png');await run('window.freightQA.r.dispose();delete window.freightQA');assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);console.log('PASS actual freight render/cargo/active and parked night lamps',JSON.stringify({active,stopped}));
}finally{ws.close();}
