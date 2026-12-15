const assert=require('node:assert/strict');
const {map,key,prepare,prepareCsv,prepareFile,decodeImportText,describeRejections}=require('../js/exercise-import.js');
const x=map({name:'Sample',category:'stretching',level:'beginner',instructions:['A','B'],primaryMuscles:['shoulders'],images:['unlicensed.jpg'],owner:'other'});
assert.equal(x.category,'gymnastics');assert.equal(x.instructions,'A\nB');assert.equal(x.mediaReference,'');assert.equal(x.bodyRegion,'shoulders');assert.equal(x.owner,undefined);assert.equal(x.sets,0);
assert.throws(()=>map({name:''}));
console.log('Import mapping OK');
const src={name:'Sample',category:'stretching',level:'beginner',primaryMuscles:['shoulders']};
assert.equal(key(map(src)),key(map({...src,name:' SAMPLE '})));
const batch=prepare([src,{...src,name:' SAMPLE '},{name:''},{...src,name:'Other'}]);assert.equal(batch.items.length,2);assert.equal(batch.duplicates,1);assert.equal(batch.rejected,1);
assert.equal(prepare([src],[map(src)]).duplicates,1);assert.throws(()=>prepare({}));assert.throws(()=>prepare(Array(5001).fill(src)));

 // Unicode and tuple-key regressions using synthetic exercise labels only.
 const symbol='🟢';
 assert.equal(map({name:symbol.repeat(160)}).title,symbol.repeat(160));
 assert.throws(()=>map({name:symbol.repeat(161)}));
 assert.equal(map({name:'  '+symbol.repeat(160)+'  '}).title,symbol.repeat(160));
 assert.throws(()=>map({name:'\ud800'}));
 assert.equal(map({name:'X',instructions:['a'.repeat(15999)+symbol+'b']}).instructions,'a'.repeat(15999)+symbol);
 assert.equal(map({name:'X',equipment:'a'.repeat(999)+symbol+'b'}).equipment,'a'.repeat(999)+symbol);
 assert.equal(map({name:'X',primaryMuscles:['a'.repeat(159)+symbol+'b']}).bodyRegion,'a'.repeat(159)+symbol);
 assert.throws(()=>map({name:'X',instructions:['A','\ud800','B']}));
 assert.throws(()=>map({name:'X',equipment:'\ud800'}));
 assert.equal(key({title:'Ａ',category:'fitness'}),key({title:'a',category:'fitness'}));
 assert.notEqual(key({title:'a',category:'b',bodyRegion:'c\u001fd',equipment:'e'}),key({title:'a',category:'b',bodyRegion:'c',equipment:'d\u001fe'}));
 console.log('Unicode import regressions OK');

// Synthetic batch invariants. No imported treatment prescription or media trust.
const source={name:'Synthetic batch',category:'strength',level:'unknown',sets:99,repetitions:99,durationSeconds:99,restSeconds:99,mediaReference:'external',images:['external'],owner:'someone'};
const neutral=map(source);
assert.deepEqual([neutral.sets,neutral.repetitions,neutral.durationSeconds,neutral.restSeconds],[0,0,0,0]);
assert.equal(neutral.mediaReference,'');
assert.equal(neutral.owner,undefined);
assert.equal(neutral.difficulty,'beginner');
assert.equal(neutral.category,'fitness');
assert.equal(prepare([]).items.length,0);
const existing=[map(source)];const before=JSON.stringify(existing);
const result=prepare([source,{name:'Other'},{name:' OTHER '},null],existing);
assert.deepEqual([result.items.length,result.duplicates,result.rejected],[1,2,1]);
assert.equal(JSON.stringify(existing),before);
const boundary=prepare(Array(5000).fill(source));
assert.deepEqual([boundary.items.length,boundary.duplicates,boundary.rejected],[1,4999,0]);
assert.throws(()=>prepare([source],null));
console.log('Synthetic batch regressions OK');

const diagnostics=prepare([null,{name:''},{name:'x'.repeat(161)},{name:'\ud800'},{name:'X',equipment:'\ud800'},{name:'X',instructions:['\ud800']},{name:'Valid'},{name:' VALID '}]);
assert.deepEqual(diagnostics.rejectionReasons,{missingName:2,nameTooLong:1,invalidUnicode:3,other:0});
assert.equal(diagnostics.rejected,6);
assert.equal(diagnostics.duplicates,1);
assert.equal(diagnostics.items.length,1);
assert.equal(Object.values(diagnostics.rejectionReasons).reduce((a,b)=>a+b,0),diagnostics.rejected);
assert.deepEqual(prepare([]).rejectionReasons,{missingName:0,nameTooLong:0,invalidUnicode:0,other:0});
assert.equal(JSON.stringify(diagnostics.rejectionReasons).includes('Valid'),false);
console.log('Rejection diagnostics OK');

assert.equal(describeRejections(diagnostics.rejectionReasons),'brak nazwy: 2; za długa nazwa: 1; niepoprawny Unicode: 3');
assert.equal(describeRejections(prepare([]).rejectionReasons),'');
assert.equal(describeRejections({other:1}),'inne błędy: 1');
assert.equal(describeRejections({other:-1,unknown:50,missingName:'3'}),'');
assert.equal(describeRejections(null),'');

const csv=prepareCsv('\uFEFFtitle,category,instructions,bodyRegion\r\n"Próba, A",fitness,"Linia 1\r\nLinia ""2""",Łokieć\r\n');
assert.equal(csv.items.length,1);
assert.equal(csv.items[0].title,'Próba, A');
assert.equal(csv.items[0].instructions,'Linia 1\r\nLinia "2"');
assert.equal(csv.items[0].bodyRegion,'Łokieć');
assert.match(csv.items[0].description,/lokalny CSV/);
assert.equal(csv.items[0].description.includes('Unlicense'),false);
assert.deepEqual([csv.items[0].sets,csv.items[0].repetitions,csv.items[0].durationSeconds,csv.items[0].restSeconds],[0,0,0,0]);
assert.equal(csv.items[0].mediaReference,'');
assert.equal(prepareCsv('title,category\nX,fitness\nx,fitness').duplicates,1);
assert.equal(prepareCsv('title,category\nX,unknown').rejected,1);
assert.equal(prepareCsv('title,category\n').items.length,0);
for(const invalid of ['title,title,category\nX,X,fitness','title,category,owner\nX,fitness,owner','title,category\n"X,fitness','title,category\nX','title,category\n"X"x,fitness'])assert.throws(()=>prepareCsv(invalid));
assert.throws(()=>prepareCsv('title,category\n'+'X,fitness\n'.repeat(5001)));
console.log('Local CSV regressions OK');

const encoded=new TextEncoder().encode('title,category\nŁokieć,fitness');
assert.equal(prepareFile(decodeImportText(encoded),'LOCAL.CSV').items[0].title,'Łokieć');
assert.equal(prepareFile('\uFEFF[{"name":"Sample"}]','source.JSON').items.length,1);
assert.throws(()=>decodeImportText(Uint8Array.from([0xc3,0x28])),/UTF-8/);
assert.throws(()=>decodeImportText(new Uint8Array(10000001)),/Limit/);
assert.throws(()=>prepareFile('title,category\nX,fitness','file.txt'));
assert.throws(()=>prepareFile('{}','file.json'));
assert.equal(prepareFile('title,category\nX,fitness','file.csv',[{title:'X',category:'fitness'}]).duplicates,1);
console.log('Local file routing tests OK');

const emptyRecords=prepareCsv('title,category\n,\n"",""\n\nX,fitness\n');
assert.equal(emptyRecords.rejected,2);
assert.equal(emptyRecords.rejectionReasons.missingName,2);
assert.equal(emptyRecords.items.length,1);
assert.equal(prepareCsv('title,category\n\n\r\nX,fitness\n\n').rejected,0);
assert.equal(prepareCsv('title,category\n,').rejected,1);
assert.equal(prepareCsv('title,category\n"",""').rejected,1);
assert.equal(prepareCsv('title,category\n'+',\n'.repeat(5000)).rejected,5000);
assert.throws(()=>prepareCsv('title,category\n'+',\n'.repeat(5001)));
assert.throws(()=>prepareCsv('title,category\n""\n'));
console.log('Explicit empty CSV record regressions OK');

// Reconcile the stale file regression from #2 with the current paginated importer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const ui=fs.readFileSync(path.join(__dirname,'../js/import-ui.js'),'utf8');
function previewFixture(){
 const nodes=new Map();let requests=0;
 function element(){return {children:[],value:'',files:[],textContent:'',disabled:false,append(...n){this.children.push(...n);},replaceChildren(){this.children=[];},addEventListener(type,fn){this[type]=fn;}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('physio-app').dataset={api:'/synthetic'};
 vm.runInNewContext(ui,{document:{getElementById:get,createElement:element,createTextNode:v=>v},PhysioImport:require('../js/exercise-import.js'),OC:{requestToken:'fixture'},fetch:async()=>{requests++;return {ok:true,json:async()=>[]};}});
 const file=get('physio-import-file'),list=get('physio-import-preview'),status=get('physio-import-status');
 return {choose(...files){file.files=files;return file.change();},labels:()=>list.children.map(n=>n.children[1]),status:()=>status.textContent,save:()=>get('physio-import-save').disabled,requests:()=>requests};
}
const encode=name=>new TextEncoder().encode(JSON.stringify([{name}])).buffer;
const fixtureFile=name=>({name:'fixture.json',size:40,arrayBuffer:async()=>encode(name)});
test('newest import file wins even when older file resolves last',async()=>{
 const v=previewFixture();let resolve;const old=v.choose({name:'fixture.json',size:40,arrayBuffer:()=>new Promise(r=>resolve=r)});
 await v.choose(fixtureFile('Nowe'));const status=v.status();resolve(await fixtureFile('Stare').arrayBuffer());await old;
 assert.deepEqual(v.labels(),[' Nowe – ']);assert.equal(v.status(),status);assert.equal(v.save(),true);
});
test('old import failure does not replace newer preview status',async()=>{
 const v=previewFixture();let reject;const old=v.choose({name:'fixture.json',size:40,arrayBuffer:()=>new Promise((r,j)=>reject=j)});
 await v.choose(fixtureFile('Nowe'));const status=v.status();reject(Error('fixture'));await old;
 assert.deepEqual(v.labels(),[' Nowe – ']);assert.equal(v.status(),status);
});
test('clearing import selection invalidates pending preview',async()=>{
 const v=previewFixture();let resolve;const old=v.choose({name:'fixture.json',size:40,arrayBuffer:()=>new Promise(r=>resolve=r)});
 await v.choose();resolve(await fixtureFile('Stare').arrayBuffer());await old;
 assert.deepEqual(v.labels(),[]);assert.equal(v.status(),'');assert.equal(v.save(),true);
});

test('oversized import is rejected before reading or requesting the catalogue',async()=>{
 const v=previewFixture();
 let readAttempts=0;
 await v.choose({name:'fixture.json',size:10000001,arrayBuffer:async()=>{
  readAttempts++;
  return encode('Nie używać');
 }});
 assert.equal(readAttempts,0);
 assert.equal(v.requests(),0);
 assert.deepEqual(v.labels(),[]);
 assert.match(v.status(),/Limit 10 MB/);
 assert.equal(v.save(),true);

 await v.choose(fixtureFile('Ponowna próba'));
 assert.equal(v.requests(),1);
 assert.deepEqual(v.labels(),[' Ponowna próba – ']);
 assert.doesNotMatch(v.status(),/Limit 10 MB/);
});

{
const start=ui.indexOf(' function filtered(){'),end=ui.indexOf('\n function render(){',start);
assert.ok(start>=0&&end>start);
const previewRows=[
 {exercise:{title:'Ćwiczenie łokcia',bodyRegion:'Łokieć',equipment:'Piłka'}},
 {exercise:{title:'Próba kontrolna',bodyRegion:'Kolano',equipment:''}},
 {exercise:{title:'Zażółć',bodyRegion:'Staw   skokowy',equipment:'Taśma'}}
];
const find=term=>Array.from(vm.runInNewContext(ui.slice(start,end)+'\nfiltered()', {rows:previewRows,search:{value:term}}),r=>r.exercise.title);
for(const [term,expected] of [
 ['cwiczenie lokcia',['Ćwiczenie łokcia']],
 ['ŁOKIEĆ',['Ćwiczenie łokcia']],
 ['pilka',['Ćwiczenie łokcia']],
 ['PROBA KONTROLNA',['Próba kontrolna']],
 ['staw skokowy',['Zażółć']],
 ['staw\u00a0skokowy',['Zażółć']],
 ['tasma',['Zażółć']],
 ['zażółć'.normalize('NFD'),['Zażółć']],
 ['brak wyniku',[]],
 ['',['Ćwiczenie łokcia','Próba kontrolna','Zażółć']]
])test('import preview search '+JSON.stringify(term),()=>assert.deepEqual(find(term),expected));
}
