/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const vm=require('node:vm');

const source=readFileSync(join(__dirname,'../apps/nextcloud_patients/js/therapy-history.js'),'utf8');
const start=source.indexOf(' function compareVersions(');
const end=source.indexOf('\n function show(',start);
assert.ok(start>=0&&end>start);
const add=(parent,tag,text)=>{
 const node={tag,text,children:[]};
 parent.children.push(node);
 return node;
};
const compare=vm.runInNewContext(source.slice(start,end)+'\ncompareVersions',{add});
const A='a'.repeat(32),B='b'.repeat(32),X='c'.repeat(32);
const item=(exerciseId,title,sets)=>({exerciseId,title,sets,repetitions:0,durationSeconds:0,restSeconds:0});
const a=item(A,'Próba A',2),b=item(B,'Próba B',3),x=item(X,'Próba X',1);
const record=(items,revision)=>({revision,plan:{title:'Fikcyjny konspekt',description:'',items}});
function lines(older,newer){
 const box={children:[]};
 compare(box,record(older,1),record(newer,2));
 return box.children[0].children.filter(x=>x.tag==='p').map(x=>x.text).join('\n');
}
const noDosage=output=>assert.doesNotMatch(output,/ · (Serie|Powtórzenia|Czas|Przerwa)/);

test('insertion before unchanged rows is reported only as an insertion',()=>{
 const output=lines([a,b],[x,a,b]);
 assert.equal(output,'Dodano pozycję 1: Próba X');
});
test('removing the first row does not invent a parameter change or a move',()=>{
 assert.equal(lines([a,b],[b]),'Usunięto pozycję 1: Próba A');
});
test('reordering two unchanged rows is distinct from changing a parameter',()=>{
 const output=lines([a,b],[b,a]);
 assert.match(output,/Zmieniono kolejność/);
 noDosage(output);
});
test('a real change on a known row is reported even when it moves',()=>{
 const output=lines([a,b],[b,{...a,sets:5}]);
 assert.match(output,/Pozycja 1 → 2 · Serie: 2 → 5/);
 assert.equal((output.match(/ · Serie:/g)||[]).length,1);
 assert.match(output,/Zmieniono kolejność/);
});
test('duplicate occurrences show uncertainty instead of matching doses by position',()=>{
 const output=lines([a,{...a,sets:7},b],[{...a,sets:7},a,b]);
 assert.match(output,/Nie można jednoznacznie.*powtórzone ćwiczenie/);
 assert.match(output,/Przed: 1\. Próba A, 2\. Próba A; po: 1\. Próba A, 2\. Próba A/);
 noDosage(output);
});
test('shared title does not pair different exercise identifiers',()=>{
 const output=lines([a],[{...x,title:a.title}]);
 assert.match(output,/Usunięto pozycję 1: Próba A/);
 assert.match(output,/Dodano pozycję 1: Próba A/);
 noDosage(output);
});
test('missing or malformed identifiers cannot supply dosage comparisons',()=>{
 const output=lines([{title:'Fikcyjny A',sets:2}],[{exerciseId:'invalid',title:'Fikcyjny B',sets:5}]);
 assert.match(output,/brak poprawnego identyfikatora/);
 noDosage(output);
});
