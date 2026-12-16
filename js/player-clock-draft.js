/* Deterministic exercise timer; caller supplies elapsed monotonic milliseconds. */
(function(root){
 'use strict';
 function create(steps){
  if(!Array.isArray(steps)||!steps.length||steps.length>1000||steps.some(s=>!Number.isSafeInteger(s)||s<1||s>86400000))throw new RangeError('Invalid durations');
  return {steps:[...steps],index:0,remaining:steps[0],phase:'ready'};
 }
 function start(s){return ['ready','paused'].includes(s.phase)?{...s,phase:'running'}:s;}
 function pause(s){return s.phase==='running'?{...s,phase:'paused'}:s;}
 function tick(s,elapsed){
  if(!Number.isSafeInteger(elapsed)||elapsed<0)throw new RangeError('Invalid elapsed time');
  if(s.phase!=='running')return s;
  let {index,remaining}=s;
  while(elapsed>=remaining){
   elapsed-=remaining;index++;
   if(index===s.steps.length)return {...s,index:index-1,remaining:0,phase:'finished'};
   remaining=s.steps[index];
  }
  return {...s,index,remaining:remaining-elapsed};
 }
 const api={create,start,pause,tick};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PhysioPlayerClockDraft=api;
})(typeof globalThis!=='undefined'?globalThis:this);
