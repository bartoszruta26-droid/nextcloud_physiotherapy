/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function decide({desired,previous,remote,cancel=false}){
  if(!previous){
   if(cancel||!desired)return {action:'none'};
   if(remote)return {action:'conflict',reason:'unmapped-resource'};
   return {action:'create',headers:{'If-None-Match':'*'}};
  }
  if(!remote)return {action:'conflict',reason:'remote-missing'};
  if(typeof previous.etag!=='string'||!/^"[\x21\x23-\x7e]+"$/.test(previous.etag)||previous.etag!==remote.etag)return {action:'conflict',reason:'etag-changed'};
  if(cancel)return {action:'delete',headers:{'If-Match':previous.etag}};
  if(!desired)return {action:'none'};
  if(desired===previous.content)return {action:'none'};
  return {action:'update',headers:{'If-Match':previous.etag}};
 }
 const api=Object.freeze({decide});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarReconcile=api;
})(globalThis);
