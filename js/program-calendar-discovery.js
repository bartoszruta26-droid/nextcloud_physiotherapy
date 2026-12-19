/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const DAV='DAV:', CAL='urn:ietf:params:xml:ns:caldav';
 const children=(n,ns,name)=>Array.from(n.children).filter(x=>x.namespaceURI===ns&&x.localName===name);
 const first=(n,ns,name)=>children(n,ns,name)[0];
 function parse(xml,base){
  if(xml.length>2000000||/<!DOCTYPE/i.test(xml))throw new Error('Invalid DAV response');
  const doc=new root.DOMParser().parseFromString(xml,'application/xml');
  if(doc.getElementsByTagName('parsererror').length||doc.documentElement.namespaceURI!==DAV||doc.documentElement.localName!=='multistatus')throw new Error('Invalid DAV XML');
  const result=[];
  for(const response of children(doc.documentElement,DAV,'response')){
   const href=first(response,DAV,'href')?.textContent;
   if(!href)continue;
   const url=new URL(href,base);
   if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname)||url.pathname===base.pathname||url.search||url.hash)continue;
   const relative=url.pathname.slice(base.pathname.length).replace(/\/$/,'');
   if(!relative||relative.includes('/'))continue;
   const props=children(response,DAV,'propstat').filter(p=>/\s200\s/.test(first(p,DAV,'status')?.textContent||'')).map(p=>first(p,DAV,'prop')).filter(Boolean);
   const get=(ns,name)=>props.map(p=>first(p,ns,name)).find(Boolean);
   if(!get(DAV,'resourcetype')||!first(get(DAV,'resourcetype'),CAL,'calendar'))continue;
   const components=get(CAL,'supported-calendar-component-set');
   if(components&&!children(components,CAL,'comp').some(c=>c.getAttribute('name')==='VEVENT'))continue;
   const privileges=get(DAV,'current-user-privilege-set');
   const names=privileges?children(privileges,DAV,'privilege').flatMap(p=>Array.from(p.children).filter(c=>c.namespaceURI===DAV).map(c=>c.localName)):[];
   const all=names.includes('all'),write=all||names.includes('write');
   result.push({uri:relative,name:get(DAV,'displayname')?.textContent||relative,canCreate:write||names.includes('bind'),canUpdate:write||names.includes('write-content'),canDelete:write||names.includes('unbind')});
  }
  return result;
 }
 async function discover({base,principal,requestToken,fetcher=root.fetch.bind(root)}){
  if(typeof principal!=='string'||!principal||principal==='.'||principal==='..'||/[\/\\\x00-\x1f]/.test(principal))throw new Error('Invalid principal');
  const url=new URL(base,root.location.origin);
  if(url.origin!==root.location.origin||url.search||url.hash||!url.pathname.endsWith('/remote.php/dav/calendars/'))throw new Error('Invalid DAV base');
  url.pathname+=encodeURIComponent(principal)+'/';
  const body='<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:displayname/><d:resourcetype/><d:current-user-privilege-set/><c:supported-calendar-component-set/></d:prop></d:propfind>';
  const response=await fetcher(url.href,{method:'PROPFIND',headers:{Depth:'1','Content-Type':'application/xml',requesttoken:requestToken},body,credentials:'same-origin',redirect:'error',cache:'no-store'});
  if(response.status!==207)throw new Error('Calendar discovery failed: '+response.status);
  return parse(await response.text(),url);
 }
 const api=Object.freeze({discover,parse});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarDiscovery=api;
})(globalThis);
