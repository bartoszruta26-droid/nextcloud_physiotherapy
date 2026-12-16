/* Read-only adapter for the existing player core; no network or persistence. */
(function(root){
'use strict';
function prepare(plan,core){
 if(!core||typeof core.queue!=='function'||!plan||!Array.isArray(plan.items))throw new TypeError('Invalid player input');
 return core.queue(plan);
}
const api=Object.freeze({prepare});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicPlayer=api;
})(globalThis);
