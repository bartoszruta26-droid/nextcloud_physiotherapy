const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parse,confirmed}=require('../apps/nextcloud_patients/js/lab-import.js');
const head='date\tloinc\tname\tvalue\tunit\tlow\thigh\r\n';
const row='2020-02-29\t123-4\tPróba\t0,25\tmg/L\t0\t';
test('BOM, comma decimals, zero and empty upper bound',()=>{
 const [v]=parse('\uFEFF'+head+row+'\r\n');
 assert.equal(v.low,0);
 assert.equal(v.high,null);
 assert.equal(v.value,0.25);
});
test('reject malformed rows with line numbers',()=>{
 for(const bad of ['2021-02-29','2020-04-31','2100-01-01'])
  assert.throws(()=>parse(head+row.replace('2020-02-29',bad),'2026-01-01'),/Wiersz 2/);
 for(const bad of ['1e4','1,2.3','Infinity','','0x10'])
  assert.throws(()=>parse(head+row.replace('0,25',bad)));
 assert.throws(()=>parse(head+row+'-1'));
});
test('reject normalized duplicates and oversized batches',()=>{
 assert.throws(()=>parse(head+row+'\n'+row.replace(',','.')),/Wiersz 3/);
 assert.throws(()=>parse(head+(row+'\n').repeat(101)),/100/);
});
test('confirm only distinct ids and the next revision',()=>{
 assert.ok(confirmed({revision:2,ids:['a','b']},1,2));
 assert.ok(!confirmed({revision:2,ids:['a','a']},1,2));
 assert.ok(!confirmed({revision:3,ids:['a']},1,1));
 assert.ok(!confirmed({revision:2,ids:['a']},1,2));
});
