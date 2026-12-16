/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(dates,planner,anchor,mode){
  if(mode!=='week'&&mode!=='month')throw new RangeError('Invalid calendar mode');
  const range=dates[mode](anchor);
  const entries=planner.list();
  const sessions=[],blocked=[],outside=[];
  for(const entry of entries){
   if(!Number.isSafeInteger(entry.day)||entry.day<1||entry.day>range.length){outside.push(entry.day);continue;}
   if(entry.state!=='ready'){blocked.push({day:entry.day,state:entry.state});continue;}
   const plan=planner.open(entry.day);
   if(!plan||plan.id!==entry.id||plan.revision!==entry.revision){blocked.push({day:entry.day,state:'changed'});continue;}
   sessions.push({date:range[entry.day-1],day:entry.day,planId:plan.id,revision:plan.revision});
  }
  return {mode,start:range[0],end:range[range.length-1],sessions,blocked,outside};
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarPreview=api;
})(globalThis);
