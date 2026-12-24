/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' const fields='),end=source.indexOf('\n async function load(){',start);
assert.ok(start>=0&&end>start);

test('switching to a sparse record clears all optional fields without saving the previous draft', async()=>{
    const full={id:'synthetic-a',revision:2,givenName:'A',familyName:'Próba',
        birthDate:'2000-01-02',phone:'fictional phone',email:'example@example.invalid',
        preferredName:'Próba A',preferredLanguage:'pl',preferredContact:'in_person'};
    const sparse={id:'synthetic-b',revision:5,givenName:'B',familyName:'Próba',phone:null,preferredName:''};
    const keys=['id','revision','givenName','familyName','birthDate','phone','email',
                'preferredName','preferredLanguage','preferredContact'];
    const optional=keys.slice(4);
    let focus=0;
    function node(){
        return {children:[],events:{},append(child){this.children.push(child);},
            replaceChildren(){this.children=[];},addEventListener(name,fn){this.events[name]=fn;}};
    }
    const list=node(),form={elements:Object.fromEntries(keys.map(k=>[k,{value:''}]))};
    form.elements.givenName.focus=()=>{focus++;};
    const status={textContent:''};
    const requests=[];
    vm.runInNewContext(source.slice(start,end)+'\nrender();',{
        rows:[full,sparse],list,form,status,pageLoaded:true,search:{value:'',dataset:{}},
        state:{value:'active'},document:{createElement:node},
        fetch(){requests.push('unexpected');throw Error('offline');},
    });
    const edit=index=>list.children[index].children.find(x=>x.textContent==='Edytuj').events.click();
    await edit(0);
    for(const key of optional)assert.equal(form.elements[key].value,full[key]);
    form.elements.preferredName.value='Niezapisany szkic';
    await edit(1);
    assert.deepEqual(optional.map(key=>form.elements[key].value),optional.map(()=> ''));
    assert.equal(form.elements.id.value,'synthetic-b');
    assert.equal(form.elements.revision.value,5);
    assert.equal(form.elements.givenName.value,'B');
    assert.equal(focus,2);
    assert.deepEqual(requests,[]);
    assert.equal(status.textContent,'');
});
