/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function timestamp(s){
 if(!/^\d{8}T\d{6}Z$/.test(s))throw new Error('Unsupported calendar time');
 const iso=s.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,'$1-$2-$3T$4:$5:$6Z');
 const d=new Date(iso);
 if(!Number.isFinite(+d)||d.toISOString()!==iso.replace('Z','.000Z'))throw new Error('Invalid calendar time');
 return iso;
}
function parse(rows,therapist){
 if(!Array.isArray(rows)||rows.length>10000||typeof therapist!=='string'||!therapist)throw new Error('Invalid calendar input');
 const events=[],unresolved=[];
 for(const row of rows){
  try{
   if(typeof row.calendarData!=='string'||row.calendarData.length>1048576)throw new Error('Invalid resource');
   const lines=row.calendarData.replace(/\r?\n[ \t]/g,'').split(/\r?\n/);
   let props=null,depth=0,index=0;
   for(const line of lines){
    if(line==='BEGIN:VEVENT'){if(props)throw new Error('Nested event');props=new Map();depth=0;continue;}
    if(!props)continue;
    if(line==='END:VEVENT'){
     if(depth)throw new Error('Invalid component');
     const p=props;props=null;
     if(p.get('STATUS')==='CANCELLED'||p.get('TRANSP')==='TRANSPARENT')continue;
     if(['RRULE','RDATE','EXDATE','DURATION'].some(k=>p.has(k)))throw new Error('Requires recurrence expansion');
     if(p.has('RECURRENCE-ID'))timestamp(p.get('RECURRENCE-ID'));
     const start=timestamp(p.get('DTSTART')||''),end=timestamp(p.get('DTEND')||'');
     if(start>=end)throw new Error('Invalid interval');
     events.push({id:row.href+'#'+index++,mode:'external',therapist,start,end,patients:[]});
     continue;
    }
    if(line.startsWith('BEGIN:')){depth++;continue;}
    if(line.startsWith('END:')){depth--;if(depth<0)throw new Error('Invalid component');continue;}
    if(depth)continue;
    const colon=line.indexOf(':');if(colon<0)continue;
    const key=line.slice(0,colon).split(';')[0].toUpperCase();
    if(['DTSTART','DTEND','STATUS','TRANSP','RRULE','RDATE','EXDATE','RECURRENCE-ID','DURATION'].includes(key)){
     if(pDuplicate(props,key))throw new Error('Duplicate property');
     props.set(key,line.slice(colon+1));
    }
   }
   if(props)throw new Error('Unclosed event');
  }catch(e){unresolved.push({href:row.href,reason:e.message});}
 }
 return {events,unresolved,complete:unresolved.length===0};
}
function pDuplicate(p,k){return p.has(k);}
const api=Object.freeze({parse});
if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioProgramCalendarBusy=api;
})(globalThis);
