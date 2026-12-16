/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const js = readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = js.indexOf(' function chooseArea(');
const end = js.indexOf('\n const changed=', start);
assert.ok(start >= 0 && end > start, 'atlas wiring must be available');

test('atlas toggling keeps native buttons and map highlights in sync', () => {
  const areas = ['arm','leg','foot'];
  const marks = areas.map(area => ({
    dataset:{area}, attrs:{},
    setAttribute(key,value){ this.attrs[key]=value; },
  }));
  const shapes = areas.map(area => {
    const state = {selected:false};
    return {dataset:{area}, state, classList:{toggle(name,value){state[name]=value;}}};
  });
  const renders = [];
  let click;
  const atlas = {
    querySelectorAll(selector){
      if (selector === 'button[data-area]') return marks;
      assert.equal(selector,'svg [data-area]');
      return shapes;
    },
    contains(target){ return marks.includes(target) || shapes.includes(target); },
    addEventListener(event,handler){ assert.equal(event,'click'); click=handler; },
  };
  const context = {atlas, area:'', pageIndex:2, render(){
    renders.push({area:context.area,pageIndex:context.pageIndex});
  }};
  vm.runInNewContext(js.slice(start,end), context);
  const activate = target => click({target:{closest:() => target}});
  const state = () => [marks.map(m=>m.attrs['aria-pressed']), shapes.map(s=>s.state.selected)];

  activate(marks[0]);
  assert.deepEqual(state(),[['true','false','false'],[true,false,false]]);
  context.pageIndex=1;
  activate(shapes[1]);
  assert.deepEqual(state(),[['false','true','false'],[false,true,false]]);
  activate({dataset:{area:'foot'}});
  assert.deepEqual(state(),[['false','true','false'],[false,true,false]]);
  activate(marks[1]);
  assert.deepEqual(state(),[['false','false','false'],[false,false,false]]);
  assert.deepEqual(renders,[{area:'arm',pageIndex:0},{area:'leg',pageIndex:0},{area:'',pageIndex:0}]);
});
