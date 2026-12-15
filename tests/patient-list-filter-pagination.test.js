/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('local filters can leave a full page empty without hiding access to later records', async () => {
  const source = readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
  const helper = source.indexOf(' function searchKey(');
  const start = helper < 0 ? source.indexOf(' function render(){') : helper;
  const end = source.indexOf("\n form.addEventListener('submit'", start);
  assert.ok(start >= 0 && end > start, 'missing real list event handlers');

  function element() {
    return {
      value:'', disabled:false, children:[],
      replaceChildren(){this.children = [];},
      addEventListener(type, listener){this[type] = listener;},
    };
  }
  const list = element(), search = element(), state = element();
  const prev = element(), next = element(), status = element();
  function el(parent, tag, textContent) {
    const child = {...element(), tag, textContent};
    parent.children.push(child);
    return child;
  }
  const first = Array.from({length:100}, (_, i) => ({
    id:'fixture-'+i, givenName:'Próba', familyName:i===0?'Wybrany':'Zwykły',
    archived:i===0,
  }));
  const second = [{id:'fixture-next', givenName:'Druga', familyName:'Wybrany', archived:false}];
  const requests = [];
  const req = url => {
    requests.push(url);
    assert.ok(['?offset=0','?offset=100'].includes(url));
    return Promise.resolve(url.endsWith('100') ? second : first);
  };
  const load = vm.runInNewContext(
    'let rows=[],offset=0,loadTicket=0,pageLoaded=false;\n' +
    source.slice(start,end) + '\nload',
    {list,search,state,prev,next,status,el,req,button(){}},
  );
  await load();
  assert.equal(list.children.length,100);
  assert.equal(next.disabled,false);

  search.value = '  WYBRANY  ';
  search.input();
  assert.equal(list.children[0].children[0].textContent,'Próba Wybrany');
  state.value = 'active';
  state.change();
  assert.equal(list.children.length,1);
  assert.equal(list.children[0].textContent,'Na tej stronie nie ma kartotek pasujących do filtrów.');
  assert.equal(next.disabled,false);
  assert.deepEqual(requests,['?offset=0']);

  next.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children[0].children[0].textContent,'Druga Wybrany');
  assert.equal(prev.disabled,false);
  assert.equal(next.disabled,true);
  assert.deepEqual(requests,['?offset=0','?offset=100']);

  prev.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(list.children[0].textContent,'Na tej stronie nie ma kartotek pasujących do filtrów.');
  assert.equal(next.disabled,false);
  assert.deepEqual(requests,['?offset=0','?offset=100','?offset=0']);
});

{
const medicalSource=readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=medicalSource.indexOf(' async function loadMedical(');
const end=medicalSource.indexOf('\n function renderMedical(){',start);
assert.ok(start>=0&&end>start,'missing medical list loader');
const source=medicalSource.slice(start,end);
function fixture(){
 const pending=[],ms={textContent:''},mp={disabled:true},mn={disabled:true};let renders=0,clears=0;
 const api=vm.runInNewContext('let medicalPatient=null,medicalTicket=0,medicalOffset=0,medicalRows=[];\n'+source+'\n({loadMedical,open(id,offset=0){medicalTicket++;medicalPatient={id};medicalOffset=offset;},close(){medicalTicket++;medicalPatient=null;medicalRows=[];},rows:()=>medicalRows})',{req:url=>new Promise((resolve,reject)=>pending.push({url,resolve,reject})),ml:{replaceChildren(){clears++;}},ms,mp,mn,renderMedical(){renders++;}});
 return {...api,pending,ms,mp,mn,renders:()=>renders,clears:()=>clears};
}
test('closed panel does not request',async()=>{const h=fixture();await h.loadMedical();assert.equal(h.pending.length,0);});
test('current request sets loading state',async()=>{const h=fixture();h.open('a b',50);const p=h.loadMedical();assert.equal(h.pending[0].url,'/a%20b/medical?offset=50');assert.equal(h.ms.textContent,'Wczytywanie…');assert.equal(h.mp.disabled,true);assert.equal(h.mn.disabled,true);h.pending[0].resolve([]);await p;});
test('confirmed current rows rendered once',async()=>{const h=fixture();h.open('a');const p=h.loadMedical(),rows=[{}];h.pending[0].resolve(rows);await p;assert.equal(h.rows(),rows);assert.equal(h.renders(),1);assert.equal(h.mp.disabled,true);assert.equal(h.mn.disabled,true);});
test('full later page keeps both buttons available',async()=>{const h=fixture();h.open('a',50);const p=h.loadMedical();h.pending[0].resolve(Array(50).fill({}));await p;assert.equal(h.mp.disabled,false);assert.equal(h.mn.disabled,false);});
test('late success after newer page ignored',async()=>{const h=fixture();h.open('a');const p=h.loadMedical(),q=h.loadMedical(),fresh=[{}];h.pending[1].resolve(fresh);await q;h.pending[0].resolve([{},{}]);await p;assert.equal(h.rows(),fresh);assert.equal(h.renders(),1);});
test('late error after newer page ignored',async()=>{const h=fixture();h.open('a');const p=h.loadMedical(),q=h.loadMedical();h.pending[1].resolve([]);await q;h.pending[0].reject(Error('obsolete'));await p;assert.equal(h.renders(),1);});
test('late error after close ignored',async()=>{const h=fixture();h.open('a');const p=h.loadMedical();h.close();h.pending[0].reject(Error('obsolete'));await p;assert.equal(h.renders(),0);});
test('late error after switching patient ignored',async()=>{const h=fixture();h.open('a');const p=h.loadMedical();h.open('b');const q=h.loadMedical();h.pending[1].resolve([]);await q;h.pending[0].reject(Error('obsolete'));await p;assert.equal(h.renders(),1);});
test('reopened same patient still ignores stale error',async()=>{const h=fixture();h.open('a');const p=h.loadMedical();h.close();h.open('a');const q=h.loadMedical();h.pending[1].resolve([]);await q;h.pending[0].reject(Error('obsolete'));await p;assert.equal(h.renders(),1);});
test('current error remains visible to caller',async()=>{const h=fixture();h.open('a');const p=h.loadMedical();h.pending[0].reject(Error('current failure'));await assert.rejects(p,/current failure/);assert.equal(h.renders(),0);});
}

{
const patientSource=readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const helper=patientSource.match(/^ function searchKey\(value,fold=false\)\{[^\n]+\}$/m)?.[0];
assert.ok(helper,'missing name search helper');
const searchKey=vm.runInNewContext(helper+'\nsearchKey');
const cases=[
 ['Łukasz','lukasz'],['Żółć','zolc'],['ŚWIĘTOŃ','swieton'],['  Anna\tKowalska  ','anna kowalska'],
 ['Dąbrowski','dabrowski'],['Jo\u0301zef','jozef'],['Ćwik','cwik'],['Agnieszka','agnieszka'],
 ['Nowak\u00a0Kowalski','nowak kowalski'],['','']
];
for(const [name,expected] of cases)test('name search normalization '+JSON.stringify(name),()=>assert.equal(searchKey(name,true),expected));
}

{
const medicalSource=readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=medicalSource.indexOf(' async function loadMedical(');
const end=medicalSource.indexOf('\n function renderMedical(){',start);
assert.ok(start>=0&&end>start,'missing medical loader');
function shapeFixture(){
 const pending=[],ms={},mp={disabled:true},mn={disabled:true};let renders=0;
 const api=vm.runInNewContext('let medicalPatient={id:"synthetic"},medicalTicket=0,medicalOffset=0,medicalRows=[];\n'+medicalSource.slice(start,end)+'\n({loadMedical,rows:()=>medicalRows})',{req:()=>new Promise(resolve=>pending.push(resolve)),ml:{replaceChildren(){}},ms,mp,mn,renderMedical(){renders++;}});
 return {...api,pending,ms,mp,mn,renders:()=>renders};
}
for(const [name,value] of [['null',null],['object',{}],['string','invalid'],['too many',Array(51).fill({})],['sparse',Array(2)],['null row',[null]],['array row',[[]]],['numeric row',[2]]]){
 test('reject malformed medical page '+name,async()=>{const h=shapeFixture();const p=h.loadMedical();h.pending[0](value);let reason='';try{await p;}catch(e){reason=e.message;}assert.equal(reason,'Nieprawidłowa odpowiedź dokumentacji');assert.equal(h.renders(),0);assert.equal(h.rows().length,0);assert.equal(h.mp.disabled,true);assert.equal(h.mn.disabled,true);});
}
test('accept valid dense page',async()=>{const h=shapeFixture();const p=h.loadMedical();const records=[{id:'synthetic'}];h.pending[0](records);await p;assert.equal(h.rows(),records);assert.equal(h.renders(),1);});
test('ignore malformed stale page',async()=>{const h=shapeFixture();const old=h.loadMedical(),fresh=h.loadMedical();const rows=[{id:'synthetic'}];h.pending[1](rows);await fresh;h.pending[0](null);await old;assert.equal(h.rows(),rows);assert.equal(h.renders(),1);});
}
