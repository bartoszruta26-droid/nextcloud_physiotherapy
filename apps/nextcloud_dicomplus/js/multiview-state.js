/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function layout(count,active){
  if(!Number.isSafeInteger(count)||count<1||count>4)throw Error('Invalid layout');
  if(!Number.isSafeInteger(active)||active<0)throw Error('Invalid active viewport');
  return {count,active:Math.min(active,count-1),columns:count===1?1:2};
 }
 function navigate(index,length,command){
  if(!Number.isSafeInteger(length)||length<1||!Number.isSafeInteger(index)||index<0||index>=length)return null;
  let next=command==='first'?0:command==='last'?length-1:command==='previous'?index-1:command==='next'?index+1:command;
  return Number.isSafeInteger(next)&&next>=0&&next<length&&next!==index?next:null;
 }
 const api={layout,navigate};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomMultiState=api;
})(globalThis);
