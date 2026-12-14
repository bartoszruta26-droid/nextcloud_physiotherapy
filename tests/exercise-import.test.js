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
