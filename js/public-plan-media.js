/* Placeholder media presentation model: no remote loading. */
(function(root){
'use strict';
function describe(item){
 if(!item||typeof item!=='object')return null;
 return Object.freeze({title:typeof item.title==='string'?item.title:'',available:false});
}
const api=Object.freeze({describe});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.PhysioPublicMedia=api;
})(globalThis);
