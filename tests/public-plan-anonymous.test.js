/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {createHash}=require('node:crypto');
const check=require('../scripts/check-public-plan.cjs');

test('anonymous download checks content, password challenge and withdrawal independently',async t=>{
 const text='Synthetic exercise';
 const digest=createHash('sha256').update(text).digest('hex');
 let status=200,location='',requests=0;
 const server=http.createServer((req,res)=>{
  requests++;
  assert.equal(req.headers.cookie,undefined);
  assert.equal(req.headers.authorization,undefined);
  res.writeHead(status,location?{location}:{});
  res.end(status===200?text:'');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.close();server.closeAllConnections();});
 const url='http://127.0.0.1:'+server.address().port+'/s/example/download';
 assert(await check('open',url,digest));
 assert(!await check('open',url,'0'.repeat(64)));
 assert(!await check('protected',url));
 assert(!await check('withdrawn',url));
 status=302;
 location='/s/example/authenticate';
 assert(await check('protected',url));
 location='/login';
 assert(!await check('protected',url));
 location='https://example.invalid/s/example/authenticate';
 assert(!await check('protected',url));
 assert.equal(requests,7);
 location='';
 status=403;
 assert(await check('protected',url));
 assert(!await check('withdrawn',url));
 status=404;
 assert(await check('withdrawn',url));
 assert(!await check('protected',url));
 assert(!await check('open',url,digest));
 assert(!await check('open','http://example.invalid/',digest));
});
