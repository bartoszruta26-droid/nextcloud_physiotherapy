const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('JSON export preserves UTF-8 and order without top-level record identity', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const download = source.split('\n').find(line => /^\s*function download\(plan\)/.test(line));
  assert.ok(download, 'JSON export handler must exist');
  const calls = [];
  let blob, timer;
  const a = {click() { calls.push([this.href, this.download]); }};
  const sandbox = vm.createContext({
    Blob, document: {createElement(tag) { assert.equal(tag, 'a'); return a; }},
    URL: {createObjectURL(value) { blob = value; return 'blob:fixture'; },
      revokeObjectURL(value) { calls.push(['revoke', value]); }},
    setTimeout(callback) { timer = callback; },
    plan: {id:'local-id', updatedAt:17, revision:2, title:'Próba Łódź',
      items:[{title:'Ćwiczenie B'},{title:'Ćwiczenie A'}]}
  });
  vm.runInContext(download + '\ndownload(plan)', sandbox);
  assert.equal(blob.type, 'application/json');
  assert.deepEqual(JSON.parse(await blob.text()), {
    format:'nextcloud-physiotherapy-plan', version:1,
    plan:{title:'Próba Łódź', items:[{title:'Ćwiczenie B'},{title:'Ćwiczenie A'}]}
  });
  assert.deepEqual(calls, [['blob:fixture', 'konspekt.json']]);
  timer();
  assert.deepEqual(calls, [['blob:fixture','konspekt.json'],['revoke','blob:fixture']]);
  assert.equal(sandbox.plan.revision, 2);
});

test('failed JSON download releases its own URL, and a retry is independent', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const download = source.split('\n').find(line => /^\s*function download\(plan\)/.test(line));
  assert.ok(download);
  const timers = [], released = [], allocated = [];
  let fail = true;
  const a = {click() { if (fail) throw Error('synthetic activation failure'); }};
  const run = vm.runInNewContext(download + '\ndownload', {
    Blob, document: {createElement() { return a; }},
    URL: {
      createObjectURL() { const url = 'blob:fixture-' + allocated.length; allocated.push(url); return url; },
      revokeObjectURL(url) { released.push(url); }
    },
    setTimeout(fn) { timers.push(fn); }
  });
  const plan = Object.freeze({id:'fixture', title:'Synthetic', items:[]});
  assert.throws(() => run(plan), /synthetic activation failure/);
  assert.equal(timers.length, 1);
  fail = false;
  run(plan);
  assert.equal(timers.length, 2);
  assert.deepEqual(released, []);
  timers[1]();
  timers[0]();
  assert.deepEqual(released, [allocated[1], allocated[0]]);
  assert.notEqual(allocated[0], allocated[1]);
  assert.equal(plan.id, 'fixture');
});

test('JSON download releases URL if link creation or preparation fails', () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const download = source.split('\n').find(line => /^\s*function download\(plan\)/.test(line));
  for (const stage of ['create','href','download']) {
    const timers = [], revoked = [];
    const fail = () => { throw Error('synthetic ' + stage); };
    const link = {click(){ assert.fail('must not click'); }};
    if(stage !== 'create') Object.defineProperty(link, stage, {set:fail});
    const run = vm.runInNewContext(download + '\ndownload', {
      Blob, document:{createElement(){ if(stage==='create') fail(); return link; }},
      URL:{createObjectURL(){ return 'blob:fixture'; },revokeObjectURL(url){ revoked.push(url); }},
      setTimeout(fn){ timers.push(fn); }
    });
    assert.throws(() => run({title:'Synthetic',items:[]}), /synthetic/);
    assert.equal(timers.length,1);
    timers[0]();
    assert.deepEqual(revoked,['blob:fixture']);
  }
});

 test('JSON export requires explicit confirmation', () => {
 const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 const match=source.match(/button\(controls,'JSON',\(\)=>\{[^}]+\}\);/);
 assert.ok(match);let action,calls=0,accepted=false;
 vm.runInNewContext(match[0],{controls:{},button(_p,_label,fn){action=fn;},confirm(){return accepted;},download(){calls++;},p:{}});
 action();assert.equal(calls,0);accepted=true;action();assert.equal(calls,1);
 });

 test('PDF printing requires consent and clears temporary classes',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 const start=source.indexOf("button(controls,'Drukuj / PDF'");const end=source.indexOf("button(controls,'Usuń'",start);assert.ok(start>=0&&end>start);
 let action,accepted=false,prints=0;const classes=new Set(),bodyClasses=new Set();const classList=s=>({add:v=>s.add(v),remove:v=>s.delete(v)});
 vm.runInNewContext(source.slice(start,end),{controls:{},button(_p,_label,fn){action=fn;},confirm(){return accepted;},a:{classList:classList(classes)},document:{body:{classList:classList(bodyClasses)}},window:{print(){prints++;assert.equal(classes.has('physio-print-target'),true);assert.equal(bodyClasses.has('physio-printing'),true);throw Error('synthetic print failure');}}});
 action();assert.equal(prints,0);accepted=true;assert.throws(action,/synthetic print failure/);assert.equal(prints,1);assert.equal(classes.size,0);assert.equal(bodyClasses.size,0);
 });

for(const [label,method,success] of [['Utwórz kopię','POST','Utworzono kopię'],['Usuń','DELETE','Usunięto konspekt']])test(label+' reports successful mutation despite refresh failure',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');const start=source.indexOf("button(controls,'"+label+"'");assert.ok(start>=0);const end=label==='Usuń'?source.indexOf('\n }filterPlans();',start):source.indexOf("button(controls,'Udostępnij kontu'",start);assert.ok(end>start);
 let action;const calls=[],status={};vm.runInNewContext(source.slice(start,end),{controls:{},button(_p,_l,fn){action=fn;},confirm:()=>true,p:{id:'fixture'},api:'/plans',status,req:async(...args)=>calls.push(args),load:async()=>{throw Error('offline');}});await action();assert.equal(calls.length,1);assert.equal(calls[0][1],method);assert.ok(status.textContent.startsWith(success));assert.match(status.textContent,/nie odświeżono/);
});
