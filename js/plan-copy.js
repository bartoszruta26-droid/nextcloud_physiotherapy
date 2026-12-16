/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const idPattern=/^[a-f0-9]{32}$/;
 const validId=value=>typeof value==='string'&&idPattern.test(value);
 function summary(plan){
  if(!plan||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)return null;
  let sections=0,timedSeconds=0,steps=0,manualSteps=0,previous;
  for(const [index,item] of plan.items.entries()){
   if(!item||typeof item.section!=='string')return null;
   const values=[item.sets,item.durationSeconds,item.restSeconds],max=[100,86400,3600];
   if(values.some((v,i)=>!Number.isSafeInteger(v)||v<0||v>max[i]))return null;
   if(index===0||item.section!==previous)sections++;
   previous=item.section;
   const sets=item.sets||1,rests=item.restSeconds?sets-Number(index===plan.items.length-1):0;
   steps+=sets+rests;manualSteps+=item.durationSeconds===0?sets:0;
   timedSeconds+=sets*item.durationSeconds+rests*item.restSeconds;
  }
  return {exercises:plan.items.length,sections,steps,manualSteps,timedSeconds};
 }
 function createCopyFlow({duplicate,reload,editorStamp,mayOpen,open}){
  let busy=false;
  return Object.freeze({
   async copy(sourceId){
    if(busy)return 'busy';
    if(!validId(sourceId))return 'invalid';
    busy=true;
    try{
     const originalStamp=editorStamp();
     let receipt;
     try{receipt=await duplicate(sourceId);}
     catch(e){return 'uncertain';}
     if(!validId(receipt?.id)||receipt.id===sourceId)return 'uncertain';
     let plans;
     try{plans=await reload();}
     catch(e){return 'saved-not-listed';}
     if(!Array.isArray(plans))return 'saved-not-listed';
     const matches=plans.filter(p=>p?.id===receipt.id);
     if(matches.length!==1)return 'saved-not-listed';
     const copy=matches[0];
     if(copy.revision!==1||typeof copy.title!=='string'||!copy.title.trim()||typeof copy.description!=='string'||!summary(copy)||copy.items.some(item=>!validId(item.exerciseId)||typeof item.title!=='string'||!item.title.trim()||typeof item.notes!=='string'||!Number.isSafeInteger(item.repetitions)||item.repetitions<0||item.repetitions>1000))return 'saved-not-listed';
     if(editorStamp()!==originalStamp||!mayOpen())return 'saved-not-opened';
     try{open(copy);}catch(e){return 'saved-not-opened';}return 'opened';
    }finally{busy=false;}
   }
  });
 }
 const api=Object.freeze({summary,createCopyFlow});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioPlanCopy=api;
})(globalThis);
