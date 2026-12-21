/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {create,copyItems,inspect}=require('../js/plan-section-templates.js');
const item=(extra={})=>({exerciseId:'a',title:'Synthetic',section:'A',notes:'Fixture',sets:1,repetitions:2,durationSeconds:3,restSeconds:4,...extra});
test('empty session',()=>{const s=create();assert.deepEqual(s.list(),[]);assert.equal(s.load('Missing'),null);});
test('save and load preserve exercise dosing, remove source index and unrelated fields',()=>{const s=create();s.save(' Warmup ',[item({sourceIndex:0,owner:'Excluded'})]);assert.deepEqual(s.list(),[{name:'Warmup',count:1}]);assert.deepEqual(s.load('Warmup'),[item()]);});
test('stored template independent of source and later edits',()=>{const s=create(),x=item();s.save('A',[x]);x.notes='Changed';const copy=s.load('A');copy[0].sets=9;assert.deepEqual(s.load('A'),[item()]);});
test('case and unicode equivalent names cannot overwrite',()=>{const s=create();s.save('A',[item()]);assert.throws(()=>s.save('ａ',[item({sets:6})]),/istnieje/);assert.equal(s.load('a')[0].sets,1);});
test('rename preserves contents and accepts case-only change',()=>{const s=create();s.save('A',[item()]);assert.equal(s.rename('A','a'),'a');assert.equal(s.rename('a','New'),'New');assert.equal(s.load('A'),null);assert.deepEqual(s.load('New'),[item()]);});
test('rename collision cannot overwrite either record',()=>{const s=create();s.save('A',[item()]);s.save('B',[item({sets:6})]);assert.throws(()=>s.rename('A','b'),/istnieje/);assert.equal(s.load('A')[0].sets,1);assert.equal(s.load('B')[0].sets,6);});
test('delete and clear are scoped to one session',()=>{const a=create(),b=create();a.save('A',[item()]);a.save('B',[item()]);b.save('A',[item()]);assert.equal(a.remove('A'),true);assert.equal(a.remove('A'),false);a.clear();assert.deepEqual(a.list(),[]);assert.equal(b.list().length,1);});
test('invalid names rejected',()=>{const s=create();for(const name of ['', ' ', null,'x'.repeat(101)])assert.throws(()=>s.save(name,[item()]));assert.deepEqual(s.list(),[]);});
test('template name limit counts Unicode code points and the input allows supplementary characters',()=>{
 const s=create();
 s.save('ą'.repeat(100),[item()]);
 s.save('🟢'.repeat(100),[item()]);
 assert.throws(()=>s.save('ą'.repeat(101),[item()]),/1–100/);
 assert.throws(()=>s.save('🟢'.repeat(101),[item()]),/1–100/);
 assert.equal(s.list().length,2);
 const fs=require('node:fs');
 const markup=fs.readFileSync(require('node:path').join(__dirname,'../templates/main.php'),'utf8');
 assert.match(markup, /<input\b(?=[^>]*\bid="physio-template-name")(?=[^>]*\bmaxlength="200")[^>]*>/);
});
test('template limit is enforced and removal frees a slot',()=>{const s=create();for(let i=0;i<20;i++)s.save('T'+i,[item()]);assert.throws(()=>s.save('Extra',[item()]),/Limit/);s.remove('T0');s.save('Extra',[item()]);assert.equal(s.list().length,20);});
test('empty sparse malformed and oversized item sets rejected',()=>{for(const input of [[],[null],Array(2),Array.from({length:101},()=>item())])assert.throws(()=>copyItems(input));});
test('dose bounds must be integer; zero values remain legal',()=>{for(const [key,value] of [['sets',101],['repetitions',-1],['durationSeconds',NaN],['restSeconds',2.5]])assert.throws(()=>copyItems([item({[key]:value})]));assert.equal(copyItems([item({sets:0})])[0].sets,0);});
test('invalid template save remains atomic',()=>{const s=create();assert.throws(()=>s.save('A',[item(),item({notes:null})]));assert.deepEqual(s.list(),[]);});
test('clipboard availability and capacity',()=>{assert.deepEqual(inspect([item()],[{id:'a'}],99),{count:1,missing:0,canPaste:true});assert.equal(inspect([item()],[{id:'a'}],100).canPaste,false);assert.equal(inspect([item()],[],0).missing,1);assert.equal(inspect([item({exerciseId:null})],[{id:'a'}],0).canPaste,false);assert.equal(inspect(null,[],0).canPaste,false);});

test('editor integrates selection, clipboard, capacity and rename without prompt',async()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const nodes=new Map();
 class Element{
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.disabled=false;this.events={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  before(){} setAttribute(){} focus(){} addEventListener(name,fn){this.events[name]=fn;}
  querySelector(){return this.submit;}
  async click(){if(!this.disabled)return this.events.click?.();}
  find(text){if(this.textContent===text)return this;for(const child of this.children){const found=child.find?.(text);if(found)return found;}return null;}
 }
 const document={getElementById(id){if(!nodes.has(id)){const e=new Element();e.id=id;nodes.set(id,e);}return nodes.get(id);},createElement(tag){return new Element(tag);}};
 const get=id=>document.getElementById(id),form=get('physio-plan-form');
 form.elements={id:new Element('input'),title:new Element('input'),description:new Element('textarea')};form.submit=new Element('button');
 get('physio-app').dataset={plansApi:'/plans',api:'/exercises'};
 const catalogue=[{id:'a',title:'Synthetic',editable:true,sets:1,repetitions:2,durationSeconds:3,restSeconds:4}];
 const exerciseItems=get('physio-plan-items'),actions=get('physio-plan-actions'),name=get('physio-template-name'),select=get('physio-template-select'),status=get('physio-template-info');
 const window={PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){},prompt(){throw Error('prompt not expected');}};
 const script=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 vm.runInNewContext(script,{document,window,OC:{requestToken:'fixture'},fetch:async url=>({ok:true,json:async()=>url==='/exercises'?catalogue:[]}),confirm:()=>true});
 await new Promise(resolve=>setImmediate(resolve));
 get('physio-plan-exercise').value='a';await actions.find('Dodaj ćwiczenie').click();
 assert.equal(exerciseItems.children.length,1);await exerciseItems.find('Skopiuj sekcję do schowka').click();
 assert.match(status.textContent,/Schowek: 1/);
 name.value='🟢'.repeat(100);name.events.input();assert.equal(get('physio-template-save').disabled,false);
 name.value='ą'.repeat(101);name.events.input();assert.equal(get('physio-template-save').disabled,true);assert.match(status.textContent,/Skróć nazwę/);
 name.value='\u200B\u200D';name.events.input();assert.equal(get('physio-template-save').disabled,true);assert.match(status.textContent,/Wpisz widoczny znak/);
 name.value='Test';name.events.input();assert.equal(get('physio-template-save').disabled,false);
 let prevented=false;name.events.keydown({key:'Enter',preventDefault(){prevented=true;}});assert.equal(prevented,true);
 await get('physio-template-save').click();assert.equal(select.value,'Test');assert.match(status.textContent,/1 \/ 20/);
 await get('physio-template-clipboard-clear').click();assert.equal(get('physio-template-paste').disabled,true);
 await get('physio-template-load').click();assert.equal(get('physio-template-paste').disabled,false);
 await get('physio-template-paste').click();assert.equal(exerciseItems.children.length,2);
 name.value='Changed';name.events.input();await get('physio-template-rename').click();assert.equal(select.value,'Changed');
 catalogue.splice(0);await actions.find('Odśwież katalog').click();assert.equal(get('physio-template-paste').disabled,true);assert.match(status.textContent,/niedostępne: 1/);
 await get('physio-template-clear').click();assert.match(status.textContent,/0 \/ 20/);assert.match(status.textContent,/Schowek: 0/);
});
