/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {create,init}=require('../js/program-planner.js');
const id='a'.repeat(32),other='b'.repeat(32);
const plan=(extra={})=>({id,title:'Example',revision:1,items:[{title:'Synthetic'}],...extra});
test('empty session keeps no assigned days',()=>{const p=create();assert.deepEqual(p.list(),[]);assert.deepEqual(p.available(),[]);assert.equal(p.open(1),null);});
test('manual day assignments sorted and can reuse a saved plan',()=>{const p=create();p.setPlans([plan()]);p.assign(5,id);p.assign(1,id);assert.deepEqual(p.list().map(x=>x.day),[1,5]);assert.equal(p.open(5).id,id);});
test('only day integers 1 through 31 are accepted',()=>{const p=create();p.setPlans([plan()]);for(const day of [0,32,1.5,NaN,'2'])assert.throws(()=>p.assign(day,id));p.assign(31,id);assert.equal(p.list()[0].day,31);});
test('missing plans cannot be assigned',()=>{const p=create();p.setPlans([plan()]);assert.throws(()=>p.assign(1,other));assert.equal(p.list().length,0);});
test('invalid and duplicate identifiers are excluded from available plans',()=>{const p=create();p.setPlans([plan(),plan(),plan({id:'invalid'}),plan({id:other,revision:0})]);assert.deepEqual(p.available(),[]);});
test('replace day explicitly and keep other days',()=>{const p=create();p.setPlans([plan(),plan({id:other,title:'B'})]);p.assign(1,id);p.assign(2,id);p.assign(1,other);assert.equal(p.open(1).id,other);assert.equal(p.open(2).id,id);});
test('changed saved revision is not playable until reassigned',()=>{const p=create();p.setPlans([plan()]);p.assign(1,id);p.setPlans([plan({revision:2})]);assert.equal(p.list()[0].state,'changed');assert.equal(p.open(1),null);p.assign(1,id);assert.equal(p.open(1).revision,2);});
test('deleted plan remains visible as missing but not playable',()=>{const p=create();p.setPlans([plan()]);p.assign(1,id);p.setPlans([]);assert.equal(p.list()[0].state,'missing');assert.equal(p.open(1),null);});
test('refresh loading and failure do not expose old plan through model',()=>{const p=create();p.setPlans([plan()]);p.assign(1,id);p.unavailable();assert.equal(p.list()[0].state,'unavailable');assert.equal(p.open(1),null);assert.throws(()=>p.assign(2,id));p.setPlans([plan()]);assert.equal(p.list()[0].state,'ready');});
test('returned summaries do not change assigned records',()=>{const p=create();p.setPlans([plan()]);p.assign(1,id);p.list()[0].revision=99;p.available()[0].id=other;assert.equal(p.list()[0].revision,1);assert.equal(p.open(1).id,id);});
test('remove and clear isolated from another session',()=>{const p=create(),q=create();p.setPlans([plan()]);q.setPlans([plan()]);p.assign(1,id);p.assign(2,id);q.assign(1,id);assert.equal(p.remove(1),true);assert.equal(p.remove(1),false);p.clear();assert.deepEqual(p.list(),[]);assert.equal(q.list().length,1);});
test('UI requires explicit replacement, marks changed revision and disables playback',async()=>{
 const nodes=new Map(),opened=[];let confirmed=false;
 class E{
  constructor(){this.value='';this.children=[];this.events={};this.textContent='';this.disabled=false;}
  append(...c){this.children.push(...c);}replaceChildren(){this.children=[];}
  addEventListener(type,fn){this.events[type]=fn;}setAttribute(){}focus(){}
  click(){if(!this.disabled)return this.events.click?.();}
  find(text){if(this.textContent===text)return this;for(const c of this.children){const found=c.find(text);if(found)return found;}return null;}
 }
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);},createElement(){return new E();}};
 const get=id=>document.getElementById('physio-program-'+id),window={confirm:()=>confirmed,PhysioPlayerUI:{open:p=>opened.push(p)}};
 const ui=init(document,window);let reloads=0;
 ui.attachReload(async()=>{reloads++;ui.loading();ui.update([plan({revision:2})]);});
 ui.update([plan(),plan({id:other,title:'Other'})]);
 get('day').value='2';get('plan').value=id;get('plan').events.change();assert.equal(get('add').disabled,false);get('add').click();
 assert.match(get('list').children[0].children[0].textContent,/Dzień 2: Example/);get('list').find('Odtwórz').click();assert.equal(opened[0].id,id);
 get('plan').value=other;get('plan').events.change();get('add').click();assert.match(get('list').children[0].children[0].textContent,/Example/);
 await get('refresh').click();assert.equal(reloads,1);assert.match(get('list').children[0].children[0].textContent,/Zmieniona wersja/);assert.equal(get('list').find('Odtwórz').disabled,true);
 confirmed=true;get('plan').value=id;get('plan').events.change();get('add').click();assert.equal(get('list').find('Odtwórz').disabled,false);get('list').find('Odtwórz').click();assert.equal(opened.at(-1).revision,2);
 ui.loading();assert.equal(get('list').find('Odtwórz').disabled,true);ui.unavailable();assert.equal(get('add').disabled,true);
 get('clear').click();assert.equal(get('list').children[0].textContent,'Nie przypisano żadnego dnia.');
});
test('snapshot isolation prevents later local mutation from changing selected revision',()=>{const p=create(),source=plan();p.setPlans([source]);p.assign(1,id);source.revision=2;source.items[0].title='Changed';const opened=p.open(1);assert.equal(opened.revision,1);assert.equal(opened.items[0].title,'Synthetic');assert.equal(Object.isFrozen(opened.items[0]),true);});
test('malformed sparse plan not offered for assignment',()=>{const p=create();p.setPlans([plan({items:Array(2)})]);assert.deepEqual(p.available(),[]);});


test('moving an assignment into a free day preserves the saved revision and title',()=>{
 const p=create();p.setPlans([plan()]);p.assign(3,id);
 assert.equal(p.move(3,4),true);assert.equal(p.exists(3),false);
 assert.deepEqual(p.list(),[{day:4,id,revision:1,title:'Example',state:'ready'}]);
 assert.equal(p.open(4).id,id);
});
test('moving never overwrites another assignment or exceeds the day range',()=>{
 const p=create();p.setPlans([plan(),plan({id:other,title:'B'})]);p.assign(1,id);p.assign(2,other);
 for(const [from,to] of [[1,0],[1,2],[1,1],[1,32],[1,2.5],[3,4]])assert.equal(p.move(from,to),false);
 assert.equal(p.open(1).id,id);assert.equal(p.open(2).id,other);
});
test('moving a changed or unavailable assignment does not silently adopt new revision',()=>{
 const p=create();p.setPlans([plan()]);p.assign(2,id);p.setPlans([plan({revision:2})]);
 assert.equal(p.move(2,3),true);assert.equal(p.list()[0].state,'changed');assert.equal(p.open(3),null);
 p.unavailable();assert.equal(p.move(3,4),true);assert.equal(p.list()[0].state,'unavailable');
 assert.equal(p.list()[0].revision,1);
});
test('summary separates ready assignments from all unavailable states',()=>{
 const p=create();p.setPlans([plan(),plan({id:other})]);p.assign(1,id);p.assign(2,other);
 assert.deepEqual(p.summary(),{total:2,ready:2,unavailable:0});
 p.setPlans([plan({revision:2})]);assert.deepEqual(p.summary(),{total:2,ready:0,unavailable:2});
 p.remove(1);p.clear();assert.deepEqual(p.summary(),{total:0,ready:0,unavailable:0});
});
test('program UI repositions a day and opens the existing native Files review only for a current plan',async()=>{
 const nodes=new Map(),reviews=[];let focused=false;
 class E{
  constructor(){this.value='';this.children=[];this.events={};this.textContent='';this.disabled=false;this.attrs={};}
  append(...c){this.children.push(...c);}replaceChildren(){this.children=[];}
  addEventListener(type,fn){this.events[type]=fn;}setAttribute(k,v){this.attrs[k]=v;}focus(){focused=true;}
  click(){if(!this.disabled)return this.events.click?.();}
  find(text){if(this.textContent===text)return this;for(const c of this.children){const found=c.find(text);if(found)return found;}return null;}
 }
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);},createElement(){return new E();}};
 const get=id=>document.getElementById('physio-program-'+id),window={confirm:()=>true,PhysioPublicReview:{open:async p=>reviews.push(p)}};
 const ui=init(document,window);ui.update([plan()]);
 get('day').value='1';get('plan').value=id;get('plan').events.change();get('add').click();
 assert.match(get('summary').textContent,/1.*1.*0/);
 assert.equal(get('list').find('Dzień wcześniej').disabled,true);
 const next=get('list').find('Dzień później');assert.equal(next.attrs['aria-label'],'Przenieś dzień 1 na dzień 2');next.click();
 assert.equal(focused,true);assert.equal(get('day').value,'2');
 assert.match(get('list').children[0].children[0].textContent,/Dzień 2/);
 const button=get('list').find('Kopia dla odbiorcy');
 await button.click();assert.equal(reviews.length,1);assert.equal(reviews[0].id,id);assert.equal(reviews[0].revision,1);
 ui.update([plan({revision:2})]);assert.equal(get('list').find('Kopia dla odbiorcy').disabled,true);
 await button.click();assert.equal(reviews.length,1);
 assert.match(get('summary').textContent,/1.*0.*1/);
});

test('calendar UI updates on date, range, assignment, refresh and removal',()=>{
 const nodes=new Map();
 class E{
  constructor(){this.value='';this.children=[];this.events={};this.textContent='';this.disabled=false;}
  append(...c){this.children.push(...c);}replaceChildren(){this.children=[];}
  addEventListener(type,fn){this.events[type]=fn;}setAttribute(){}focus(){}
  click(){if(!this.disabled)return this.events.click?.();}
 }
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);},createElement(){return new E();}};
 const get=id=>document.getElementById('physio-program-'+id);
 const window={confirm:()=>true,PhysioProgramCalendarDates:require('../js/program-calendar-dates.js'),PhysioProgramCalendarPreview:require('../js/program-calendar-preview.js'),PhysioProgramTrainingTime:require('../js/program-training-time.js'),PhysioProgramDayTiming:require('../js/program-day-timing.js')};
 get('training-time').value='09:00';get('training-duration').value='60';get('training-mode').value='home';
 const ui=init(document,window);
 assert.match(get('calendar-status').textContent,/Wybierz datę/);
 get('anchor').value='2026-12-16';get('mode').value='week';get('anchor').events.change();
 assert.match(get('calendar-status').textContent,/2026-12-14/);
 ui.update([plan()]);get('day').value='2';get('plan').value=id;get('plan').events.change();get('add').click();
 assert.match(get('calendar-list').children[0].textContent,/2026-12-15.*09:00–10:00.*domowy.*Example/);
 get('training-duration').value='90';get('training-duration').events.change();
 assert.match(get('calendar-list').children[0].textContent,/09:00–10:30/);
 get('training-mode').value='group';get('training-mode').events.change();
 assert.match(get('calendar-list').children[0].textContent,/grupowy/);
 get('training-mode').value='individual';get('training-mode').events.change();
 assert.match(get('calendar-list').children[0].textContent,/indywidualny/);
 get('training-time').value='23:30';get('training-time').events.change();
 assert.equal(get('calendar-list').children.length,0);assert.match(get('calendar-status').textContent,/Nie można/);
 get('training-duration').value='30';get('training-duration').events.change();
 assert.match(get('calendar-list').children[0].textContent,/23:30–24:00/);
 get('training-duration').value='0';get('training-duration').events.change();
 assert.equal(get('calendar-list').children.length,0);
 get('training-time').value='09:00';get('training-duration').value='60';get('training-mode').value='home';get('training-time').events.change();
 const action=label=>get('list').children[0].children.find(node=>node.textContent===label);
 get('training-time').value='11:00';get('training-duration').value='45';get('training-time').events.change();
 action('Ustaw godziny dnia').click();
 get('training-time').value='09:00';get('training-duration').value='60';get('training-time').events.change();
 assert.match(get('calendar-list').children[0].textContent,/11:00–11:45/);
 action('Dzień później').click();
 assert.match(get('calendar-list').children[0].textContent,/2026-12-16.*11:00–11:45/);
 action('Dzień wcześniej').click();
 action('Przywróć wspólne godziny').click();
 assert.match(get('calendar-list').children[0].textContent,/2026-12-15.*09:00–10:00/);
 get('mode').value='month';get('mode').events.change();
 assert.match(get('calendar-list').children[0].textContent,/2026-12-02/);
 ui.loading();assert.equal(get('calendar-list').children.length,0);assert.match(get('calendar-status').textContent,/zablokowane: 1/);
 ui.update([plan({revision:2})]);assert.equal(get('calendar-list').children.length,0);
 get('plan').value=id;get('plan').events.change();get('add').click();
 assert.match(get('calendar-list').children[0].textContent,/wersja 2/);
 get('clear').click();assert.equal(get('calendar-list').children.length,0);
 get('anchor').value='2026-02-30';get('anchor').events.change();assert.match(get('calendar-status').textContent,/Nie można/);
});

test('calendar export UI downloads private ICS and blocks invalid or stale drafts',()=>{
 const nodes=new Map(),downloads=[],blobs=[],revoked=[],timers=[];let serial=0;
 class E{
  constructor(tag){this.tag=tag;this.value='';this.children=[];this.events={};this.textContent='';this.disabled=false;}
  append(...c){this.children.push(...c);}replaceChildren(){this.children=[];}
  addEventListener(type,fn){this.events[type]=fn;}setAttribute(){}focus(){}
  click(){if(this.tag==='a'){downloads.push({href:this.href,name:this.download});return;}if(!this.disabled)return this.events.click?.();}
 }
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);},createElement(tag){return new E(tag);}};
 const get=id=>document.getElementById('physio-program-'+id);
 const window={confirm:()=>true,PhysioProgramCalendarDates:require('../js/program-calendar-dates.js'),PhysioProgramCalendarPreview:require('../js/program-calendar-preview.js'),PhysioProgramTrainingTime:require('../js/program-training-time.js'),PhysioProgramDayTiming:require('../js/program-day-timing.js'),PhysioProgramTrainingSchedule:require('../js/program-training-schedule.js'),PhysioProgramCalendarTimezone:require('../js/program-calendar-timezone.js'),PhysioProgramCalendarEvent:require('../js/program-calendar-event.js'),PhysioProgramCalendarExport:require('../js/program-calendar-export.js'),crypto:{getRandomValues:b=>b.fill(++serial)},Blob:class{constructor(parts,options){this.text=parts.join('');this.type=options.type;}},URL:{createObjectURL:b=>{blobs.push(b);return 'blob:test'+blobs.length;},revokeObjectURL:u=>revoked.push(u)},setTimeout:fn=>timers.push(fn)};
 get('training-time').value='09:00';get('training-duration').value='60';get('training-mode').value='home';
 const ui=init(document,window),exportFile=()=>get('calendar-export').click();
 assert.equal(get('calendar-export').disabled,true);exportFile();assert.equal(downloads.length,0);
 get('anchor').value='2026-12-16';get('mode').value='week';ui.update([plan()]);
 get('day').value='2';get('plan').value=id;get('plan').events.change();get('add').click();
 assert.equal(get('calendar-export').disabled,false);exportFile();assert.equal(downloads.length,1);assert.equal(downloads[0].name,'physiotherapy-2026-12-14.ics');
 assert.match(blobs[0].text,/DTSTART:20261215T080000Z/);assert.match(blobs[0].text,/TRANSP:TRANSPARENT/);assert.doesNotMatch(blobs[0].text,/Example|local-draft|local-author/);
 exportFile();assert.equal(downloads.length,2);assert.equal(blobs[0].text.match(/UID:[^\r]+/)[0],blobs[1].text.match(/UID:[^\r]+/)[0]);
 assert.match(blobs[0].text,/SEQUENCE:0/);assert.match(blobs[1].text,/SEQUENCE:0/);
 get('training-duration').value='90';get('training-duration').events.change();exportFile();assert.equal(downloads.length,3);assert.match(blobs[2].text,/SEQUENCE:1/);assert.equal(blobs[2].text.match(/UID:[^\r\n]+/)[0],blobs[0].text.match(/UID:[^\r\n]+/)[0]);
 get('list').children[0].children.find(node=>node.textContent==='Dzień później').click();
 exportFile();assert.equal(downloads.length,4);assert.match(blobs[3].text,/DTSTART:20261216T080000Z/);assert.match(blobs[3].text,/SEQUENCE:2/);assert.equal(blobs[3].text.match(/UID:[^\r\n]+/)[0],blobs[0].text.match(/UID:[^\r\n]+/)[0]);
 assert.equal(revoked.length,0);timers.forEach(fn=>fn());assert.deepEqual(revoked,['blob:test1','blob:test2','blob:test3','blob:test4']);
 get('training-duration').value='0';get('training-duration').events.change();assert.equal(get('calendar-export').disabled,true);exportFile();assert.equal(downloads.length,4);
 get('training-duration').value='60';ui.update([plan({revision:2})]);assert.equal(get('calendar-export').disabled,true);exportFile();assert.equal(downloads.length,4);
});
