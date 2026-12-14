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
