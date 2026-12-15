const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const test=require('node:test');
test('inbox commits successful page offsets and recovers failed reads',async()=>{
 const nodes=new Map(),pending=[];
 function element(){return {children:[],textContent:'',hidden:false,disabled:false,dataset:{},append(n){this.children.push(n);},replaceChildren(){this.children=[];},addEventListener(k,f){this[k]=f;},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 const root=get('physio-app');root.dataset.grantsApi='/fixture';
 const status=get('physio-inbox-status');status.parentNode=element();
 const doc={readyState:'complete',getElementById:get,createElement:element};
 const window={addEventListener(){}};
 const location={hash:'',href:'https://example.test/'};
 const fetch=url=>new Promise(resolve=>pending.push({url,resolve}));
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/plan-grants.js'),'utf8'),{document:doc,window,location,fetch,OC:{requestToken:'fixture'}});
 const prev=get('physio-inbox-prev'),next=get('physio-inbox-next'),refresh=get('physio-inbox-refresh'),retry=status.parentNode.children[0];
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 const reply=async(p,ok=true,items=[])=>{p.resolve({ok,status:503,json:async()=>({items,hasMore:true})});await wait();};
 assert.equal(pending[0].url,'/fixture/incoming?offset=0');assert.equal(next.disabled,true);
 await reply(pending.shift());assert.match(status.textContent,/Strona 1/);assert.equal(prev.disabled,true);
 next.click();assert.equal(pending[0].url,'/fixture/incoming?offset=50');next.click();assert.equal(pending.length,1);
 await reply(pending.shift(),false);assert.equal(retry.hidden,false);assert.equal(next.disabled,true);
 retry.click();assert.equal(pending[0].url,'/fixture/incoming?offset=0');await reply(pending.shift());
 next.click();await reply(pending.shift());assert.match(status.textContent,/Strona 2/);assert.equal(prev.disabled,false);
 next.click();const old=pending.shift();refresh.click();await reply(pending.shift());await reply(old);
 assert.match(status.textContent,/Strona 1/);assert.equal(prev.disabled,true);assert.equal(retry.hidden,true);
});
