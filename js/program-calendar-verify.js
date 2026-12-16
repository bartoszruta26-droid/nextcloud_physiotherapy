/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function verify({action,expected,receipt,observed}){
  if(!['create','update','delete'].includes(action))throw new RangeError('Invalid action');
  if(!receipt||!observed)return {state:'unconfirmed'};
  if(action==='delete'){
   if(receipt.state!=='verify-deletion')return {state:'unconfirmed'};
   return {state:observed.status===404?'confirmed-deletion':'unconfirmed'};
  }
  if(receipt.state!=='verify-content'||observed.status!==200)return {state:'unconfirmed'};
  if(typeof receipt.etag!=='string'||!/^"[\x21\x23-\x7e]+"$/.test(receipt.etag)||receipt.etag!==observed.etag)return {state:'conflict'};
  if(typeof expected!=='string'||!expected||expected!==observed.content)return {state:'conflict'};
  return {state:'confirmed-write',etag:receipt.etag};
 }
 const api=Object.freeze({verify});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarVerify=api;
})(globalThis);
