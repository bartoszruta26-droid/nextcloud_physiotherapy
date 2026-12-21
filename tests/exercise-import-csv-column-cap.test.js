/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {prepareCsv}=require('../js/exercise-import.js');

const headings='difficulty,bodyRegion,equipment,precautions,instructions,description,category,title';
const first='intermediate,Bark,Guma,"Uwaga, próbna","Krok ""A""",Test,fitness,Próba A';
const second='beginner,Stopa,Taśma,Uwaga,Krok,Test,gymnastics,Próba B';

test('all eight supported columns map after reordering, including quoted commas',()=>{
    const result=prepareCsv([headings,first,second].join('\r\n'));
    assert.equal(result.rejected,0);
    assert.deepEqual(result.items.map(row=>[row.title,row.category,row.bodyRegion,row.equipment,
        row.difficulty,row.instructions]),[
        ['Próba A','fitness','Bark','Guma','intermediate','Krok "A"'],
        ['Próba B','gymnastics','Stopa','Taśma','beginner','Krok'],
    ]);
    assert.ok(result.items[0].precautions.endsWith('\nUwaga, próbna'));
    assert.ok(result.items[0].description.endsWith('\nTest'));
});

test('a ninth field rejects the file even if empty or after an otherwise valid row',()=>{
    for(const input of [
        [headings+',extra',first],
        [headings,first,second+','],
        [headings,first,second+',"extra, quoted"'],
    ]) assert.throws(()=>prepareCsv(input.join('\n')), /Za dużo kolumn CSV/);
});
