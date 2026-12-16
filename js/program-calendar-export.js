/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(schedule,timezone,event){
  function preview({start,end,audience,stamp,identity,choice='reject'}){
   const ready=[],blocked=[];
   for(const session of schedule.range(start,end)){
    try{
     const from=timezone.resolve(session.date,session.start,choice);
     const to=new Date(Date.parse(from)+session.duration*60000).toISOString().replace('.000Z','Z');
     const key=identity(session.id,audience);
     const ics=event.serialize({uid:key.uid,sequence:key.sequence,start:from,end:to,stamp,mode:session.mode,audience});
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
