/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function normalize(x){
 if(!x||typeof x.id!=='string'||!x.id||!['home','individual','group','external'].includes(x.mode))throw new RangeError('Invalid event');
 const start=Date.parse(x.start),end=Date.parse(x.end);
 if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!/(Z|[+-]\d\d:\d\d)$/.test(x.start)||!/(Z|[+-]\d\d:\d\d)$/.test(x.end))throw new RangeError('Invalid interval');
 const resources=new Set();
 if(x.mode!=='home'&&x.therapist)resources.add('therapist:'+x.therapist);
 if(x.mode!=='home'&&x.room)resources.add('room:'+x.room);
 if(x.patients!==undefined&&(!Array.isArray(x.patients)||x.patients.some(p=>typeof p!=='string'||!p)))throw new RangeError('Invalid patients');
 for(const p of x.patients||[])resources.add('patient:'+p);
 if(x.mode==='external'&&x.transparent===true)resources.clear();
 return {id:x.id,start,end,resources};
}
function detect(events){
 if(!Array.isArray(events)||events.length>10000)throw new RangeError('Invalid event set');
 const ids=new Set(),byResource=new Map(),pairs=new Map();
 for(const event of events){
  const e=normalize(event);
  if(ids.has(e.id))throw new RangeError('Duplicate event ID');
  ids.add(e.id);
  for(const key of e.resources){if(!byResource.has(key))byResource.set(key,[]);byResource.get(key).push(e);}
 }
 for(const [resource,items] of byResource){
  items.sort((a,b)=>a.start-b.start||a.end-b.end);
  let active=[];
  for(const e of items){
   active=active.filter(a=>a.end>e.start);
   for(const a of active){
    const ids=[a.id,e.id].sort(),key=JSON.stringify(ids);
    if(!pairs.has(key)){if(pairs.size>=50000)throw new RangeError('Conflict limit exceeded');pairs.set(key,{ids,from:new Date(Math.max(a.start,e.start)).toISOString(),until:new Date(Math.min(a.end,e.end)).toISOString(),resources:[]});}
    pairs.get(key).resources.push(resource);
   }
   active.push(e);
  }
 }
 return [...pairs.values()];
}
const api=Object.freeze({detect});
if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioProgramCalendarConflicts=api;
})(globalThis);
