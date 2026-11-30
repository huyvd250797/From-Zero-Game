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
 const index=await(await fetch(base)).text(),dir=kind==='source'?'./src/':index.match(/\.\/assets\/[0-9a-f]+\//)[0],map=index.match(/<script type="importmap">(.*?)<\/script>/s)?.[1];
 await call('Emulation.setDeviceMetricsOverride',{width:1100,height:760,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:base+'/qa-economy-world'});await sleep(300);
 console.log('world setup',await run(`(async()=>{
  const el=document.createElement('script');el.type='importmap';el.textContent=${JSON.stringify(map)};document.head.append(el);
  const dir=${JSON.stringify(dir)},[{fresh},{ThreeRenderer},{graphicsPrefs},e,w,mar]=await Promise.all(['game','renderer-three','graphics','real-economy','world','maritime'].map(m=>import(dir+m+'.js')));
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100vw;height:100vh;display:block';document.body.style.margin='0';document.body.replaceChildren(canvas);
  const r=new ThreeRenderer(canvas,graphicsPrefs({quality:2,adaptive:false},false)),s=fresh('World QA',undefined,1200);s.maritime=mar.setupMaritime(s.minutes);e.initializeEconomy(s);r.floorView='surface';r.npcFrame=[];r.presentationActive=true;
  window.qa480={r,s,e,w};return {places:w.places.filter(p=>p.renewal).map(p=>({id:p.id,name:p.name})),lots:e.economyReport(s).lots};
 })()`));
 for(const [name,x,z,zoom]of [['tower',356,32,2],['parking',348,94,3],['district',280,110,.8]]){
  const result=await run(`(()=>{const {r,s}=qa480;r.camera={x:${x},z:${z},yaw:35,pitch:55,zoom:${zoom}};for(let i=0;i<45;i++){r.render(s,[],{yaw:0},i*.05);r.gl.finish();}return {glError:r.gl.getError(),calls:r.metrics.drawCalls,triangles:r.metrics.triangles,geometries:r.web.info.memory.geometries};})()`);
  assert.equal(result.glError,0);console.log(name,JSON.stringify(result));await shot('docs/qa/v480-continuation/'+name+'.png');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);console.log('PASS renewed world actual Three.js render; software renderer, no device FPS claim');
}finally{ws.close();}
