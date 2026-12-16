/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(schedule,timezone,event){
  function preview({start,end,audience,stamp,identity,patientId,therapistId,choice='reject'}){
   if(!['therapist','patient'].includes(audience))throw new RangeError('Invalid audience');
   if(audience==='patient'&&(typeof patientId!=='string'||!patientId.trim()))throw new RangeError('Missing patient scope');
   if(therapistId!==undefined&&(typeof therapistId!=='string'||!therapistId.trim()))throw new RangeError('Invalid therapist scope');
   const ready=[],blocked=[],uids=new Set();
   for(const session of schedule.range(start,end)){
    if(audience==='patient'&&session.patientId!==patientId)continue;
    if(therapistId!==undefined&&session.therapistId!==therapistId)continue;
    try{
     const from=timezone.resolve(session.date,session.start,choice);
     const to=new Date(Date.parse(from)+session.duration*60000).toISOString().replace('.000Z','Z');
     const key=identity(session.id,audience);
     const ics=event.serialize({uid:key.uid,sequence:key.sequence,start:from,end:to,stamp,mode:session.mode,audience});
     if(uids.has(key.uid))throw new RangeError('Duplicate UID');
     uids.add(key.uid);
     ready.push({sessionId:session.id,ics});
    }catch(error){blocked.push({sessionId:session.id,reason:'invalid-event'});}
   }
   return {ready,blocked};
  }
  function bundle(options){
   const result=preview(options);
   if(result.blocked.length||!result.ready.length)return {...result,ics:null};
   const components=result.ready.map(({ics})=>{
    const lines=ics.split('\r\n'),first=lines.indexOf('BEGIN:VEVENT'),last=lines.indexOf('END:VEVENT');
    if(first<0||last<=first)throw new Error('Invalid event component');
    return lines.slice(first,last+1).join('\r\n');
   });
   const header=result.ready[0].ics.split('BEGIN:VEVENT\r\n')[0];
   return {...result,ics:header+components.join('\r\n')+'\r\nEND:VCALENDAR\r\n'};
  }
  return Object.freeze({preview,bundle});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarExport=api;
})(globalThis);
