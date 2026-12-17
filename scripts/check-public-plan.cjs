/* SPDX-License-Identifier: MIT */
'use strict';
const {createHash}=require('node:crypto');

// The direct download URL is a secret. Never put it in argv or diagnostics.
async function check(mode,address,digest){
 const url=new URL(address);
 if(url.protocol!=='https:' && !(url.protocol==='http:' && url.hostname==='127.0.0.1'))return false;
 if(url.username||url.password||url.hash||!['open','protected','withdrawn'].includes(mode))return false;
 if(mode==='open'&&!/^[a-f0-9]{64}$/.test(digest||''))return false;
 const res=await fetch(url,{credentials:'omit',redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
 try{
  if(mode==='withdrawn')return [404,410].includes(res.status);
  if(mode==='protected'){
   if([401,403].includes(res.status))return true;
   if(![302,303].includes(res.status)||!res.headers.has('location'))return false;
   const dest=new URL(res.headers.get('location'),url);
   return dest.origin===url.origin && !dest.username && !dest.password &&
    dest.pathname===url.pathname.replace(/\/download\/?$/,'/authenticate') && url.pathname.endsWith('/download');
  }
  if(res.status!==200||!res.body)return false;
  const hash=createHash('sha256');
  let size=0;
  for await(const chunk of res.body){
   size+=chunk.length;
   if(size>1048576)return false;
   hash.update(chunk);
  }
  return size>0 && hash.digest('hex')===digest;
 }finally{
  if(res.body&&!res.bodyUsed)await res.body.cancel();
 }
}
module.exports=check;
if(require.main===module){
 const input=require('node:fs').readFileSync(0,'utf8').trim();
 check(process.argv[2],input,process.argv[3]).catch(()=>false).then(ok=>{
  console.log(ok?'OK':'Unconfirmed');
  process.exitCode=ok?0:1;
 });
}
