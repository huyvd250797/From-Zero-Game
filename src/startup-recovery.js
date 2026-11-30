import {loadingFailed} from './premium-ui.js';
// Dependency injection permits exercising the real startup/retry contract without a browser.
export async function startApplication(doc, reload, load, report=console.error){
 const retry=doc.getElementById('loadRetry');
 retry.onclick=()=>reload();
 try{await load();return true;}catch(error){report(error);loadingFailed(doc,error);return false;}
}
