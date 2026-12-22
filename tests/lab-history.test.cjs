const {test}=require('node:test');
const assert=require('node:assert/strict');
const {series,changes,mergePage}=require('../apps/nextcloud_patients/js/lab-history.js');
const row=(id,date,value)=>({id,date,value,unit:'mg',loinc:'a',name:'A',createdAt:0});
const a=row('a','2026-01-01',0),b=row('b','2026-01-02',3);
test('sort dates and preserve zero',()=>{
 const groups=series([b,a]);
 assert.deepEqual(changes([...groups.values()][0]),[null,3]);
});
test('split different codes, labels and case sensitive units',()=>{
 assert.equal(series([a,{...b,unit:'Mg'},{...b,loinc:'b'},{...b,name:'B'}]).size,4);
});
test('skip repeats and truncated dates',()=>{
 assert.deepEqual(changes([a,b],a.date),[null,null]);
 assert.deepEqual(changes([a,b,b,row('c','2026-01-03',2)]),[null,null,null,null]);
});
test('reject overlap and incomplete page contracts',()=>{
 assert.throws(()=>mergePage([a],{items:[a],hasMore:false}));
 assert.throws(()=>mergePage([],{items:[b],hasMore:true}));
 assert.deepEqual(mergePage([b],{items:[a],hasMore:false}),[b,a]);
});
