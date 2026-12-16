const test=require('node:test');
const assert=require('node:assert/strict');
const {formatReview,createReview,nativeFileUrl}=require('../js/public-plan-review.js');
const {format}=require('../js/plan-text.js');
const ID='a'.repeat(32);
const payload=(revision=1,title='Synthetic exercise')=>({revision,requiresReview:true,plan:{title:'Synthetic plan',description:'Private description',patientId:'private-id',items:[{title,section:'Warmup',instructions:'Fixture instruction',precautions:'Fixture caution',equipment:'Chair',notes:'Private note',exerciseId:'private-id',sets:2,repetitions:3,durationSeconds:5,restSeconds:2}]}});
test('copy omits private fields and preserves reviewed prescription',()=>{
 const text=formatReview(payload(),1,format);
 assert.match(text,/Synthetic exercise/);assert.match(text,/Fixture instruction/);assert.match(text,/Fixture caution/);
 assert.match(text,/Serie: 2/);assert.match(text,/Powtórzenia: 3/);
 assert.doesNotMatch(text,/Private|private-id/);
});
test('reject mismatched server revision',()=>assert.throws(()=>formatReview(payload(2),1,format)));
test('require review marker',()=>assert.throws(()=>formatReview({...payload(),requiresReview:false},1,format)));
test('reject malformed exercise field',()=>{const p=payload();p.plan.items[0].sets=101;assert.throws(()=>formatReview(p,1,format));});
test('reject sparse exercises',()=>{const p=payload();p.plan.items=Array(1);assert.throws(()=>formatReview(p,1,format));});
test('require approval and clear copy when closed',async()=>{
 const states=[];const review=createReview(async()=>payload(),format,s=>states.push(s));
 assert.throws(()=>review.exportText(true));await review.open(ID,1);
 assert.equal(states.at(-1).state,'ready');assert.throws(()=>review.exportText(false));
 assert.match(review.exportText(true),/Synthetic exercise/);
 review.close();assert.equal(states.at(-1).text,'');assert.throws(()=>review.exportText(true));
});
test('discard late result after closing',async()=>{
 const states=[];let resolve;
 const review=createReview(()=>new Promise(r=>resolve=r),format,s=>states.push(s));
 const pending=review.open(ID,1);review.close();resolve(payload());await pending;
 assert.equal(states.at(-1).state,'closed');assert.throws(()=>review.exportText(true));
});
test('discard old result after opening another review',async()=>{
 const states=[],pending=[];const review=createReview(()=>new Promise(r=>pending.push(r)),format,s=>states.push(s));
 const first=review.open(ID,1),second=review.open(ID,2);
 pending[1](payload(2,'New exercise'));await second;
 pending[0](payload(1,'Old exercise'));await first;
 assert.match(review.exportText(true),/New exercise/);assert.doesNotMatch(review.exportText(true),/Old exercise/);
 assert.equal(states.at(-1).state,'ready');
});
test('failed new request clears prior review',async()=>{
 let fail=false;const states=[];const review=createReview(async()=>{if(fail)throw Error('fixture');return payload();},format,s=>states.push(s));
 await review.open(ID,1);fail=true;await review.open(ID,1);
 assert.equal(states.at(-1).state,'error');assert.throws(()=>review.exportText(true));
});
test('malformed identifier does not invoke fetch',async()=>{
 let calls=0;const states=[];const review=createReview(async()=>{calls++;return payload();},format,s=>states.push(s));
 await review.open('invalid',1);assert.equal(calls,0);assert.equal(states.at(-1).state,'error');
});

test('browser print action requires an approved current review and resets on close',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../js/public-plan-review.js'),'utf8');
 const nodes=new Map();
 function get(id){if(!nodes.has(id))nodes.set(id,{textContent:'',hidden:true,checked:false,disabled:false,isConnected:true,dataset:{},focus(){},addEventListener(type,fn){this[type]=fn;}});return nodes.get(id);}
 get('physio-app').dataset.publicPreviewApi='/fixture-preview';
 let opened=[],blocked=false;
 const context={document:{readyState:'complete',getElementById:get,activeElement:get('fixture-opener')},OC:{requestToken:'fixture-token'},
  PhysioPlanText:{format},PhysioPublicPrint:{open(text){if(blocked)throw Error('fixture');opened.push(text);}},
  fetch:async(url,request)=>{assert.equal(url,'/fixture-preview');assert.equal(request.method,'POST');assert.equal(request.headers.requesttoken,'fixture-token');return {ok:true,json:async()=>payload()};}};
 vm.runInNewContext(source,context);
 const print=get('physio-public-review-print'),confirm=get('physio-public-review-confirm');
 await context.PhysioPublicReview.open({id:ID,revision:1});assert.equal(print.disabled,true);
 print.click();assert.equal(opened.length,0);
 confirm.checked=true;confirm.change();assert.equal(print.disabled,false);
 print.click();assert.equal(opened.length,1);assert.doesNotMatch(opened[0],/Private|private-id/);
 blocked=true;print.click();assert.match(get('physio-public-review-status').textContent,/Nie można/);
 get('physio-public-review-close').click();assert.equal(print.disabled,true);print.click();assert.equal(opened.length,1);
});

test('native file request is bound to the exact reviewed content and revision',async()=>{
 const p=payload(2);p.text=formatReview(p,2,format);p.reviewDigest='b'.repeat(64);
 const states=[];const review=createReview(async()=>p,format,s=>states.push(s));
 await review.open(ID,2);assert.equal(states.at(-1).canSave,true);assert.throws(()=>review.exportFile(false));
 assert.deepEqual(review.exportFile(true),{planId:ID,revision:2,reviewDigest:p.reviewDigest,reviewed:true});
 review.close();assert.throws(()=>review.exportFile(true));
});
test('native save denied when server text or digest does not match local review',async()=>{
 const p=payload();p.text='different text';p.reviewDigest='b'.repeat(64);
 const states=[];const review=createReview(async()=>p,format,s=>states.push(s));
 await review.open(ID,1);assert.equal(states.at(-1).canSave,false);assert.throws(()=>review.exportFile(true));
 p.text=formatReview(p,1,format);p.reviewDigest='invalid';await review.open(ID,1);
 assert.equal(states.at(-1).canSave,false);assert.throws(()=>review.exportFile(true));
});
test('browser submits one explicit native Files save and no patient text or path',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'../js/public-plan-review.js'),'utf8');
 const nodes=new Map();
 function get(id){if(!nodes.has(id))nodes.set(id,{textContent:'',hidden:true,checked:false,disabled:false,isConnected:true,dataset:{},focus(){},addEventListener(type,fn){this[type]=fn;}});return nodes.get(id);}
 get('physio-app').dataset={publicPreviewApi:'/fixture-preview',publicFileApi:'/fixture-file'};
 const p=payload();p.text=formatReview(p,1,format);p.reviewDigest='b'.repeat(64);
 let writes=[],resolve;
 const context={URL,location:{href:'https://example.invalid/apps/physio'},document:{readyState:'complete',getElementById:get,activeElement:get('fixture-opener')},OC:{requestToken:'fixture-token'},PhysioPlanText:{format},
 fetch:async(url,request)=>{if(url==='/fixture-preview')return {ok:true,json:async()=>p};
 assert.equal(url,'/fixture-file');assert.equal(request.headers.requesttoken,'fixture-token');writes.push(JSON.parse(request.body));
 return new Promise(r=>resolve=r);}};
 vm.runInNewContext(source,context);await context.PhysioPublicReview.open({id:ID,revision:1});
 const button=get('physio-public-review-file'),confirm=get('physio-public-review-confirm');
 await button.click();assert.equal(writes.length,0);
 confirm.checked=true;confirm.change();assert.equal(button.disabled,false);
 const saving=button.click();await button.click();assert.equal(writes.length,1);
 assert.deepEqual(writes[0],{planId:ID,revision:1,reviewDigest:p.reviewDigest,reviewed:true});
 resolve({ok:true,json:async()=>({name:'konspekt-fixture.txt',revision:1,shared:false,fileUrl:'/index.php/f/42'})});await saving;
 assert.equal(button.disabled,true);assert.match(get('physio-public-review-status').textContent,/Zapisano plik/);
 const link=get('physio-public-review-file-link');assert.equal(link.hidden,false);assert.equal(link.href,'https://example.invalid/index.php/f/42');
 await button.click();assert.equal(writes.length,1);get('physio-public-review-close').click();assert.equal(link.hidden,true);
});

test('native file handoff accepts only same-origin HTTP(S) navigation',()=>{
 const base='https://example.invalid/apps/physio';
 assert.equal(nativeFileUrl('/index.php/f/42',base),'https://example.invalid/index.php/f/42');
 for(const url of ['https://other.invalid/f/42','//other.invalid/f/42','javascript:void(0)','https://user:pass@example.invalid/f/42','data:text/plain,x',''])assert.equal(nativeFileUrl(url,base),null);
});
