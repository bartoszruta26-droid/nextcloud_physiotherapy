/* Read-only adapter for the existing player core; no network or persistence. */
(function(root){
'use strict';
const fields=Object.freeze(['title','section','instructions','precautions','equipment','sets','repetitions','durationSeconds','restSeconds']);
function prepare(plan,core){
 if(!core||typeof core.queue!=='function'||!plan||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)throw new TypeError('Invalid player input');
 const items=Array.from(plan.items,item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new TypeError('Invalid exercise');
  const copy={};
  for(const field of fields)if(Object.prototype.hasOwnProperty.call(item,field))copy[field]=item[field];
  return copy;
 });
 return core.queue({items});
}
const api=Object.freeze({prepare});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicPlayer=api;
})(globalThis);
