/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function create({base,principal,calendar,uid,requestToken,fetcher=root.fetch.bind(root)}){
  const segment=v=>{if(typeof v!=='string'||!v||v==='.'||v==='..'||/[\/\\\x00-\x1f]/.test(v))throw new Error('Invalid DAV segment');return encodeURIComponent(v);};
  const origin=root.location.origin;
  const endpoint=new URL(base,origin);
  if(endpoint.origin!==origin||endpoint.search||endpoint.hash||!endpoint.pathname.endsWith('/remote.php/dav/calendars/'))throw new Error('Invalid DAV endpoint');
  const url=endpoint.href+segment(principal)+'/'+segment(calendar)+'/'+segment(uid)+'.ics';
  async function send(method,headers={},body){
   return fetcher(url,{method,headers:{...headers,requesttoken:requestToken},body,credentials:'same-origin',redirect:'error',cache:'no-store'});
  }
  async function read(){
   const r=await send('GET');
   return {status:r.status,etag:r.headers.get('ETag'),content:r.status===200?await r.text():undefined};
  }
  async function write({action,headers,content}){
   if(!['create','update','delete'].includes(action))throw new Error('Invalid action');
   const conditional=action==='create'?{'If-None-Match':'*'}:{'If-Match':headers?.['If-Match']};
   if(action!=='create'&&!/^"[\x21\x23-\x7e]+"$/.test(conditional['If-Match']||''))throw new Error('Missing strong ETag');
   if(action!=='delete'&&(typeof content!=='string'||content.length>262144))throw new Error('Invalid calendar content');
   const r=await send(action==='delete'?'DELETE':'PUT',{...conditional,...(action==='delete'?{}:{'Content-Type':'text/calendar; charset=utf-8'})},action==='delete'?undefined:content);
   return {status:r.status,etag:r.headers.get('ETag')};
  }
  return Object.freeze({read,write});
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramCalendarCalDav=api;
})(globalThis);
