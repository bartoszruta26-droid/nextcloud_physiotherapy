/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const vm=require('node:vm');

const source=readFileSync(join(__dirname,'../apps/nextcloud_patients/js/therapy-history.js'),'utf8');
function fixture(){
 const document={};
 function node(tag){
  return {
   tag,children:[],dataset:{},
   append(n){n.parent=this;this.children.push(n);},
   replaceChildren(...nodes){for(const n of [...this.children])n.remove();nodes.forEach(n=>this.append(n));},
   remove(){
    if(!this.parent)return;
    for(let n=document.activeElement;n;n=n.parent){
     if(n===this){document.activeElement=document.body;break;}
    }
    const siblings=this.parent.children;
    siblings.splice(siblings.indexOf(this),1);this.parent=null;
   },
   get nextElementSibling(){
    const siblings=this.parent?.children;
    return siblings?.[siblings.indexOf(this)+1];
   },
   get previousElementSibling(){
    const siblings=this.parent?.children;
    return siblings?.[siblings.indexOf(this)-1];
   },
   querySelector(key){return this.children.find(n=>n.tag===key);},
   focus(options){document.activeElement=this;this.options=options;},
  };
 }
 document.body=node('body');document.activeElement=document.body;
 const history=node('details'), chart=node('details'), summary=node('summary');
 chart.dataset.manage='yes';
 chart.append(summary);
 function controls(n){
  const child=n.querySelector.bind(n),controls=new Map();
  n.querySelector=key=>{
   if(key==='summary')return child(key);
   if(!controls.has(key))controls.set(key,node(key));
   return controls.get(key);
  };
 }
 controls(history);controls(chart);chart.scrollIntoView=()=>{};
 document.createElement=node;
 document.getElementById=id=>id==='chart-programs'?chart:id==='therapy-history'?history:null;
 const context={document};
 vm.runInNewContext(source,context);
 const api=context.PatientTherapyHistory;
 api.reset('a'.repeat(32));
 const add=mark=>api.attach({id:mark.repeat(32),kind:'result',eventDate:'2026-01-01'},'Fikcyjny wpis '+mark);
 const buttons=()=>chart.children.flatMap(n=>n.children)
  .map(line=>line.querySelector('button')).filter(b=>b?.textContent==='Odłącz');
 return {document,summary,add,buttons,node};
}
test('detaching a focused source goes forward, then backward, then to the section heading',()=>{
 const f=fixture();
 for(const key of ['b','c','d'])f.add(key);
 const [first,second,third]=f.buttons();
 second.focus();second.onclick();
 assert.ok(f.document.activeElement===third,'middle removal focuses the next source');
 assert.equal(third.options.preventScroll,true);
 assert.deepEqual(f.buttons(),[first,third]);
 third.onclick();
 assert.ok(f.document.activeElement===first,'last removal focuses the previous source');
 first.onclick();
 assert.ok(f.document.activeElement===f.summary,'empty selection focuses the section summary');
 assert.equal(f.summary.options.preventScroll,true);
 assert.equal(f.buttons().length,0);
});
test('detaching an unfocused source leaves the current focus alone',()=>{
 const f=fixture();f.add('b');f.add('c');
 const outside=f.node('input');outside.focus();
 f.buttons()[0].onclick();
 assert.ok(f.document.activeElement===outside,'preserve focus outside the deleted row');
 assert.equal(f.buttons().length,1);
});
