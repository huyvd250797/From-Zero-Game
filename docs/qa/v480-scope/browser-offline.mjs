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
 console.log('UI snapshot',await run(`({body:document.body.innerText.slice(-3000),error:document.querySelector('#error')?.textContent,handler:typeof document.querySelector('#newGame')?.onclick})`));console.log('Runtime errors',JSON.stringify(errors));
 throw Error(description);
}
async function shot(name){const data=await call('Page.captureScreenshot',{format:'png'});await writeFile(name,Buffer.from(data.data,'base64'));}


try{
 await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Page.navigate',{url:base});
 await arrives(`document.querySelector('#newGame')&&typeof document.querySelector('#newGame').onclick==='function'`,'online boot');
 const saved=await run(`(async()=>{await navigator.serviceWorker.ready;for(let i=0;i<80&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,250));if(!navigator.serviceWorker.controller)throw Error('SW has no controlling client');const html=await(await fetch('./index.html')).text(),dir=html.match(/\\.\\/assets\\/[0-9a-f]+\\//)[0];const [{fresh,writeSave,SAVE_KEY},{initializeEconomy},{initializeCitizenEconomy},{setupMaritime}]=await Promise.all(['game','real-economy','economy-citizens','maritime'].map(p=>import(dir+p+'.js')));const s=fresh('Offline economy QA');s.maritime=setupMaritime(s.minutes);initializeEconomy(s);initializeCitizenEconomy(s);if(!writeSave(localStorage,s))throw Error('actual save failed');const raw=localStorage.getItem(SAVE_KEY),digest=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].map(n=>n.toString(16).padStart(2,'0')).join('');window.offlineQA={key:SAVE_KEY,hash:await digest(raw)};return{key:SAVE_KEY,hash:window.offlineQA.hash,bytes:new TextEncoder().encode(raw).length,core:Object.keys(s.realEconomy.citizenWallets).length,other:Object.keys(s.realEconomy.otherResidents).length,caches:await caches.keys(),controller:!!navigator.serviceWorker.controller};})()`);
 assert(saved.controller);assert.equal(saved.core+saved.other,800);
 await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await call('Page.reload',{ignoreCache:false});
 await arrives(`document.querySelector('#newGame')&&typeof document.querySelector('#newGame').onclick==='function'&&!document.querySelector('#continueGame').disabled`,'offline boot and saved life available');
 const restored=await run(`(async()=>{const raw=localStorage.getItem(${JSON.stringify(saved.key)}),s=JSON.parse(raw);return{hash:[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(n=>n.toString(16).padStart(2,'0')).join(''),name:s.name,version:document.querySelector('#start').textContent.includes('4.8.0'),online:navigator.onLine};})()`);assert.equal(restored.hash,saved.hash);assert(restored.version);assert.equal(restored.name,'Offline economy QA');assert.equal(restored.online,false);assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);console.log('PASS actual production offline reload preserves complete 800-resident economy save',JSON.stringify({saved,restored}));
}finally{ws.close();}
