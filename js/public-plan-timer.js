/* Pure timer helpers; not wired to public routes. */
(function(root){
'use strict';
function remaining(deadline,now){
 if(!Number.isFinite(deadline)||!Number.isFinite(now))return 0;
 return Math.max(0,Math.ceil((deadline-now)/1000));
}
function format(seconds){
 if(!Number.isSafeInteger(seconds)||seconds<0)return '00:00';
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
const api=Object.freeze({remaining,format});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicTimer=api;
})(globalThis);
