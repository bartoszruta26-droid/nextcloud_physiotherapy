/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(' async function indexFiles(');
const end = source.indexOf(" selector.addEventListener('change'", start);
const clear = source.match(/^\s*get\('clear'\)\.addEventListener\('click'.*$/m)?.[0];
assert.ok(start >= 0 && end > start && clear);

for (const result of ['success', 'failure']) {
 test('clearing the preview suppresses a late indexing ' + result, async () => {
  let finish, fail, clearClick, stops = 0, navigations = 0, previewClears = 0;
  let parsed = 0, grouped = 0;
  const status = [];
  const pending = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
  const input = {value: 'fixture', files: [{size: 132, arrayBuffer: () => pending}]};
  const view = {'index-summary': {textContent: 'fixture'}, 'series-note': {textContent: 'fixture'}};
  const selector = {disabled: false, options: [{}], replaceChildren(){this.options = [];}};
  const ctx = {
   input, selector, indexTicket: 0, request: 0, files: [{}], allFiles: [], groups: [{}], index: 1,
   cine: {stop() { stops++; }}, navigation: () => navigations++, clearImage: () => previewClears++,
   setStatus: value => status.push(value),
   get(id) {
    if (id === 'clear') return {addEventListener(_, cb) { clearClick = cb; }};
    return view[id];
   },
   dicomParser: {parseDicom() { parsed++; return {}; }},
   PhysioDicomSeries: {entry() { return {}; }, group() { grouped++; return {groups: [], duplicates: 0}; }},
  };
  vm.runInNewContext(source.slice(start, end) + '\n' + clear, ctx);
  const indexing = ctx.indexFiles();
  clearClick();
  const bytes = Uint8Array.from([...Array(128).fill(0), 68, 73, 67, 77]);
  if (result === 'success') finish(bytes.buffer);
  else fail(new Error('synthetic read failure'));
  await indexing;
  assert.deepEqual(status, ['Wyczyszczono']);
  assert.equal(parsed, 0);
  assert.equal(grouped, 0);
  assert.equal(selector.disabled, true);
  assert.equal(selector.options.length, 0);
  assert.equal(input.value, '');
  assert.equal(view['index-summary'].textContent, '');
  assert.equal(view['series-note'].textContent, '');
  assert.equal(ctx.allFiles.length, 0);
  assert.equal(stops, 2);
  assert.equal(navigations, 2);
  assert.equal(previewClears, 2);
 });
}

for (const parserReady of [false,true]) {
 test('an empty file selection is not a DICOM read error (parser ready: '+parserReady+')', async () => {
  const view={'index-summary':{textContent:'stale'},'series-note':{textContent:'stale'}};
  const status=[];
  let parsed=0,grouped=0,cleared=0,stopped=0;
  const selector={disabled:false,options:[{}],replaceChildren(){this.options=[];}};
  const ctx={
   input:{files:[]},selector,indexTicket:0,request:0,files:[{}],allFiles:[{}],groups:[{}],index:1,
   cine:{stop(){stopped++;}},navigation(){},clearImage(){cleared++;},
   setStatus:text=>status.push(text),get:id=>view[id],
   dicomParser:parserReady?{parseDicom(){parsed++;}}:undefined,
   PhysioDicomSeries:{group(){grouped++;return {groups:[],duplicates:0};}},
  };
  vm.runInNewContext(source.slice(start,end),ctx);
  await ctx.indexFiles();
  assert.deepEqual(status,['Nie wybrano plików.']);
  assert.equal(parsed,0);
  assert.equal(grouped,0);
  assert.equal(cleared,1);
  assert.equal(stopped,1);
  assert.equal(ctx.allFiles.length,0);
  assert.equal(selector.disabled,true);
  assert.equal(view['index-summary'].textContent,'');
  assert.equal(view['series-note'].textContent,'');
 });
}
