const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const script = require('node:fs').readFileSync(require.resolve('../js/program-template.js'),'utf8');

class Element {
 children = [];
 value = '';
 append(node) { this.children.push(node); }
 replaceChildren(...nodes) { this.children = nodes; }
 addEventListener(event, callback) { this[event] = callback; }
 get options() { return this.children; }
 get selectedOptions() { return this.children.slice(0,1); }
}
function setup(fetch) {
 const form = new Element(), title = new Element(), exercise = new Element();
 const list = new Element(), add = new Element(), status = new Element();
 form.elements = {title, exercise};
 title.value = ' Szkic ';
 form.querySelector = key => ({'[data-days]':list,'[data-add-day]':add,'[role=status]':status})[key];
 const source = new Element();
 source.append({cloneNode:()=>({value:'abc',textContent:'<img>'})});
 vm.runInNewContext(script, {
  document:{getElementById:id=>id==='physio-template'?form:source,createElement:()=>new Element()},
  MutationObserver:class {observe(){}}, TextEncoder, fetch,
  OC:{generateUrl:path=>path,requestToken:'token'}
 });
 return {title,list,add,status,exercise,submit:()=>form.submit({preventDefault(){}})};
}
test('owned references preserve order, repetition and empty days', async () => {
 let request;
 const ui = setup((url, options) => {
  request = {url,...options};
  return {ok:true,json:()=>JSON.parse(options.body)};
 });
 const first = () => ui.list.children[0].children;
 assert.equal(first().at(-1).disabled,true);
 first().at(-2).click();
 first().at(-2).click();
 assert.equal(first()[1].children[0].textContent,'<img> ');
 ui.add.click();
 await ui.submit();
 assert.match(request.url,/program-templates\/validate$/);
 assert.equal(request.method,'POST');
 assert.equal(request.headers.requesttoken,'token');
 assert.deepEqual(JSON.parse(request.body),{title:'Szkic',days:[['abc','abc'],[]]});
 assert.match(ui.status.textContent,/nie zapisano/);
 first()[1].children[0].children[0].click();
 assert.equal(ui.status.textContent,'');
 first().at(-1).click();
 assert.equal(ui.list.children.length,1);
});
test('byte limit, stale validation, missing exercise and malformed success', async () => {
 let calls = 0;
 const ui = setup(()=> ++calls < 3 ? {ok:false,status:404} : {ok:true,json:()=>({})});
 ui.title.value = 'ą'.repeat(121);
 await ui.submit();
 assert.equal(calls,0);
 ui.title.value = 'Test';
 const pending = ui.submit();
 ui.add.click();
 await pending;
 assert.equal(ui.status.textContent,'');
 await ui.submit();
 assert.match(ui.status.textContent,/niedostępne/);
 await ui.submit();
 assert.match(ui.status.textContent,/Nie udało/);
});
test('day and exercise caps disable additions',()=>{
 const ui = setup();
 for(let i=0;i<100;i++) ui.list.children[0].children.at(-2).click();
 assert.equal(ui.list.children[0].children.at(-2).disabled,true);
 for(let i=1;i<90;i++) ui.add.click();
 assert.equal(ui.add.disabled,true);
});
test('move exercises without changing the order of other days',async()=>{
 let body;
 const ui=setup((url,options)=>{body=JSON.parse(options.body);return {ok:true,json:()=>body};});
 const items=()=>ui.list.children[0].children[1].children;
 const add=()=>ui.list.children[0].children.at(-2).click();
 add();
 ui.exercise.replaceChildren({value:'xyz',textContent:'Drugie'});
 add();
 ui.add.click();
 ui.list.children[1].children.at(-2).click();
 assert.equal(items()[0].children[1].disabled,true);
 assert.equal(items()[1].children[2].disabled,true);
 items()[1].children[1].click();
 await ui.submit();
 assert.deepEqual(body.days,[['xyz','abc'],['xyz']]);
 items()[0].children[2].click();
 assert.match(ui.status.textContent,/pozycja 2 z 2/);
 await ui.submit();
 assert.deepEqual(body.days,[['abc','xyz'],['xyz']]);
});
