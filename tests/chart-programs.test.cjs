const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const node=()=>({children:[],dataset:{},selectedIndex:0,append(n){this.children.push(n)},replaceChildren(...nodes){this.children=nodes}});
const nodes={};
const panel=()=>({...node(),querySelector(key){return nodes[key]??=node()}});
const chart=panel(),sessions=panel();
chart.scrollIntoView=()=>{};
chart.dataset={manage:"yes",api:'/chart/PATIENTID',plans:'/templates',page:'/plans'};
const context={document:{getElementById:id=>id==='chart-programs'?chart:sessions,createElement:node},
 URL,location:new URL('https://example.test/'),OC:{requestToken:'test'},Option:function(){}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../apps/nextcloud_patients/js/therapy-history.js','utf8'),context);
(async()=>{
 const pid='a'.repeat(32),source='b'.repeat(32);
 context.PatientTherapyHistory.reset(pid);
 let resolve;
 context.fetch=()=>new Promise(done=>{resolve=done});
 const pending=nodes['[data-refresh]'].onclick();
 context.PatientTherapyHistory.reset('c'.repeat(32));
 resolve({ok:true,json:async()=>({items:[{plan:{title:'private',items:[]}}]})});
 await pending;
 assert.equal(nodes['[data-history]'].children.length,0);
 context.fetch=async()=>({ok:true,json:async()=>[{id:source,title:'Test',revision:4,items:[]}]});
 await nodes['[data-fetch]'].onclick();
 context.PatientTherapyHistory.attach({id:pid,kind:'visit',eventDate:'2026-01-01'},'Wizyta');
 nodes.input.value=' Program ';
 let sent;
 context.fetch=async(url,options)=>{
  sent=[url.pathname,options.method,JSON.parse(options.body)];
  return {ok:true,json:async()=>({id:'d'.repeat(32)})};
 };
 await nodes['[data-start]'].onclick();
 assert.deepEqual(sent,['/chart/'+'c'.repeat(32),'POST',{source,resultIds:[],revision:4,title:'Program',visitId:pid}]);
 assert.equal(nodes['[data-editor]'].hidden,true);
})().catch(error=>{console.error(error);process.exitCode=1});
