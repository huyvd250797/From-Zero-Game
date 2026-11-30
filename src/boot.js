import {startApplication} from './startup-recovery.js';
await startApplication(document,()=>location.reload(),()=>import('./main.js'));
