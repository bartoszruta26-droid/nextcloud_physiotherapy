/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(reconcile,response,verify,transport){
  async function run({desired,previous,cancel=false,confirmed=false}){
   if(confirmed!==true)return {state:'confirmation-required'};
   let observed;
   try{observed=await transport.read();}catch(e){return {state:'read-failed'};}
   if(!observed||![200,404].includes(observed.status))return {state:'read-failed'};
   const decision=reconcile.decide({desired,previous,remote:observed.status===200?observed:null,cancel});
   if(!['create','update','delete'].includes(decision.action))return {state:decision.action,reason:decision.reason};
   let receipt;
   try{
    const result=await transport.write({action:decision.action,headers:decision.headers,content:decision.action==='delete'?undefined:desired});
    receipt=response.classify(decision.action,result.status,result.etag);
   }catch(e){receipt={state:'reconcile-required'};}
   if(!['verify-content','verify-deletion','reconcile-required'].includes(receipt.state))return receipt;
   try{observed=await transport.read();}catch(e){return {state:'unconfirmed'};}
   return verify.verify({action:decision.action,expected:desired,receipt,observed});
  }
  return Object.freeze({run});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarSync=api;
})(globalThis);
