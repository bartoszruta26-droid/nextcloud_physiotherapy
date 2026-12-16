/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function resolve(date,time,choice='reject'){
  if(!['reject','earlier','later'].includes(choice))throw new RangeError('Invalid choice');
  if(typeof date!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(date)||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('Invalid local time');
  const target=date+'T'+time+':00';
  const base=Date.parse(target+'Z');
  if(!Number.isFinite(base)||new Date(base).toISOString()!==target+'.000Z')throw new RangeError('Invalid date');
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const matches=[];
  for(const offset of [120,60]){
   const instant=new Date(base-offset*60000);
   const p=Object.fromEntries(fmt.formatToParts(instant).map(x=>[x.type,x.value]));
   if(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second===target)matches.push(instant.toISOString().replace('.000Z','Z'));
  }
  if(!matches.length)throw new RangeError('Nonexistent local time');
  if(matches.length>1&&choice==='reject')throw new RangeError('Ambiguous local time');
  return choice==='later'?matches[matches.length-1]:matches[0];
 }
 const api=Object.freeze({resolve});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarTimezone=api;
})(globalThis);
