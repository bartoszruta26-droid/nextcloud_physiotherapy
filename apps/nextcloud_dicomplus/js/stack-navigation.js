/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function state(index,count){
  if(!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(index)||index<0||(count===0?index!==0:index>=count))throw Error('Invalid stack');
  return {value:count?index+1:0,max:Math.max(1,count),previous:count>0&&index>0,next:count>0&&index<count-1};
 }
 function target(index,count,command){
  state(index,count);
  if(!count)return null;
  let next;
  if(command==='first')next=0;
  else if(command==='last')next=count-1;
  else if(command==='previous')next=index-1;
  else if(command==='next')next=index+1;
  else if(Number.isSafeInteger(command))next=command;
  else return null;
  return next>=0&&next<count&&next!==index?next:null;
 }
 // Map navigation keys only; leave browser and assistive shortcuts untouched.
 function keyboardCommand(key,options={}){
  const {altKey=false,ctrlKey=false,metaKey=false,shiftKey=false,isComposing=false,defaultPrevented=false}=options??{};
  if(defaultPrevented||altKey||ctrlKey||metaKey||shiftKey||isComposing)return null;
  switch(key){
   case 'ArrowRight': case 'ArrowDown': case 'PageDown':return 'next';
   case 'ArrowLeft': case 'ArrowUp': case 'PageUp':return 'previous';
   case 'Home':return 'first';
   case 'End':return 'last';
   default:return null;
  }
 }
 const api={state,target,keyboardCommand};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomStack=api;
})(globalThis);
