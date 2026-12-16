/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function classify(action,status,etag){
  if(!['create','update','delete'].includes(action))throw new RangeError('Invalid action');
  if(!Number.isInteger(status)||status<100||status>599)throw new RangeError('Invalid status');
  if(status===401||status===403)return {state:'denied'};
  if(status===409||status===412||status===404)return {state:'conflict'};
  if(status===429||status>=500)return {state:'reconcile-required'};
  if(status===200||status===201||status===204){
   if(action==='delete')return {state:'verify-deletion'};
   if(typeof etag==='string'&&/^"[\x21\x23-\x7e]+"$/.test(etag))return {state:'verify-content',etag};
   return {state:'reconcile-required'};
  }
  return {state:'unexpected-response'};
 }
 const api=Object.freeze({classify});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarResponse=api;
})(globalThis);
