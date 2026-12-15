const assert=require('node:assert/strict');
const {map,key,prepare}=require('../js/exercise-import.js');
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

// Reconcile the stale file regression from #2 with the current paginated importer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const ui=fs.readFileSync(path.join(__dirname,'../js/import-ui.js'),'utf8');
function previewFixture(){
 const nodes=new Map();
 function element(){return {children:[],value:'',files:[],textContent:'',disabled:false,append(...n){this.children.push(...n);},replaceChildren(){this.children=[];},addEventListener(type,fn){this[type]=fn;}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('physio-app').dataset={api:'/synthetic'};
 vm.runInNewContext(ui,{document:{getElementById:get,createElement:element,createTextNode:v=>v},PhysioImport:require('../js/exercise-import.js'),OC:{requestToken:'fixture'},fetch:async()=>({ok:true,json:async()=>[]})});
 const file=get('physio-import-file'),list=get('physio-import-preview'),status=get('physio-import-status');
 return {choose(...files){file.files=files;return file.change();},labels:()=>list.children.map(n=>n.children[1]),status:()=>status.textContent,save:()=>get('physio-import-save').disabled};
}
const fixtureFile=name=>({size:40,text:async()=>JSON.stringify([{name}])});
test('newest import file wins even when older file resolves last',async()=>{
 const v=previewFixture();let resolve;const old=v.choose({size:40,text:()=>new Promise(r=>resolve=r)});
 await v.choose(fixtureFile('Nowe'));const status=v.status();resolve(await fixtureFile('Stare').text());await old;
 assert.deepEqual(v.labels(),[' Nowe – ']);assert.equal(v.status(),status);assert.equal(v.save(),true);
});
test('old import failure does not replace newer preview status',async()=>{
 const v=previewFixture();let reject;const old=v.choose({size:40,text:()=>new Promise((r,j)=>reject=j)});
 await v.choose(fixtureFile('Nowe'));const status=v.status();reject(Error('fixture'));await old;
 assert.deepEqual(v.labels(),[' Nowe – ']);assert.equal(v.status(),status);
});
test('clearing import selection invalidates pending preview',async()=>{
 const v=previewFixture();let resolve;const old=v.choose({size:40,text:()=>new Promise(r=>resolve=r)});
 await v.choose();resolve(await fixtureFile('Stare').text());await old;
 assert.deepEqual(v.labels(),[]);assert.equal(v.status(),'');assert.equal(v.save(),true);
});
