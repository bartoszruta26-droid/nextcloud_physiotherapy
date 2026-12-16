const assert=require('node:assert/strict');
const {normalize,filterRows,regions,page,matchesArea}=require('../js/catalogue-filter.js');
const rows=[{id:'a',title:'Ćwiczenie 10',category:'rehabilitation',difficulty:'beginner',bodyRegion:'Łokieć',equipment:'',editable:true,updatedAt:2},{id:'b',title:'Ćwiczenie 2',category:'fitness',difficulty:'advanced',bodyRegion:'łokieć',equipment:'Piłka',editable:false,updatedAt:3}];
assert.equal(normalize('ŁÓDŹ'),'lodz');
assert.deepEqual(filterRows(rows,{search:'cwiczenie lokiec'}).map(x=>x.id),['b','a']);
assert.deepEqual(filterRows(rows,{scope:'own',difficulty:'beginner',noEquipment:true,region:'lokiec'}).map(x=>x.id),['a']);
assert.deepEqual(filterRows(rows,{scope:'shared',category:'rehabilitation'}),[]);
assert.deepEqual(filterRows(rows,{sort:'recent'}).map(x=>x.id),['b','a']);
assert.deepEqual(regions(rows),['Łokieć']);
assert.deepEqual(page(rows,5,1),{rows:[rows[1]],current:1,pages:2,total:2});
assert.equal(page([],0).pages,1);assert.throws(()=>page(rows,0,0));
assert.equal(rows[0].id,'a');
console.log('Catalogue filtering tests OK');

assert.equal(matchesArea('Łokieć','arm'),true);
assert.equal(matchesArea('kolano; stopa','foot'),true);
assert.equal(matchesArea('shoulders','shoulder'),true);
assert.equal(matchesArea('nieznany opis','arm'),false);
assert.equal(matchesArea('',''),true);
assert.equal(matchesArea('Łokieć','toString'),false);
assert.deepEqual(filterRows(rows,{area:'arm',scope:'own'}).map(x=>x.id),['a']);
assert.deepEqual(filterRows(rows,{area:'leg'}),[]);

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const filterApi = require('../js/catalogue-filter.js');
const catalogue = fs.readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');

function fakeElement() {
  const handlers = {};
  return {
    children: [], value: '', checked: false,
    get options() { return this.children; },
    addEventListener(type, cb) { handlers[type] = cb; },
    invoke(type, ...args) { return handlers[type]?.(...args); },
    replaceChildren() { this.children = []; this.value = ''; },
    append(node) { this.children.push(node); },
  };
}

test('refresh retains an equivalent region spelling rather than widening the catalogue', async () => {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, fakeElement());
    return elements.get(id);
  };
  get('physio-app').dataset = {api: '/synthetic-exercises'};
  const mockForm = get('physio-form');
  mockForm.elements = {id: {value: 'fake-edit'}};
  mockForm.reset = () => {};
  mockForm.querySelector = () => ({disabled: false});
  const first = [
    {id: 'arm', bodyRegion: 'Łokieć', title: 'Ćwiczenie A', editable: false},
    {id: 'leg', bodyRegion: 'Kolano', title: 'Ćwiczenie B', editable: false},
  ];
  const refreshed = [{...first[0], bodyRegion: 'łokieć'}, first[1]];
  let reads = 0;
  vm.runInNewContext(catalogue, {
    PhysioCatalogueFilter: filterApi,
    OC: {requestToken: 'offline-fixture'},
    FormData: class { *[Symbol.iterator]() { yield ['id', 'fake-edit']; } },
    document: {getElementById: get, createElement: fakeElement},
    fetch: async (_url, init) => ({
      ok: true, json: async () => init.method === 'GET' ? (++reads === 1 ? first : refreshed) : {},
    }),
  });
  await new Promise(resolve => setImmediate(resolve));
  get('physio-region').value = 'Łokieć';
  get('physio-region').invoke('change');
  const titles = () => get('physio-list').children.map(card => card.children[0].textContent);
  assert.deepEqual(titles(), ['Ćwiczenie A']);
  await mockForm.invoke('submit', {preventDefault() {}});
  assert.equal(get('physio-region').value, 'łokieć');
  assert.deepEqual(titles(), ['Ćwiczenie A']);
});

// Exercise the real refresh function with deterministic request completion order.
function refreshHarness(){
 const start=catalogue.indexOf(' async function refresh(){');
 const end=catalogue.indexOf('\n form.addEventListener',start);
 assert.ok(start>=0&&end>start,'missing refresh function');
 const pending=[],messages=[],region=fakeElement();
 let renders=0;
 const request=()=>new Promise((resolve,reject)=>pending.push({resolve,reject}));
 const api=vm.runInNewContext(`
  let rows=[],refreshTicket=0;
  ${catalogue.slice(start,end)}
  ({refresh,seen:()=>rows})
 `,{request,region,PhysioCatalogueFilter:filterApi,
  add(parent){const el=fakeElement();parent.append(el);return el;},
  render(){renders++;},notify(message){messages.push(message);}});
 return {...api,pending,messages,renders:()=>renders};
}
test('superseded catalogue error cannot replace current results',async()=>{
 const h=refreshHarness();
 const first=h.refresh(),second=h.refresh();
 const latest=[{title:'Synthetic latest',bodyRegion:'Łokieć'}];
 h.pending[1].resolve(latest);await second;
 h.pending[0].reject(Error('obsolete failure'));await first;
 assert.equal(h.seen(),latest);assert.equal(h.renders(),1);
 assert.deepEqual(h.messages,['Liczba ćwiczeń: 1']);
});
test('current catalogue error still reaches the caller',async()=>{
 const h=refreshHarness();
 const first=h.refresh(),second=h.refresh();
 h.pending[1].reject(Error('current failure'));
 await assert.rejects(second,/current failure/);
 h.pending[0].resolve([{title:'Old',bodyRegion:'Kolano'}]);await first;
 assert.equal(h.seen().length,0);assert.equal(h.renders(),0);
 assert.deepEqual(h.messages,[]);
});

// Synthetic catalogue: consistent whitespace and case normalization.
assert.equal(normalize('  DOLNY\t  ODCINEK  '),'dolny odcinek');
assert.equal(matchesArea('odcinek   lędźwiowy','torso'),true);
assert.equal(matchesArea('staw\u00a0skokowy','foot'),true);
assert.equal(matchesArea('nieznany;  staw  kolanowy','leg'),true);
const extra=[{id:'c',title:'Próba',bodyRegion:'Dolny   odcinek',equipment:'',editable:true}];
assert.equal(filterRows(extra,{region:'dolny odcinek'}).length,1);
assert.deepEqual(regions([...extra,{...extra[0],id:'d',bodyRegion:'dolny odcinek'}]),['Dolny   odcinek']);
assert.equal(filterRows(extra,{search:'próba  dolny'}).length,1);
assert.equal(filterRows(extra,{search:'próba nieobecny'}).length,0);
assert.deepEqual(page(extra,-1,1),{rows:extra,current:0,pages:1,total:1});
assert.throws(()=>page(extra,0,101));

 // Exact, explicitly written labels; no inferred clinical classification.
 for(const [label,area] of [['Głowa i szyja','head'],['stawy barkowe','shoulder'],['Kończyny górne','arm'],['Tułów','torso'],['Biodra i miednica','hip'],['Uda, kolana i podudzia','leg'],['Stopy i stawy skokowe','foot'],['upper limbs','arm'],['ankles','foot']])assert.equal(matchesArea(label,area),true,label);
 assert.equal(matchesArea('głowa\nkolano','leg'),true);
 assert.equal(matchesArea('głowa | stopa','foot'),true);
 assert.equal(matchesArea('ból kolana','leg'),false);
 assert.equal(matchesArea('nieznane','head'),false);
 assert.equal(matchesArea('Głowa i szyja','leg'),false);
 console.log('Atlas exact label regressions OK');

{
// Isolated handler tests with synthetic exercise records, no server.
const first=catalogue.indexOf(" form.addEventListener('submit'");
const last=catalogue.indexOf("\n form.addEventListener('reset'",first);
assert.ok(first>=0&&last>first);
const source=catalogue.slice(first,last);
function fixture(id='',failWrite=false,failRefresh=false){
 let submit,finishWrite,finishRefresh,requests=[],notices=[],resets=0,refreshes=0,prevented=0;
 const button={disabled:false},form={elements:{id:{value:id}},addEventListener(_,fn){submit=fn;},querySelector(){return button;},reset(){resets++;}};
 vm.runInNewContext(source,{form,numeric:['sets'],FormData:class{*[Symbol.iterator](){yield ['id',id];yield ['title','Próba'];yield ['sets','2'];}},request:(...args)=>{requests.push(args);return new Promise((ok,no)=>{finishWrite=()=>failWrite?no(Error('write failed')):ok({});});},refresh:()=>{refreshes++;return new Promise((ok,no)=>{finishRefresh=()=>failRefresh?no(Error('refresh failed')):ok();});},notify:m=>notices.push(m)});
 return {button,form,requests,notices,fire:()=>submit({preventDefault(){prevented++;}}),write:()=>finishWrite(),refresh:()=>finishRefresh(),resets:()=>resets,refreshes:()=>refreshes,prevented:()=>prevented};
}
const settle=()=>new Promise(setImmediate);
test('double create submits only once',()=>{let h=fixture();h.fire();h.fire();assert.equal(h.requests.length,1);});
test('double edit submits only once',()=>{let h=fixture('a b');h.fire();h.fire();assert.equal(h.requests.length,1);});
test('default prevented for both events',()=>{let h=fixture();h.fire();h.fire();assert.equal(h.prevented(),2);});
test('still locked during refresh',async()=>{let h=fixture();let p=h.fire();h.write();await settle();h.fire();assert.equal(h.requests.length,1);h.refresh();await p;});
test('successful save resets once and refreshes once',async()=>{let h=fixture();let p=h.fire();h.write();await settle();h.refresh();await p;assert.equal(h.resets(),1);assert.equal(h.refreshes(),1);assert.equal(h.button.disabled,false);});
test('write failure keeps draft and unlocks',async()=>{let h=fixture('x',true);let p=h.fire();h.write();await p;assert.equal(h.resets(),0);assert.equal(h.form.elements.id.value,'x');assert.equal(h.button.disabled,false);assert.deepEqual(h.notices,['write failed']);});
test('refresh failure reports confirmed save',async()=>{let h=fixture('x',false,true);let p=h.fire();h.write();await settle();h.refresh();await p;assert.equal(h.resets(),1);assert.equal(h.button.disabled,false);assert.deepEqual(h.notices,['Zapisano ćwiczenie, ale nie udało się odświeżyć katalogu.']);});
test('retry after failed write',async()=>{let h=fixture('',true);let p=h.fire();h.write();await p;let q=h.fire();assert.equal(h.requests.length,2);h.write();await q;});
test('edit encodes id and numeric values',async()=>{let h=fixture('a b');let p=h.fire();assert.deepEqual(JSON.parse(JSON.stringify(h.requests[0])),['/a%20b','PUT',{exercise:{title:'Próba',sets:2}}]);h.write();await settle();h.refresh();await p;});
test('create removes identifier',async()=>{let h=fixture();let p=h.fire();assert.deepEqual(JSON.parse(JSON.stringify(h.requests[0])),['','POST',{exercise:{title:'Próba',sets:2}}]);h.write();await settle();h.refresh();await p;});
}

{
const exerciseRows=[{id:'a',title:'Ćwiczenie 10',category:'rehabilitation',difficulty:'beginner',bodyRegion:'Łokieć',equipment:'',editable:true,precautions:'Nie obciążać łokcia',mediaReference:'Film demonstracyjny'},{id:'b',title:'Ćwiczenie 2',category:'fitness',difficulty:'advanced',bodyRegion:'Kolano',equipment:'Piłka',editable:false,precautions:'Próba kontrolna',mediaReference:'Schemat ruchu'},{id:'c',title:'Inne',category:'fitness',internalNote:'Ukryta metadana'}];
const ids=opts=>filterRows(exerciseRows,opts).map(r=>r.id);
for(const [name,opts,expected] of [
 ['precaution field',{search:'obciazac'},['a']],
 ['media field',{search:'demonstracyjny'},['a']],
 ['search across visible fields',{search:'lokiec demonstracyjny'},['a']],
 ['normalize Polish marks',{search:'PRÓBA KONTROLNA'},['b']],
 ['category stays restrictive',{search:'film',category:'fitness'},[]],
 ['body area stays restrictive',{search:'film',area:'leg'},[]],
 ['scope stays restrictive',{search:'schemat',scope:'own'},[]],
 ['unknown fields remain excluded',{search:'metadana'},[]],
 ['missing optional fields tolerated',{search:'inne'},['c']],
 ['natural order unaffected',{search:'cwiczenie'},['b','a']],
])test(name,()=>assert.deepEqual(ids(opts),expected));
}

{
const sortIds=(a,b)=>filterRows([{id:'a',title:'A',updatedAt:a},{id:'b',title:'B',updatedAt:b}],{sort:'recent'}).map(x=>x.id);
test('infinite timestamp ranks as unknown',()=>assert.deepEqual(sortIds(Infinity,2),['b','a']));
test('string infinity ranks as unknown',()=>assert.deepEqual(sortIds('Infinity',2),['b','a']));
test('negative timestamp ranks as unknown',()=>assert.deepEqual(sortIds(0,-1),['a','b']));
test('boolean timestamp ranks as unknown',()=>assert.deepEqual(sortIds(0,true),['a','b']));
test('array timestamp ranks as unknown',()=>assert.deepEqual(sortIds(0,[100]),['a','b']));
test('invalid string ranks as unknown',()=>assert.deepEqual(sortIds('bad',2),['b','a']));
test('numeric timestamp string preserved',()=>assert.deepEqual(sortIds(1,'3'),['b','a']));
test('equal timestamps retain natural order',()=>assert.deepEqual(sortIds(2,2),['a','b']));
test('missing timestamp ranks after known',()=>assert.deepEqual(sortIds(undefined,2),['b','a']));
test('title sort independent from timestamp',()=>assert.deepEqual(filterRows([{id:'a',title:'A',updatedAt:1},{id:'b',title:'B',updatedAt:100}],{sort:'title'}).map(x=>x.id),['a','b']));
}

{
const typeTest=require('node:test');
const find=(field,value,term)=>filterRows([{id:'fixture',title:'Synthetic',[field]:value}],{search:term}).map(r=>r.id);
for(const field of ['description','instructions','bodyRegion','equipment','precautions','mediaReference'])typeTest('ignore malformed '+field,()=>assert.deepEqual(find(field,['sentinel'],'sentinel'),[]));
typeTest('ignore numeric text field',()=>assert.deepEqual(find('notes',42,'42'),[]));
typeTest('ignore boolean description',()=>assert.deepEqual(find('description',true,'true'),[]));
typeTest('valid multilingual text remains searchable',()=>assert.deepEqual(find('description','Ćwiczenie łokcia','cwiczenie lokcia'),['fixture']));
typeTest('title search works despite malformed description',()=>assert.deepEqual(find('description',{value:'other'},'synthetic'),['fixture']));
}

test('combined filters preserve complete, unique pagination after source refresh',()=>{
 const fixtures=Array.from({length:13},(_,i)=>Object.freeze({id:String(i),title:'Próba '+i,category:'fitness',difficulty:'beginner',bodyRegion:'Łokieć',equipment:'',editable:true}));
 const excluded=[{...fixtures[0],id:'shared',editable:false},{...fixtures[0],id:'equipment',equipment:'Piłka'},{...fixtures[0],id:'region',bodyRegion:'Kolano'},{...fixtures[0],id:'difficulty',difficulty:'advanced'},{...fixtures[0],id:'category',category:'rehabilitation'}];
 const opts={search:'proba',category:'fitness',difficulty:'beginner',region:'lokiec',area:'arm',scope:'own',noEquipment:true,sort:'title'};
 for(const source of [[...fixtures,...excluded],[...excluded,...fixtures.slice().reverse()]]){
  const filtered=filterRows(Object.freeze(source),opts);
  assert.deepEqual(filtered.map(r=>r.id),fixtures.map(r=>r.id));
  for(const size of [1,2,5,13,20]){
   const ids=[];
   for(let p=0;p<Math.ceil(fixtures.length/size);p++)ids.push(...page(filtered,p,size).rows.map(r=>r.id));
   assert.deepEqual(ids,fixtures.map(r=>r.id));
  }
 }
});


{
const regression=require('node:test');
const records=Array.from({length:31},(_,i)=>({id:String(i).padStart(2,'0'),title:'Ćwiczenie '+(i+1),bodyRegion:i%2?'Kolano':'Łokieć',category:'rehabilitation',difficulty:'beginner',editable:true,equipment:''}));
const selected=()=>filterRows(records,{area:'arm',category:'rehabilitation',difficulty:'beginner',scope:'own',noEquipment:true});
regression('combined filters precede pagination',()=>assert.equal(page(selected(),0,5).total,16));
regression('combined filters preserve natural ordering',()=>assert.deepEqual(page(selected(),0,5).rows.map(r=>r.id),['00','02','04','06','08']));
regression('combined filters second page',()=>assert.deepEqual(page(selected(),1,5).rows.map(r=>r.id),['10','12','14','16','18']));
regression('combined filters final partial page',()=>assert.deepEqual(page(selected(),3,5).rows.map(r=>r.id),['30']));
regression('combined filters clamp stale page',()=>assert.equal(page(selected(),99,5).current,3));
regression('combined filters do not mutate source',()=>assert.equal(records.length,31));
regression('equal titles use deterministic identifier order',()=>assert.deepEqual(filterRows([{id:'b',title:'Próba'},{id:'a',title:'Próba'}]).map(r=>r.id),['a','b']));
regression('equal titles and timestamps use identifier order',()=>assert.deepEqual(filterRows([{id:'b',title:'Próba',updatedAt:2},{id:'a',title:'Próba',updatedAt:2}],{sort:'recent'}).map(r=>r.id),['a','b']));
regression('fractional page index resets',()=>assert.equal(page(selected(),1.5,5).current,0));
regression('fractional page size rejected',()=>assert.throws(()=>page(selected(),0,2.5)));
}


{
const regression=require('node:test');
for(const [label,area] of [['cervical spine','head'],['shoulder joint','shoulder'],['arm','arm'],['forearm','arm'],['hands','arm'],['wrists','arm'],['thoracic spine','torso'],['lumbar spine','torso'],['hip joint','hip'],['legs','leg'],['calf','leg'],['knee joint','leg'],['ankle joint','foot'],['stawy skokowe','foot']]){
 regression('exact anatomical alias: '+label,()=>assert.equal(matchesArea(label,area),true));
}
regression('reject array as anatomical label',()=>assert.equal(matchesArea(['arm'],'arm'),false));
regression('reject object as anatomical label',()=>assert.equal(matchesArea({label:'arm'},'arm'),false));
regression('empty search preserves filtered results',()=>assert.deepEqual(filterRows(rows,{search:'  ',area:'arm',scope:'own'}).map(r=>r.id),['a']));
regression('do not infer anatomical area from symptom phrase',()=>assert.equal(matchesArea('pain in shoulder joint','shoulder'),false));
}
