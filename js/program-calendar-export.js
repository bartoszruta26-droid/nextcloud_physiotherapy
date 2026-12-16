/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(schedule,timezone,event){
  function preview({start,end,audience,stamp,identity,patientId,choice='reject'}){
   if(!['therapist','patient'].includes(audience))throw new RangeError('Invalid audience');
   if(audience==='patient'&&(typeof patientId!=='string'||!patientId.trim()))throw new RangeError('Missing patient scope');
   const ready=[],blocked=[],uids=new Set();
   for(const session of schedule.range(start,end)){
    if(audience==='patient'&&session.patientId!==patientId)continue;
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
  return Object.freeze({preview});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarExport=api;
})(globalThis);
