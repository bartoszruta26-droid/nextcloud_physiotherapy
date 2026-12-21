/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const {create,isValidName}=require('../js/plan-section-templates.js');

const item={title:'Próba',exerciseId:'synth',section:'A',notes:'',sets:1,
 repetitions:1,durationSeconds:0,restSeconds:0};

test('a whitespace-and-format-only name neither saves a template nor renames an existing one',()=>{
 const s=create();
 s.save('Widoczna nazwa',[item]);
 for(const name of ['\u200B',' \u2060\u200D\u00A0','\u200E\u200F']){
  assert.equal(isValidName(name),false);
  assert.throws(()=>s.save(name,[item]),/widoczny/);
  assert.throws(()=>s.rename('Widoczna nazwa',name),/widoczny/);
  assert.deepEqual(s.list(),[{name:'Widoczna nazwa',count:1}]);
  assert.deepEqual(s.load('Widoczna nazwa'),[item]);
 }
});

test('visible names preserve joining characters without rewriting the chosen name',()=>{
 const s=create();
 const name='Rodzina 👩‍👩‍👧‍👦';
 assert.equal(s.save(name,[item]),name);
 assert.equal(s.list()[0].name,name);
 assert.deepEqual(s.load(name),[item]);
});
