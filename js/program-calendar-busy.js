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
function dateOnly(s,zone){
 if(!/^\d{8}$/.test(s)||typeof zone!=='string'||!zone)throw new Error('All-day event requires calendar timezone');
 const y=+s.slice(0,4),m=+s.slice(4,6),d=+s.slice(6,8);
 const target=Date.UTC(y,m-1,d);
 if(new Date(target).toISOString().slice(0,10).replace(/-/g,'')!==s)throw new Error('Invalid calendar date');
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const matches=[];
 for(let t=target-15*3600000;t<=target+15*3600000;t+=60000){
  const p=Object.fromEntries(fmt.formatToParts(t).map(x=>[x.type,x.value]));
  if(+p.year===y&&+p.month===m&&+p.day===d&&+p.hour===0&&+p.minute===0&&+p.second===0)matches.push(t);
 }
 if(matches.length!==1)throw new Error('Ambiguous calendar midnight');
 return new Date(matches[0]).toISOString().replace('.000Z','Z');
}
function parse(rows,therapist,zone){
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
     const a=p.get('DTSTART')||'',b=p.get('DTEND')||'';
     const allDay=/^\d{8}$/.test(a);
     const start=allDay?dateOnly(a,zone):timestamp(a),end=allDay?dateOnly(b,zone):timestamp(b);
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
