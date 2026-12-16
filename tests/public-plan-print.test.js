const test=require('node:test');
const assert=require('node:assert/strict');
const {render,open}=require('../js/public-plan-print.js');
function documentFixture(){
 const createElement=tag=>({tag,children:[],textContent:'',append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},setAttribute(k,v){this[k]=v;},addEventListener(type,fn){this[type]=fn;}});
 return {title:'',documentElement:{},head:createElement('head'),body:createElement('body'),createElement};
}
test('renders reviewed text literally without markup interpolation',()=>{
 const doc=documentFixture();const text='<img src="https://example.invalid/x"> & Synthetic\nSecond line';
 let prints=0;const button=render(doc,text,()=>prints++);
 assert.equal(doc.title,'Konspekt ćwiczeń');assert.equal(doc.documentElement.lang,'pl');
 assert.equal(doc.body.children[0].children[1].tag,'pre');
 assert.equal(doc.body.children[0].children[1].textContent,text);
 assert.equal(doc.body.children[0].children[1].children.length,0);
 assert.equal(prints,0);button.click();assert.equal(prints,1);
});
test('print document contains only the reviewed text and local controls',()=>{
 const doc=documentFixture();doc.body.append(doc.createElement('private-fixture'));
 render(doc,'Synthetic',()=>{});
 assert.equal(doc.body.children.length,1);
 assert.deepEqual(doc.body.children[0].children.map(x=>x.tag),['div','pre']);
 assert.match(doc.head.children[0].textContent,/@media print/);
 assert.doesNotMatch(doc.head.children[0].textContent,/https?:|@import/);
});
test('blocked new window fails without navigating elsewhere',()=>{
 assert.throws(()=>open('Synthetic',()=>null),/zablokowała/);
});
test('new print document detaches opener and prints on direct click',()=>{
 const doc=documentFixture();let focused=0,printed=0;
 const popup={document:doc,opener:{},focus(){focused++;},print(){printed++;}};
 open('Synthetic',(url,target)=>{assert.equal(url,'about:blank');assert.equal(target,'_blank');return popup;});
 assert.equal(popup.opener,null);assert.equal(focused,1);assert.equal(printed,0);
 doc.body.children[0].children[0].children[0].click();assert.equal(printed,1);
});
test('invalid input never opens a window',()=>{
 let called=0;assert.throws(()=>open(' ',()=>{called++;}));assert.equal(called,0);
});
test('close incomplete print window on rendering failure',()=>{
 let closed=0;const popup={opener:{},document:null,close(){closed++;}};
 assert.throws(()=>open('Synthetic',()=>popup));assert.equal(closed,1);
});

test('print failure offers retry without clearing the handout',()=>{
 const doc=documentFixture();let calls=0;
 const button=render(doc,'Synthetic',()=>{calls++;if(calls===1)throw Error('fixture');});
 const controls=doc.body.children[0].children[0],status=controls.children.at(-1);
 button.click();assert.match(status.textContent,/Nie można/);
 assert.equal(doc.body.children[0].children[1].textContent,'Synthetic');
 button.click();assert.equal(status.textContent,'');assert.equal(calls,2);
});
test('explicit close invokes only local close callback',()=>{
 const doc=documentFixture();let closed=0,printed=0;
 render(doc,'Synthetic',()=>printed++,()=>closed++);
 const controls=doc.body.children[0].children[0];
 controls.children[1].click();assert.equal(closed,1);assert.equal(printed,0);
 assert.equal(controls['data-print-controls'],'');
});
