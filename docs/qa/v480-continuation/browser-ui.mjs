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
 await call('Page.enable');await call('Runtime.enable');
 await call('Emulation.setDeviceMetricsOverride',{width:1100,height:760,deviceScaleFactor:1,mobile:false});
 await call('Page.navigate',{url:base});
 await arrives(`document.querySelector('#newGame')&&typeof document.querySelector('#newGame').onclick==='function'&&!document.querySelector('#newGame').disabled&&document.querySelector('#start').textContent.includes('4.8.0')`,'startup');
 await sleep(1000);
 await run(`document.querySelector('#newGame').click()`);
 await arrives(`!!document.querySelector('#characterName')`,'new game form');
 await run(`document.querySelector('#characterName').value='Transit UI QA';[...document.querySelectorAll('#modalBody button')].find(b=>b.textContent==='Bắt đầu').click()`);
 await sleep(1000);
 await run(`[...document.querySelectorAll('#modalBody button')].find(b=>b.textContent==='Tiếp tục cuộc đời').click()`);
 await sleep(700);
 await run(`document.querySelector('#economyOpen').click()`);
 await arrives(`document.querySelector('#modalBody').textContent.includes('Sổ cái & hàng theo lô')`,'real economy panel');
 console.log('Real UI body',await run(`document.querySelector('#modalBody').textContent.slice(0,800)`));
 await shot('docs/qa/v480-continuation/economy-desktop.png');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await sleep(300);
 const report=await run(`({title:document.title,content:document.querySelector('#modalBody').textContent.slice(0,500),width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth})`);
 assert(!report.overflow);console.log('PASS actual application UI, desktop and mobile viewport',JSON.stringify(report));
 await shot('docs/qa/v480-continuation/economy-mobile.png');
 assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
}finally{ws.close();}
