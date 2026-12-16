/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create(dates,time){
  const entries=new Map();
  function normalize(input){
   if(!input||typeof input!=='object')throw new TypeError('Invalid session');
   const {id,date,start,duration,mode,patientId,therapistId,groupId,planId,revision}=input;
   for(const v of [id,patientId,therapistId,planId])if(typeof v!=='string'||!v.trim()||v.length>128)throw new RangeError('Invalid identifier');
   if(!Number.isSafeInteger(revision)||revision<1)throw new RangeError('Invalid revision');
   if(!['home','individual','group'].includes(mode))throw new RangeError('Invalid mode');
   if(mode==='group'&&(typeof groupId!=='string'||!groupId.trim()||groupId.length>128))throw new RangeError('Missing group');
   dates.addDays(date,0);time.slot(start,duration);
   return Object.freeze({id,date,start,duration,mode,patientId,therapistId,groupId:mode==='group'?groupId:null,planId,revision});
  }
  function save(input,replace){
   const item=normalize(input);
   if(entries.has(item.id)!==replace)throw new Error(replace?'Missing session':'Duplicate session');
   const warnings=[];
   for(const other of entries.values())if(other.id!==item.id)for(const kind of time.warnings(item,other))warnings.push({sessionId:other.id,kind});
   entries.set(item.id,item);return warnings;
  }
  return Object.freeze({
   add:input=>save(input,false),update:input=>save(input,true),
   remove:id=>entries.delete(id),
   list:()=>Array.from(entries.values()).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id)),
   range:(start,end)=>{
    dates.addDays(start,0);dates.addDays(end,0);
    if(start>end)throw new RangeError('Invalid range');
    return Array.from(entries.values()).filter(x=>x.date>=start&&x.date<=end).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
   },
   filter:({patientId,therapistId,start,end}={})=>{
    if(patientId!==undefined&&(typeof patientId!=='string'||!patientId.trim()))throw new RangeError('Invalid patient');
    if(therapistId!==undefined&&(typeof therapistId!=='string'||!therapistId.trim()))throw new RangeError('Invalid therapist');
    if(start!==undefined)dates.addDays(start,0);
    if(end!==undefined)dates.addDays(end,0);
    if(start!==undefined&&end!==undefined&&start>end)throw new RangeError('Invalid range');
    return Array.from(entries.values()).filter(x=>(patientId===undefined||x.patientId===patientId)&&(therapistId===undefined||x.therapistId===therapistId)&&(start===undefined||x.date>=start)&&(end===undefined||x.date<=end)).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
   },
   conflicts:()=>{
    const days=new Map(),result=[];
    for(const item of entries.values()){
     if(!days.has(item.date))days.set(item.date,[]);
     days.get(item.date).push(item);
    }
    for(const items of days.values()){
     items.sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id));
     for(let i=0;i<items.length;i++){
      const end=time.slot(items[i].start,items[i].duration).end;
      for(let j=i+1;j<items.length&&items[j].start<end;j++){
       const [a,b]=items[i].id.localeCompare(items[j].id)<=0?[items[i],items[j]]:[items[j],items[i]];
       for(const kind of time.warnings(a,b))result.push({firstId:a.id,secondId:b.id,kind});
      }
     }
    }
    return result.sort((a,b)=>a.firstId.localeCompare(b.firstId)||a.secondId.localeCompare(b.secondId)||a.kind.localeCompare(b.kind));
   },
   clear:()=>entries.clear()
  });
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramTrainingSchedule=api;
})(globalThis);
