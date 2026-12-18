(function(root){
'use strict';
const DAV='DAV:', CAL='urn:ietf:params:xml:ns:caldav';
async function query({calendarUrl,from,until,requestToken,fetcher=root.fetch.bind(root)}){
 const url=new URL(calendarUrl,root.location.origin);
 if(url.origin!==root.location.origin||url.search||url.hash||!url.pathname.includes('/remote.php/dav/calendars/')||!url.pathname.endsWith('/'))throw new Error('Invalid calendar URL');
 const a=new Date(from),b=new Date(until);
 if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a||b-a>366*86400000)throw new Error('Invalid time range');
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const body='<c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:getetag/><c:calendar-data><c:expand start="'+stamp(a)+'" end="'+stamp(b)+'"/></c:calendar-data></d:prop><c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT"><c:time-range start="'+stamp(a)+'" end="'+stamp(b)+'"/></c:comp-filter></c:comp-filter></c:filter></c:calendar-query>';
 const response=await fetcher(url.href,{method:'REPORT',headers:{Depth:'1','Content-Type':'application/xml; charset=utf-8',requesttoken:requestToken},body,credentials:'same-origin',redirect:'error',cache:'no-store'});
 if(response.status!==207)throw new Error('Calendar query failed: '+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let xml='',size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16*1024*1024)throw new Error('Calendar response too large');xml+=decoder.decode(value,{stream:true});}xml+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('Unexpected XML declaration');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.getElementsByTagName('parsererror').length||doc.documentElement.namespaceURI!==DAV||doc.documentElement.localName!=='multistatus')throw new Error('Invalid DAV response');
 const rows=[];
 for(const node of doc.getElementsByTagNameNS(DAV,'response')){
  const href=node.getElementsByTagNameNS(DAV,'href')[0]?.textContent;
  if(!href)throw new Error('Missing DAV resource href');
  const target=new URL(href,url);
  if(target.origin!==url.origin||!target.pathname.startsWith(url.pathname)||target.search||target.hash)throw new Error('Unexpected DAV resource');
  let found=false;
  for(const prop of node.getElementsByTagNameNS(DAV,'propstat')){
   if(!/\s200(?:\s|$)/.test(prop.getElementsByTagNameNS(DAV,'status')[0]?.textContent||''))continue;
   const etag=prop.getElementsByTagNameNS(DAV,'getetag')[0]?.textContent;
   const data=prop.getElementsByTagNameNS(CAL,'calendar-data')[0]?.textContent;
   if(etag&&data){rows.push({href:target.pathname,etag,calendarData:data});found=true;}
  }
  if(!found)throw new Error('Incomplete calendar resource');
  if(rows.length>10000)throw new Error('Too many calendar resources');
 }
 return rows;
}
root.PhysioProgramCalendarQuery=Object.freeze({query});
})(globalThis);
