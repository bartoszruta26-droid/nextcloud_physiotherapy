const assert=require('node:assert/strict');
const {queue,Player}=require('../js/plan-player-core.js');
const q=queue({items:[{title:'A',sets:2,repetitions:3,durationSeconds:5,restSeconds:2},{title:'B',durationSeconds:0}]});
assert.deepEqual(q.map(x=>[x.kind,x.seconds]),[['exercise',5],['rest',2],['exercise',5],['rest',2],['exercise',0]]);
assert.equal(q[2].set,2);assert.equal(q[0].repetitions,3);
assert.throws(()=>queue({items:[{title:'A',sets:101}]}));
assert.throws(()=>queue({items:[]}));
let t=0;const p=new Player(q,()=>t);p.start();t=2000;p.pause();assert.equal(p.remaining,3000);assert.equal(p.state,'paused');t=5000;p.start();t=8000;p.tick();assert.equal(p.state,'elapsed');assert.equal(p.index,0);p.next();assert.equal(p.state,'ready');assert.equal(p.remaining,2000);p.next();p.next();p.next();p.start();assert.equal(p.state,'manual');p.next();assert.equal(p.state,'finished');p.reset();assert.equal(p.index,0);
console.log('Plan player tests OK');

const repeated={title:'R',durationSeconds:3,restSeconds:2};assert.deepEqual(queue({items:[repeated,repeated]}).map(x=>x.kind),['exercise','rest','exercise']);
let now=0;const back=new Player(q,()=>now);assert.deepEqual(back.progress(),{completed:0,total:5,remainingTimedMs:14000,manualRemaining:1});back.start();now=1000;assert.equal(back.progress().remainingTimedMs,13000);back.next();assert.equal(back.previous(),true);assert.equal(back.remaining,5000);assert.equal(back.state,'ready');assert.equal(back.previous(),false);back.start();now=3000;back.restart();assert.equal(back.remaining,5000);assert.equal(back.state,'ready');assert.equal(back.seek(-1),false);assert.equal(back.seek(5),false);for(let i=0;i<5;i++)back.next();assert.deepEqual(back.progress(),{completed:5,total:5,remainingTimedMs:0,manualRemaining:0});assert.equal(back.previous(),true);assert.equal(back.state,'ready');

// Technical playback state only; no change to exercise prescriptions.
const original=[{kind:'exercise',title:'Synthetic',seconds:5}];
let clock=0;const isolated=new Player(original,()=>clock);
original[0].seconds=99;original.push({seconds:10});
assert.equal(isolated.steps.length,1);assert.equal(isolated.current().seconds,5);
isolated.start();clock=5000;isolated.tick();assert.equal(isolated.state,'elapsed');
isolated.next();assert.equal(isolated.state,'finished');assert.equal(isolated.current(),null);
isolated.reset();assert.equal(isolated.state,'ready');assert.equal(isolated.remaining,5000);
for(const value of [-1,0.5,NaN,Infinity,'5',86401])assert.throws(()=>new Player([{seconds:value}],()=>0));
assert.throws(()=>new Player([null],()=>0));
const zero=new Player([{seconds:0}],()=>0);zero.start();assert.equal(zero.state,'manual');zero.next();assert.equal(zero.state,'finished');

// Run the canonical clock regression once as part of existing CI.
require('./plan-player-clock.test.js');

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const uiScript=fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8');
test('closing the player restores the opening control only while it is still attached',()=>{
 const nodes=new Map();
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,isConnected:true,checked:false,textContent:'',hidden:true,
   addEventListener(_type,fn){this.click=fn;},
   focus(){this.focusCalls=(this.focusCalls??0)+1;doc.activeElement=this;},
   contains(n){return n===this||n?.id.startsWith('physio-player-');}});
  return nodes.get(id);
 }};
 const window={addEventListener(){}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>0},setInterval(){return 1;},clearInterval(){}});
 const opener=doc.getElementById('synthetic-plan-opener');
 const title=doc.getElementById('physio-player-title');
 const close=doc.getElementById('physio-player-close');
 const root=doc.getElementById('physio-plan-player');
 const plan={items:[{title:'Synthetic exercise',durationSeconds:5}]};
 opener.focus();
 window.PhysioPlayerUI.open(plan);
 assert.equal(doc.activeElement,title);
 assert.equal(root.hidden,false);
 close.focus();close.click();
 assert.equal(root.hidden,true);
 assert.equal(doc.activeElement,opener);
 opener.focus();
 window.PhysioPlayerUI.open(plan);
 opener.isConnected=false;
 const calls=opener.focusCalls;
 close.click();
 assert.equal(opener.focusCalls,calls);
 assert.equal(doc.activeElement,doc.getElementById('physio-plans-title'));
 opener.isConnected=true;
 opener.focus();
 window.PhysioPlayerUI.open(plan);
 opener.disabled=true;
 close.click();
 assert.equal(doc.activeElement,doc.getElementById('physio-plans-title'));
});

test('optional speech never blocks the player and uses only local Polish voices',()=>{
 const nodes=new Map(),events={},spoken=[];let voices=[],failure=false,cancelFailure=false,timers=0;
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,checked:false,textContent:'',hidden:true,addEventListener(type,fn){this[type]=fn;},focus(){},contains(){return false;}});
  return nodes.get(id);
 }};
 const synth={getVoices:()=>voices,cancel(){if(cancelFailure)throw Error('fixture');},speak(u){if(failure)throw Error('fixture');spoken.push(u);},addEventListener(type,fn){events[type]=fn;}};
 const window={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},addEventListener(){}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>0},setInterval(){timers++;return 1;},clearInterval(){}});
 const get=id=>doc.getElementById('physio-player-'+id),plan={items:[{title:'Synthetic exercise',notes:'private note',durationSeconds:5}]};
 get('voice').checked=true;window.PhysioPlayerUI.open(plan);assert.match(get('voice-status').textContent,/Brak/);
 voices=[{localService:false,lang:'pl-PL'},{localService:true,lang:'en-US'},{localService:true,lang:'pl-PL'}];events.voiceschanged();
 assert.match(get('voice-status').textContent,/Dostępny/);get('start').click();assert.equal(spoken.length,1);assert.equal(spoken[0].text,'Synthetic exercise');assert.equal(spoken[0].voice,voices[2]);assert.equal(timers,1);
 spoken[0].onerror();assert.match(get('voice-status').textContent,/Nie można/);
 get('reset').click();get('voice').change();spoken[0].onerror();assert.match(get('voice-status').textContent,/Dostępny/);
 get('reset').click();failure=true;get('start').click();assert.match(get('voice-status').textContent,/Nie można/);assert.equal(timers,2);
 cancelFailure=true;get('pause').click();assert.match(get('status').textContent,/Pauza/);
 get('voice').checked=false;get('voice').change();assert.equal(get('voice-status').textContent,'');get('close').click();
 assert.equal(doc.getElementById('physio-plan-player').hidden,true);
});

{
const nodeTest=require('node:test');
for(const [name,steps] of [
 ['leading hole',Array(2)],['middle hole',[{seconds:1},,{seconds:2}]],['trailing hole',Object.assign(Array(2),{0:{seconds:1}})],['multiple holes',Object.assign(Array(5),{0:{seconds:1},4:{seconds:2}})],['explicit undefined',[{seconds:1},undefined]],['explicit null',[{seconds:1},null]]
])nodeTest('player rejects '+name,()=>assert.throws(()=>new Player(steps,()=>0),/Nieprawidłowy czas kroku/));
nodeTest('valid zero step preserved',()=>{const p=new Player([{seconds:0}],()=>0);assert.equal(p.current().seconds,0);p.start();assert.equal(p.state,'manual');});
nodeTest('last dense step seekable',()=>{const p=new Player([{seconds:1},{seconds:2}],()=>0);assert.equal(p.seek(1),true);assert.equal(p.remaining,2000);});
nodeTest('input snapshot independent',()=>{const steps=[{seconds:1},{seconds:2}];const p=new Player(steps,()=>0);delete steps[1];assert.equal(p.seek(1),true);assert.equal(p.remaining,2000);});
nodeTest('queue rejects sparse plan',()=>assert.throws(()=>queue({items:[{title:'A'},, {title:'B'}]}),/Brak nazwy ćwiczenia/));
}

{
const textTest=require('node:test');
const fields=['section','instructions','precautions','notes'];
for(const field of fields)textTest('omit non-string '+field,()=>{
 const item={title:'Synthetic',[field]:{description:'not text'}};
 assert.equal(queue({items:[item]})[0][field],'');
});
textTest('omit numeric notes',()=>assert.equal(queue({items:[{title:'Synthetic',notes:42}]})[0].notes,''));
textTest('omit array precautions',()=>assert.equal(queue({items:[{title:'Synthetic',precautions:['one','two']}]})[0].precautions,''));
textTest('omit boolean instructions',()=>assert.equal(queue({items:[{title:'Synthetic',instructions:true}]})[0].instructions,''));
textTest('missing descriptions remain empty',()=>{const q=queue({items:[{title:'Synthetic'}]})[0];assert.deepEqual(fields.map(k=>q[k]),['','','','']);});
textTest('preserve valid multilingual text',()=>{const q=queue({items:[{title:'Synthetic',section:'Rozgrzewka',instructions:'A\nB',precautions:'Uwaga',notes:'Zażółć'}]})[0];assert.deepEqual(fields.map(k=>q[k]),['Rozgrzewka','A\nB','Uwaga','Zażółć']);});
textTest('preserve dose and input snapshot',()=>{const item=Object.freeze({title:'Synthetic',sets:2,repetitions:5,durationSeconds:7,restSeconds:3,notes:'Fixture'});const q=queue({items:[item]});assert.deepEqual(q.map(x=>[x.kind,x.seconds]),[['exercise',7],['rest',3],['exercise',7]]);assert.equal(q[2].notes,'Fixture');assert.equal(q[0].repetitions,5);assert.equal(item.notes,'Fixture');});
}

{
const progressTest=require('node:test');
const fixture=()=>{let now=0;const p=new Player([{seconds:5},{seconds:0},{seconds:3}],()=>now);return {p,set(v){now=v;}};};
progressTest('progress does not copy remaining steps',()=>{const {p}=fixture();assert.equal(Object.isFrozen(p.steps),true);assert.equal(p.progress().remainingTimedMs,8000);});
progressTest('initial progress',()=>{const {p}=fixture();assert.deepEqual(p.progress(),{completed:0,total:3,remainingTimedMs:8000,manualRemaining:1});});
progressTest('running progress',()=>{const {p,set}=fixture();p.start();set(2000);assert.equal(p.progress().remainingTimedMs,6000);});
progressTest('paused progress',()=>{const {p,set}=fixture();p.start();set(1000);p.pause();set(10000);assert.equal(p.progress().remainingTimedMs,7000);});
progressTest('elapsed progress',()=>{const {p,set}=fixture();p.start();set(5000);assert.equal(p.progress().remainingTimedMs,3000);});
progressTest('manual step',()=>{const {p}=fixture();p.next();p.start();assert.deepEqual(p.progress(),{completed:1,total:3,remainingTimedMs:3000,manualRemaining:1});});
progressTest('last step',()=>{const {p}=fixture();p.seek(2);assert.deepEqual(p.progress(),{completed:2,total:3,remainingTimedMs:3000,manualRemaining:0});});
progressTest('finished',()=>{const {p}=fixture();p.seek(2);p.next();assert.deepEqual(p.progress(),{completed:3,total:3,remainingTimedMs:0,manualRemaining:0});});
progressTest('backward seek restores remaining totals',()=>{const {p}=fixture();p.seek(2);p.previous();p.previous();assert.equal(p.progress().remainingTimedMs,8000);});
progressTest('large synthetic queue',()=>{const p=new Player(Array.from({length:19999},(_,i)=>({seconds:i%2?0:1})),()=>0);assert.deepEqual(p.progress(),{completed:0,total:19999,remainingTimedMs:10000000,manualRemaining:9999});});
}

test('player rendering keeps countdown and progress on one clock snapshot',()=>{
 const nodes=new Map();let now=0,reads=0,intervalCallback;
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,checked:false,textContent:'',hidden:true,addEventListener(type,fn){this[type]=fn;},focus(){},contains(){return false;}});
  return nodes.get(id);
 }};
 const window={addEventListener(){}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now(){reads++;return now;}},setInterval(fn){intervalCallback=fn;return 1;},clearInterval(){}});
 const get=id=>doc.getElementById('physio-player-'+id);
 window.PhysioPlayerUI.open({items:[{title:'Synthetic',durationSeconds:2}]});
 get('start').click();
 now=1001;reads=0;intervalCallback();
 assert.equal(reads,1);
 assert.equal(get('clock').textContent,'0:01');
 assert.match(get('remaining').textContent,/0 min 1 s/);
 now=2000;reads=0;intervalCallback();
 assert.equal(reads,1);
 assert.equal(get('clock').textContent,'0:00');
 assert.equal(get('pause').disabled,true);
 assert.match(get('status').textContent,/Czas minął/);
});

test('repeat reads only the title and expiry cancels once',()=>{
 const nodes=new Map(),spoken=[];
 let now=0,tick,cancels=0,voices=[{lang:'pl',localService:false}];
 const document={hidden:false,addEventListener(k,f){this[k]=f;},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{addEventListener(k,f){this[k]=f;},focus(){}});
  return nodes.get(id);
 }};
 const speechSynthesis={getVoices:()=>voices,speak:u=>spoken.push(u),cancel(){cancels++;},addEventListener(k,f){this[k]=f;}};
 const window={speechSynthesis,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},addEventListener(){}};
 vm.runInNewContext(uiScript,{document,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>now},setInterval(f){tick=f;return 1;},clearInterval(){}});
 const get=id=>document.getElementById('physio-player-'+id),repeat=get('repeat-voice');
 window.PhysioPlayerUI.open({items:[{title:'Marsz',notes:'private',durationSeconds:2}]});
 assert.equal(repeat.disabled,true);
 get('voice').checked=true;get('voice').change();
 assert.equal(repeat.disabled,true);repeat.click();assert.equal(spoken.length,0);
 voices=[{lang:'pl-PL',localService:true}];speechSynthesis.voiceschanged();
 assert.equal(repeat.disabled,false);
 get('start').click();now=1000;tick();repeat.click();
 assert.deepEqual(spoken.map(u=>u.text),['Marsz','Marsz']);
 spoken[0].onerror();assert.equal(get('voice-status').textContent,'Odczytywanie…');
 const before=cancels;now=2000;tick();tick();
 assert.equal(cancels,before+1);assert.equal(get('clock').textContent,'0:00');
 spoken[1].onerror();assert.equal(get('voice-status').textContent,'Odczyt zatrzymany.');
 document.hidden=true;document.visibilitychange();assert.equal(repeat.disabled,true);
 repeat.click();assert.equal(spoken.length,2);
 document.hidden=false;document.visibilitychange();assert.equal(repeat.disabled,false);
 get('next').click();assert.equal(repeat.disabled,true);
});

 test('cached progress matches reference totals at every seek position',()=>{
 const steps=Array.from({length:257},(_,i)=>({seconds:i%7}));
 const player=new Player(steps,()=>0);
 for(let i=steps.length-1;i>=0;i--){player.seek(i);const tail=steps.slice(i);assert.deepEqual(player.progress(),{completed:i,total:steps.length,remainingTimedMs:tail.reduce((n,s)=>n+s.seconds*1000,0),manualRemaining:tail.filter(s=>s.seconds===0).length});}
 });

require('node:test')('cached progress uses immutable step snapshots',()=>{const input=[{seconds:5},{seconds:0}];const p=new Player(input,()=>0);input[0].seconds=99;assert.equal(Reflect.set(p.steps[0],'seconds',99),false);assert.equal(Reflect.set(p,'steps',[]),false);assert.equal(p.progress().remainingTimedMs,5000);assert.equal(p.progress().manualRemaining,1);});


{
const regression=require('node:test');
regression('maximum legal plan produces 19999 steps',()=>assert.equal(queue({items:Array.from({length:100},()=>({title:'Synthetic',sets:100,restSeconds:1}))}).length,19999));
regression('oversized direct player queue rejected',()=>assert.throws(()=>new Player(Array.from({length:20000},()=>({seconds:1})),()=>0)));
regression('timed progress cache cannot be replaced',()=>{const p=new Player([{seconds:1}],()=>0);assert.equal(Reflect.set(p,'timedSuffix',[999]),false);assert.equal(p.progress().remainingTimedMs,1000);});
regression('manual progress cache cannot be replaced',()=>{const p=new Player([{seconds:0}],()=>0);assert.equal(Reflect.set(p,'manualSuffix',[999]),false);assert.equal(p.progress().manualRemaining,1);});
regression('timed cache entries immutable',()=>{const p=new Player([{seconds:1},{seconds:2}],()=>0);assert.equal(Reflect.set(p.timedSuffix,1,999),false);assert.equal(p.progress().remainingTimedMs,3000);});
regression('manual cache entries immutable',()=>{const p=new Player([{seconds:1},{seconds:0}],()=>0);assert.equal(Reflect.set(p.manualSuffix,1,999),false);assert.equal(p.progress().manualRemaining,1);});
regression('reset preserves progress caches',()=>{const p=new Player([{seconds:1},{seconds:0}],()=>0);p.next();p.next();p.reset();assert.deepEqual(p.progress(),{completed:0,total:2,remainingTimedMs:1000,manualRemaining:1});});
}


{
function navigationFixture(){
 const nodes=new Map();let now=0,stops=0,spoken=0,fail=false;
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){if(!nodes.has(id))nodes.set(id,{checked:false,hidden:true,textContent:'',addEventListener(type,fn){this[type]=fn;},focus(){},contains(){return false;}});return nodes.get(id);}};
 const window={addEventListener(){},speechSynthesis:{getVoices:()=>[{localService:true,lang:'pl-PL'}],cancel(){if(fail)throw Error('fixture');},speak(){spoken++;}},SpeechSynthesisUtterance:class{}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>now},setInterval:()=>1,clearInterval(){stops++;}});
 const get=id=>doc.getElementById('physio-player-'+id);
 return {get,open(){window.PhysioPlayerUI.open({items:[{title:'Synthetic',durationSeconds:5}]});},fail(){fail=true;},spoken:()=>spoken,stops:()=>stops};
}
test('failed speech cancellation prevents overlapping utterance',()=>{const h=navigationFixture();h.open();h.get('voice').checked=true;h.fail();h.get('start').click();assert.equal(h.spoken(),0);assert.match(h.get('voice-status').textContent,/Nie można zatrzymać/);assert.match(h.get('status').textContent,/Odliczanie/);});
test('successful cancellation permits local speech',()=>{const h=navigationFixture();h.open();h.get('voice').checked=true;h.get('start').click();assert.equal(h.spoken(),1);});
test('invalid previous does not stop running timer',()=>{const h=navigationFixture();h.open();h.get('start').click();h.get('previous').click();assert.equal(h.stops(),0);assert.match(h.get('status').textContent,/Odliczanie/);});
test('restart before opening is inert',()=>{const h=navigationFixture();h.get('restart').click();assert.equal(h.stops(),0);assert.equal(h.get('status').textContent,'');});
test('restart after completion preserves finished state',()=>{const h=navigationFixture();h.open();h.get('next').click();h.get('restart').click();assert.match(h.get('status').textContent,/Zakończono/);});
test('valid restart returns to ready state',()=>{const h=navigationFixture();h.open();h.get('start').click();h.get('restart').click();assert.equal(h.stops(),1);assert.match(h.get('status').textContent,/Gotowe/);});
}

test('equipment text is preserved without accepting non-text values',()=>{
 const steps=queue({items:[{title:'Synthetic',equipment:'Mat',sets:2,restSeconds:3},{title:'Other',equipment:['invalid']}]});
 assert.equal(steps[0].equipment,'Mat');assert.equal(steps[2].equipment,'Mat');assert.equal(steps[1].equipment,undefined);assert.equal(steps.at(-1).equipment,'');
});
test('upcoming step includes rests, does not move playback, and ends cleanly',()=>{
 const p=new Player(queue({items:[{title:'A',sets:2,restSeconds:1}]}),()=>0);
 assert.equal(p.upcoming().kind,'rest');assert.equal(p.index,0);p.next();assert.equal(p.upcoming().set,2);
 p.next();assert.equal(p.upcoming(),null);p.next();assert.equal(p.upcoming(),null);p.reset();assert.equal(p.upcoming().kind,'rest');
});
function playerPreviewFixture(){
 const nodes=new Map();let now=0,tick,cancels=0;const events={};
 const doc={hidden:false,activeElement:null,addEventListener(type,fn){events[type]=fn;},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,checked:false,textContent:'',hidden:true,addEventListener(type,fn){this[type]=fn;},focus(){doc.activeElement=this;},contains(){return false;}});
  return nodes.get(id);
 }};
 const window={addEventListener(){},speechSynthesis:{cancel(){cancels++;}}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>now},setInterval(fn){tick=fn;return 1;},clearInterval(){}});
 return {doc,get:id=>doc.getElementById('physio-player-'+id),open:plan=>window.PhysioPlayerUI.open(plan),advance(ms){now+=ms;tick();},cancels:()=>cancels,hide(){doc.hidden=true;events.visibilitychange();}};
}
test('player displays equipment and next step at the correct time',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'A',equipment:'Mat',sets:2,durationSeconds:2,restSeconds:1}]});
 assert.match(h.get('detail').textContent,/Sprzęt: Mat/);assert.match(h.get('upcoming').textContent,/Odpoczynek/);
 h.get('next').click();assert.equal(h.get('detail').textContent,'');assert.match(h.get('upcoming').textContent,/A — seria 2 \/ 2/);
 h.get('next').click();assert.match(h.get('upcoming').textContent,/ostatni krok/);h.get('next').click();assert.equal(h.get('upcoming').textContent,'');
});
test('manual step is not displayed as a running zero timer',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'Manual'}]});assert.equal(h.get('clock').textContent,'Bez odliczania');
 h.get('start').click();assert.match(h.get('status').textContent,/zakończ ręcznie/);assert.match(h.get('clock').textContent,/Bez odliczania/);
});
test('elapsed timer moves focus only from the now disabled pause control',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'A',durationSeconds:2}]});
 h.get('start').focus();h.get('start').click();assert.equal(h.doc.activeElement,h.get('pause'));
 const old=h.cancels();h.advance(2000);assert.equal(h.doc.activeElement,h.get('next'));assert.equal(h.cancels(),old);
 assert.match(h.get('status').textContent,/Czas minął/);h.advance(1000);assert.equal(h.cancels(),old);
});
test('elapsed timer never steals focus from another control',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'A',durationSeconds:1}]});h.get('start').click();h.get('close').focus();h.advance(1000);assert.equal(h.doc.activeElement,h.get('close'));
});
test('hidden document pauses without automatic resumption',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'A',durationSeconds:4}]});h.get('start').click();h.advance(1000);h.hide();
 assert.match(h.get('status').textContent,/Pauza/);h.advance(10000);assert.equal(h.get('clock').textContent,'0:03');
});
test('close clears plan text and ignores a late timer callback',()=>{
 const h=playerPreviewFixture();h.open({items:[{title:'A',notes:'Synthetic note',durationSeconds:2},{title:'B'}]});h.get('start').click();h.get('close').click();
 for(const id of ['title','detail','clock','status','remaining','voice-status','upcoming'])assert.equal(h.get(id).textContent,'');
 h.advance(5000);assert.equal(h.get('title').textContent,'');assert.equal(h.get('clock').textContent,'');
 h.open({items:[{title:'New'}]});assert.equal(h.get('title').textContent,'New');assert.match(h.get('upcoming').textContent,/ostatni krok/);
});

{
 const api=require('../js/plan-player-core.js');
 test('manual speech contains only instruction and precaution text',()=>{
  const [step]=api.queue({items:[{title:'Synthetic',instructions:'  Instruction  ',precautions:'  Caution  ',notes:'Excluded',equipment:'Excluded',section:'Excluded'}]});
  assert.equal(api.spokenInstruction(step),'Instruction\nŚrodki ostrożności: Caution');
  assert.equal(api.spokenInstruction({kind:'exercise',instructions:42,precautions:'Caution'}),'Środki ostrożności: Caution');
  assert.equal(api.spokenInstruction({kind:'rest',instructions:'Excluded'}),'');
  assert.equal(api.spokenInstruction(null),'');
 });
 function ttsFixture(){
  const nodes=new Map(),events={},spoken=[];let voices=[{localService:true,lang:'pl-PL'}],now=0,tick,cancelError=false,cancelCount=0;
  const doc={hidden:false,activeElement:null,addEventListener(type,fn){events[type]=fn;},getElementById(id){
   if(!nodes.has(id))nodes.set(id,{id,checked:false,textContent:'',hidden:true,value:'1',addEventListener(type,fn){this[type]=fn;},focus(){doc.activeElement=this;},contains(){return false;}});
   return nodes.get(id);
  }};
  const synth={getVoices:()=>voices,cancel(){cancelCount++;if(cancelError)throw Error('fixture');},speak(u){spoken.push(u);},addEventListener(type,fn){events[type]=fn;}};
  const window={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},addEventListener(type,fn){events[type]=fn;}};
  vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:api,performance:{now:()=>now},setInterval(fn){tick=fn;return 1;},clearInterval(){}});
  return {get:id=>doc.getElementById('physio-player-'+id),open(plan){window.PhysioPlayerUI.open(plan??{items:[{title:'Synthetic',instructions:'Instruction',precautions:'Caution',notes:'Excluded',durationSeconds:5,restSeconds:2},{title:'Second'}]});},spoken,enable(){this.get('voice').checked=true;this.get('voice').change();},voices(v){voices=v;events.voiceschanged();},hide(){doc.hidden=true;events.visibilitychange();},advance(ms){now+=ms;tick?.();},cancelError(){cancelError=true;},count:()=>cancelCount};
 }
 test('no speech on opening or enabling local voice; explicit read only',()=>{
  const h=ttsFixture();h.open();assert.equal(h.get('read-instruction').disabled,true);h.get('read-instruction').click();assert.equal(h.spoken.length,0);
  h.enable();assert.equal(h.get('read-instruction').disabled,false);assert.equal(h.spoken.length,0);
  h.get('read-instruction').click();assert.equal(h.spoken[0].text,'Instruction\nŚrodki ostrożności: Caution');
  assert.match(h.get('status').textContent,/Gotowe/);
 });
 test('the original automatic speech still reads just the title',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('start').click();assert.equal(h.spoken[0].text,'Synthetic');
 });
 test('manual instructions are disabled when no local Polish voice exists',()=>{
  const h=ttsFixture();h.open();h.enable();h.voices([{localService:false,lang:'pl-PL'},{localService:true,lang:'en-US'}]);assert.equal(h.get('read-instruction').disabled,true);
  h.get('read-instruction').click();assert.equal(h.spoken.length,0);assert.match(h.get('voice-status').textContent,/Brak/);
 });
 test('voice availability controls refresh on voiceschanged',()=>{
  const h=ttsFixture();h.voices([]);h.open();h.enable();assert.equal(h.get('read-instruction').disabled,true);h.voices([{localService:true,lang:'pl'}]);assert.equal(h.get('read-instruction').disabled,false);
 });
 test('manual speech tempo uses only the allowed settings',()=>{
  const h=ttsFixture();h.open();h.enable();
  for(const [input,expected] of [['0.75',0.75],['1',1],['1.25',1.25],['9',1],['invalid',1]]){
   h.get('voice-rate').value=input;h.get('read-instruction').click();assert.equal(h.spoken.at(-1).rate,expected);
  }
 });
 test('rest and empty instruction steps cannot be read manually',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('next').click();assert.equal(h.get('read-instruction').disabled,true);h.get('read-instruction').click();h.get('next').click();assert.equal(h.get('read-instruction').disabled,true);h.get('read-instruction').click();assert.equal(h.spoken.length,0);
 });
 test('stopping voice does not stop or change countdown',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('start').click();h.get('read-instruction').click();h.get('stop-voice').click();assert.match(h.get('voice-status').textContent,/zatrzymany/);
  h.advance(1000);assert.equal(h.get('clock').textContent,'0:04');assert.match(h.get('status').textContent,/Odliczanie/);
 });
 test('old speech callbacks cannot overwrite a newer utterance',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('read-instruction').click();const old=h.spoken[0];h.get('read-instruction').click();old.onerror();old.onend();
  assert.match(h.get('voice-status').textContent,/Odczytywanie/);h.spoken[1].onend();assert.match(h.get('voice-status').textContent,/Zakończono/);
 });
 test('current asynchronous speech error is shown; exercise state unchanged',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('read-instruction').click();h.spoken[0].onerror();assert.match(h.get('voice-status').textContent,/Nie można/);assert.match(h.get('status').textContent,/Gotowe/);
 });
 test('close and navigation ignore obsolete speech events',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('read-instruction').click();const old=h.spoken[0];h.get('next').click();old.onerror();assert.doesNotMatch(h.get('voice-status').textContent,/Nie można/);
  h.get('previous').click();h.get('read-instruction').click();const last=h.spoken.at(-1);h.get('close').click();last.onerror();assert.equal(h.get('voice-status').textContent,'');assert.equal(h.get('read-instruction').disabled,true);
 });
 test('hidden document cannot start manual speech',()=>{
  const h=ttsFixture();h.open();h.enable();h.hide();h.get('read-instruction').click();assert.equal(h.spoken.length,0);
 });
 test('cancellation failure prevents issuing another utterance',()=>{
  const h=ttsFixture();h.open();h.enable();h.get('read-instruction').click();h.cancelError();h.get('read-instruction').click();assert.equal(h.spoken.length,1);assert.match(h.get('voice-status').textContent,/Nie można zatrzymać/);
 });
}
