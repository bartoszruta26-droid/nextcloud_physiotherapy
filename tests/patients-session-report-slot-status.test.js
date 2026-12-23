/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function showSession(');
const end=source.indexOf('\n let recording=',start);
assert.ok(start>=0&&end>start,'real session table renderer');
function node(tag,text){return {tag,text,children:[]};}
const show=vm.runInNewContext(source.slice(start,end)+';showSession;',{
 el(parent,tag,text){const child=node(tag,text);parent.children.push(child);return child;}
});

test('the session report orders synthetic slots and distinguishes zeroes, omissions and unfinished work',()=>{
 const parent=node('test-root','');
 const a=Object.freeze({index:0,exerciseId:'fixture-a',completed:true,repetitions:0,durationSeconds:0,difficulty:0});
 const c=Object.freeze({index:2,exerciseId:'fixture-c',completed:false,repetitions:2,durationSeconds:null});
 const session=Object.freeze({revision:2,reportedAt:0,plannedCount:3,items:Object.freeze([c,a])});
 show(parent,{therapySession:session});
 const table=parent.children[0].children.find(n=>n.tag==='table');
 const heading=table.children.find(n=>n.tag==='thead').children[0].children;
 assert.equal(heading.length,6);
 assert.ok(heading.every(h=>h.tag==='th'&&h.scope==='col'));
 const rows=table.children.find(n=>n.tag==='tbody').children;
 assert.deepEqual(rows.map(row=>row.children.map(col=>col.text)),[
  ['1','fixture-a','Ukończone',0,0,0],
  ['2','—','Brak zgłoszenia','—','—','—'],
  ['3','fixture-c','Nieukończone',2,'—','—']
 ]);
 assert.ok(rows.every(row=>row.children[0].scope==='row'));
 assert.deepEqual(session.items.map(item=>item.index),[2,0]);
});
