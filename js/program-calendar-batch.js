/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 async function run(items,resolveSync,confirmed=false){
  if(confirmed!==true)return {state:'confirmation-required',results:[]};
  if(!Array.isArray(items)||items.length>100)throw new RangeError('Invalid batch');
  const ids=new Set();
  for(const item of items){
   if(!item||typeof item.id!=='string'||!item.id.trim()||ids.has(item.id))throw new RangeError('Invalid or duplicate item');
   ids.add(item.id);
  }
  const results=[];
  let stopped=false;
  for(const item of items){
   if(stopped){results.push({id:item.id,state:'not-attempted'});continue;}
   let outcome;
   try{outcome=await resolveSync(item.id).run({desired:item.desired,previous:item.previous,cancel:item.cancel===true,confirmed:true});}
   catch(e){outcome={state:'unconfirmed'};}
   results.push({id:item.id,state:outcome.state,etag:outcome.etag,reason:outcome.reason});
   if(['denied','read-failed','unconfirmed','unexpected-response','reconcile-required'].includes(outcome.state))stopped=true;
  }
  return {state:results.every(x=>['confirmed-write','confirmed-deletion','none'].includes(x.state))?'complete':'partial',results};
 }
 const api=Object.freeze({run});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarBatch=api;
})(globalThis);
