/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function segment(value){
  if(typeof value!=='string'||!value||value==='.'||value==='..'||/[\/\\\x00-\x1f]/.test(value))throw new Error('Invalid DAV segment');
  return encodeURIComponent(value);
 }
 async function provision({base,principal,calendarId,requestToken,fetcher=root.fetch.bind(root)}){
  if(!/^physio-[a-f0-9]{32}$/.test(calendarId))throw new Error('Invalid therapy calendar ID');
  const url=new URL(base,root.location.origin);
  if(url.origin!==root.location.origin||url.search||url.hash||!url.pathname.endsWith('/remote.php/dav/calendars/'))throw new Error('Invalid DAV base');
  url.pathname+=segment(principal)+'/'+segment(calendarId)+'/';
  const body='<?xml version="1.0"?><c:mkcalendar xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:set><d:prop><d:displayname>Physiotherapy</d:displayname><c:supported-calendar-component-set><c:comp name="VEVENT"/></c:supported-calendar-component-set></d:prop></d:set></c:mkcalendar>';
  const response=await fetcher(url.href,{method:'MKCALENDAR',headers:{'Content-Type':'application/xml; charset=utf-8','If-None-Match':'*',requesttoken:requestToken},body,credentials:'same-origin',redirect:'error',cache:'no-store'});
  if(response.status===201)return {state:'created',calendarId};
  if([405,409,412].includes(response.status))return {state:'conflict',calendarId};
  if([401,403].includes(response.status))return {state:'denied',calendarId};
  throw new Error('Calendar provisioning failed: '+response.status);
 }
 const api=Object.freeze({provision});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarProvision=api;
})(globalThis);
