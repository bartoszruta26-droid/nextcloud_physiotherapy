const assert=require('node:assert/strict');
const {format}=require('../js/plan-text.js');
const plan={id:'synthetic-id',revision:42,title:'Konspekt próbny',description:'Opis testowy',items:[{title:'A',section:'Rozgrzewka',instructions:'Instrukcja A',precautions:'Uwaga A',equipment:'Piłka',notes:'Notatka A',sets:2,repetitions:0,durationSeconds:5,restSeconds:3},{title:'B'},{title:'A'}]};
const snapshot=JSON.stringify(plan),out=format(plan);
assert.ok(out.startsWith('Konspekt próbny\nOpis: Opis testowy\n'));
assert.ok(out.includes('1. A\nSekcja: Rozgrzewka'));
assert.ok(out.includes('Instrukcja: Instrukcja A'));
assert.ok(out.includes('Środki ostrożności: Uwaga A'));
assert.ok(out.includes('Sprzęt: Piłka\nUwagi: Notatka A'));
assert.ok(out.includes('Serie: 2\nPowtórzenia: 0\nCzas (s): 5\nPrzerwa (s): 3'));
assert.ok(out.indexOf('1. A')<out.indexOf('2. B')&&out.indexOf('2. B')<out.indexOf('3. A'));
assert.ok(!out.includes('synthetic-id')&&!out.includes('42'));
assert.equal(JSON.stringify(plan),snapshot);
assert.equal(format({title:'X',items:[{title:'Y',sets:'2',durationSeconds:-1}]}),'X\n\n1. Y\n');
for(const invalid of [null,{title:'',items:[]},{title:'X',items:[]},{title:'X',items:[{}]},{title:'X',items:Array(101).fill({title:'Y'})}])assert.throws(()=>format(invalid));
console.log('Plain-text plan export regressions OK');

{
// Boundary fixtures for plain-text export; no patient data or network.
const single={title:'Próba',items:[{title:'Pozycja'}]};
const cases=[
 ['maximum item count',()=>{const out=format({title:'Próba',items:Array.from({length:100},(_,i)=>({title:'P'+(i+1)}))});assert.ok(out.endsWith('100. P100\n'));assert.equal(out.match(/^\d+\. /gm).length,100);}],
 ['reject sparse items',()=>assert.throws(()=>format({title:'Próba',items:Array(1)}))],
 ['reject null position',()=>assert.throws(()=>format({...single,items:[null]}))],
 ['reject non-string title',()=>assert.throws(()=>format({...single,title:7}))],
 ['reject whitespace position title',()=>assert.throws(()=>format({...single,items:[{title:' \t '}]}))],
 ['omit whitespace optional strings',()=>assert.equal(format({...single,description:' \n ',items:[{title:'Pozycja',notes:'  '}]}),'Próba\n\n1. Pozycja\n')],
 ['omit non-string optional fields',()=>assert.equal(format({...single,description:{text:'hidden'},items:[{title:'Pozycja',notes:['hidden']}]}),'Próba\n\n1. Pozycja\n')],
 ['omit fractional and unsafe doses',()=>assert.equal(format({...single,items:[{title:'Pozycja',sets:1.5,repetitions:Number.MAX_SAFE_INTEGER+1,durationSeconds:NaN,restSeconds:Infinity}]}),'Próba\n\n1. Pozycja\n')],
 ['preserve zero duration and rest',()=>assert.equal(format({...single,items:[{title:'Pozycja',durationSeconds:0,restSeconds:0}]}),'Próba\n\n1. Pozycja\nCzas (s): 0\nPrzerwa (s): 0\n')],
 ['omit unknown metadata at both levels',()=>assert.equal(format({...single,owner:'fixture-owner',items:[{title:'Pozycja',exerciseId:'fixture-id',unknown:'fixture-secret'}]}),'Próba\n\n1. Pozycja\n')],
];
for(const [name,check] of cases){check();console.log('PASS',name);}
}

{
const test=require('node:test');
const limitCases=[['sets','Serie',100],['repetitions','Powtórzenia',1000],['durationSeconds','Czas (s)',86400],['restSeconds','Przerwa (s)',3600]];
for(const [key,label,max] of limitCases){
 test('omit out-of-range '+key,()=>assert.equal(format({title:'Plan',items:[{title:'A',[key]:max+1}]}),'Plan\n\n1. A\n'));
 test('preserve maximum '+key,()=>assert.equal(format({title:'Plan',items:[{title:'A',[key]:max}]}),'Plan\n\n1. A\n'+label+': '+max+'\n'));
}
test('keep other valid values when one exceeds limit',()=>assert.equal(format({title:'Plan',items:[{title:'A',sets:101,repetitions:0,restSeconds:3}]}),'Plan\n\n1. A\nPowtórzenia: 0\nPrzerwa (s): 3\n'));
test('source record unchanged',()=>{const record=Object.freeze({title:'A',sets:101});format({title:'Plan',items:[record]});assert.equal(record.sets,101);});
}

{
const lineTest=require('node:test');
const fields=['description','section','instructions','precautions','equipment','notes'];
for(const field of fields)lineTest('canonical line endings '+field,()=>{
 const plan={title:'Plan',items:[{title:'A'}]};
 (field==='description'?plan:plan.items[0])[field]='First\r\nSecond\rThird';
 const out=format(plan);
 assert.ok(out.includes('First\nSecond\nThird'));
 assert.ok(!out.includes('\r'));
});
lineTest('title line endings canonical',()=>assert.ok(format({title:'Plan\r\nA',items:[{title:'B'}]}).startsWith('Plan\nA\n')));
lineTest('item title line endings canonical',()=>assert.ok(format({title:'Plan',items:[{title:'A\rB'}]}).includes('1. A\nB\n')));
lineTest('existing LF preserved',()=>assert.equal(format({title:'Plan',items:[{title:'A',notes:'One\nTwo'}]}),'Plan\n\n1. A\nUwagi: One\nTwo\n'));
lineTest('input snapshot unchanged',()=>{const p={title:'Plan',items:[{title:'A',notes:'One\r\nTwo'}]};const before=JSON.stringify(p);format(p);assert.equal(JSON.stringify(p),before);});
}
