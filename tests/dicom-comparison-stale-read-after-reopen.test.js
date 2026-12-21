/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const state = require('../apps/nextcloud_dicomplus/js/multiview-state.js');
function section(start, end) {
  const offset = source.indexOf(start);
  const limit = source.indexOf(end, offset + 1);
  assert.ok(offset >= 0 && limit > offset);
  return source.slice(offset,limit);
}

for (const outcome of ['a successful old read', 'a failed old read']) {
  test('comparison reopening ignores ' + outcome, async () => {
    const reads = [], decoded = [], pixels = [], activeLabel = [];
    const panel = number => ({
      number, token:0, index:0, group:{items:[0]}, settings:{},
      element:{hidden:false}, slider:{}, counter:{}, status:{},
      layer:{hidden:true}, overlay:{setAttribute(){}},
      canvas:{getContext(){return {
        createImageData(){return {data:new Uint8Array(4)};},
        putImageData(data){pixels.push(Array.from(data.data));}
      };}}
    });
    const panels = [panel(0),panel(1)], target = panels[1];
    const layout = {value:'2'}, grid = {dataset:{}};
    const code = [
      section('  function invalidate(', '  function selectSeries('),
      section('  function setLayout(){','  function reset(){')
    ].join('\n');
    const api = vm.runInNewContext(
      'let count=2,active=1,expanded=false,referenceDrag=null,draining=false;\n' +
      'function activate(n){active=n;activeLabel.push(n);}\n' +
      code + '\n({enqueue,setLayout})', {
        panels, layout, grid, activeLabel, groups:[], pending:new Map(),
        files:[{arrayBuffer(){return new Promise((ok,fail)=>reads.push({ok,fail}));}}],
        entries:new Map([[0,{study:'fictional'}]]), PhysioDicomMultiState:state,
        clearImage(p){p.displayed=null;p.layer.hidden=true;}, controls(){}, overlays(){}, fit(){},
        dicomParser:{parseDicom(bytes){decoded.push(bytes[0]);return bytes[0];}},
        PhysioDicomPreview:{
          decode(value){return {rows:1,cols:1,values:[value]};},
          gray(value){return value;}
        },
        PhysioDicomSeries:{geometry(){return null;}},
        PhysioDicomReference:{planeName(){return 'Syntetyczna klatka';}},
        PhysioDicomViewportSettings:{renderWindow(){return {};}},
      }
    );

    api.enqueue(target);
    assert.equal(reads.length, 1);
    layout.value = '1';
    api.setLayout();
    assert.equal(target.element.hidden, true);
    layout.value = '2';
    api.setLayout();
    assert.equal(target.element.hidden, false);
    assert.equal(target.status.textContent, 'Wczytywanie…');
    assert.deepEqual(activeLabel, [0,0]);

    if (outcome === 'a successful old read') reads[0].ok(Uint8Array.of(17).buffer);
    else reads[0].fail(Error('fikcyjny błąd starego odczytu'));
    await new Promise(setImmediate);
    assert.deepEqual(decoded, []);
    assert.deepEqual(pixels, []);
    assert.equal(target.status.textContent, 'Wczytywanie…');
    assert.equal(reads.length, 2);

    reads[1].ok(Uint8Array.of(23).buffer);
    await new Promise(setImmediate);
    assert.deepEqual(decoded, [23]);
    assert.deepEqual(pixels, [[23,23,23,255]]);
    assert.equal(target.displayed.study, 'fictional');
    assert.equal(target.status.textContent, 'Syntetyczna klatka · 1 × 1 px');
    assert.equal(panels[0].displayed, undefined);
  });
}
