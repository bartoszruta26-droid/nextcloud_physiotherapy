/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(time){
  const overrides=new Map();
  function validate(day){if(!Number.isInteger(day)||day<1||day>31)throw new RangeError('Invalid day');}
  function normalize(value){
   if(!['home','individual','group'].includes(value.mode))throw new RangeError('Invalid mode');
   const slot=time.slot(value.start,value.duration);
   return Object.freeze({start:slot.start,duration:slot.duration,end:slot.end,mode:value.mode});
  }
  return Object.freeze({
   set(day,value){validate(day);overrides.set(day,normalize(value));},
   get(day,defaults){validate(day);return overrides.get(day)||normalize(defaults);},
   remove(day){validate(day);return overrides.delete(day);},
   move(from,to){validate(from);validate(to);if(from===to||overrides.has(to))return false;if(overrides.has(from)){overrides.set(to,overrides.get(from));overrides.delete(from);}return true;},
   clear(){overrides.clear();}
  });
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramDayTiming=api;
})(globalThis);
