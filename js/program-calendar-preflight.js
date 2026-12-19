/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
async function check({query,busy,conflicts,calendarUrl,from,until,requestToken,therapist,proposed,existing=[]}){
 if(!Array.isArray(proposed)||!proposed.length||!Array.isArray(existing))throw new Error('Invalid proposed schedule');
 const a=Date.parse(from),b=Date.parse(until);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b)throw new Error('Invalid range');
 for(const e of proposed){
  if(!(Date.parse(e.start)>=a&&Date.parse(e.end)<=b))throw new Error('Event outside queried range');
  if(e.mode!=='home'&&e.therapist!==therapist)throw new Error('Wrong therapist calendar');
 }
 let remote;
 try{remote=busy.parse(await query.query({calendarUrl,from,until,requestToken}),therapist);}
 catch(e){return {state:'unavailable',conflicts:[]};}
 const ids=new Set(proposed.map(e=>e.id));
 const collisions=conflicts.detect([...existing,...remote.events,...proposed]).filter(c=>c.ids.some(id=>ids.has(id)));
 return {state:collisions.length?'conflict':remote.complete?'clear':'unresolved',conflicts:collisions,unresolvedCount:remote.unresolved.length};
}
const api=Object.freeze({check});
if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioProgramCalendarPreflight=api;
})(globalThis);
