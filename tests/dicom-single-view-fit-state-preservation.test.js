/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const parts=source.split('\n').filter(l=>/^\s*function (fit|setScale)\(/.test(l) ||
    /get\('fit'\)\.addEventListener/.test(l));
assert.equal(parts.length,3);

function preview(image,clientWidth=320,clientHeight=220){
    const events=[];
    const handlers=new Map();
    const context=vm.createContext({
        image, rotation:90, flipX:true, flipY:false, invert:true, scale:3,
        center:{value:40}, width:{value:200}, windowChoice:{value:'manual'}, zoom:{value:'3'},
        viewport:{clientWidth,clientHeight,scrollLeft:11,scrollTop:12},
        PhysioDicomTransform:{fit(...args){events.push(['fit',...args]);return 0.75;}},
        layout(){events.push(['layout',context.scale]);},
        get(name){return {addEventListener(type,fn){assert.equal(type,'click');handlers.set(name,fn);}};},
        cine:{stop(){events.push(['stop']);}},
        reset(){assert.fail('Fit must not call Reset');},
    });
    vm.runInContext(parts.join('\n'),context);
    return {events,context,fit:handlers.get('fit')};
}

test('fitting a visible single preview changes scale without resetting the chosen presentation',()=>{
    const h=preview({cols:64,rows:48});
    h.fit();
    assert.deepEqual(h.events,[['stop'],['fit',64,48,90,316,216],['layout',0.75]]);
    const {zoom,flipX,flipY,invert,rotation,windowChoice,center,width}=h.context;
    assert.deepEqual([zoom.value,flipX,flipY,invert,rotation,windowChoice.value,center.value,width.value],
        ['0.75',true,false,true,90,'manual',40,200]);
});

test('Fit never renders a missing preview and passes positive limits for a very small window',()=>{
    const missing=preview(null);
    missing.fit();
    assert.deepEqual(missing.events,[['stop']]);
    assert.equal(missing.context.zoom.value,'3');
    const small=preview({cols:64,rows:48},0,3);
    small.fit();
    assert.deepEqual(small.events,[['stop'],['fit',64,48,90,1,1],['layout',0.75]]);
});
