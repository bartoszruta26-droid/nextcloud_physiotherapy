const {test}=require('node:test');
const assert=require('node:assert/strict');
const {append,references,changes}=require('../apps/nextcloud_patients/js/chart-files.js');
const file={id:'123',name:'private.pdf',location:'a'.repeat(64),version:'b'.repeat(64)};
test('round trip without the name',()=>{
 const text=append('opis',file,8000);
 assert.ok(!text.includes(file.name));
 assert.equal(references(text)[0].id,'123');
 assert.throws(()=>append(text,file,8000));
});
test('ignore malformed lines and enforce size',()=>{
 assert.deepEqual(references('[NCFILE:123:a:b]'),[]);
 assert.throws(()=>append('',file,100));
 assert.throws(()=>append('',{...file,id:'../1'},8000));
});
test('report path and version independently',()=>{
 assert.match(changes(file,{...file,location:'x'}),/inna ścieżka/);
 assert.match(changes(file,{...file,version:'x'}),/zmieniony/);
 assert.throws(()=>changes(file,{...file,id:'1'}));
});
