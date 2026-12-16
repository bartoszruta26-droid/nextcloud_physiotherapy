/* SPDX-License-Identifier: MIT */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const path = require('node:path');
const dir = path.join(__dirname, '../apps/nextcloud_anatomy_atlas/third_party/open-anatomy-atlas/src/renderer');
const text = file => fs.readFileSync(path.join(dir,file),'utf8');
const index = JSON.parse(text('data/arm/index.json'));
const bytes = fs.readFileSync(path.join(dir,'data/arm/meshes.bin'));
const Atlas = vm.runInNewContext(text('atlas.js')+'\nAtlas');
const atlas = new Atlas(index);

test('bundled model matches manifest, source references and binary buffers',()=>{
  const site = JSON.parse(text('data/atlases.json'));
  assert.equal(site.default,'arm');
  assert.equal(site.atlases[0].counts.triangles,index.counts.triangles);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),index.sha256);
  const {positions:p,normals:n,indices:t}=index.buffers;
  assert.equal(p[1],index.counts.vertices*12);
  assert.equal(n[0],p[1]);
  assert.equal(n[0]+n[1],t[0]);
  assert.equal(t[0]%4,0);
  assert.equal(t[0]+t[1],bytes.length);
  assert.equal(t[1],index.counts.triangles*12);
  let offset=0;
  for(const [i,e] of index.elements.entries()){
    assert.match(e.sourceSHA256,/^[a-f0-9]{64}$/);
    assert.equal(index.concepts[e.c].id,e.k);
    assert.deepEqual(index.concepts[e.c].el,[i]);
    assert.ok(e.n>0 && e.n%3===0 && e.o===offset);
    offset+=e.n;
    for(let k=e.o;k<offset;k++){
      const v=bytes.readUInt32LE(t[0]+4*k);
      if(v>=index.counts.vertices) assert.fail('Vertex outside buffer');
      for(let j=0;j<3;j++){
        const x=bytes.readFloatLE(12*v+4*j);
        if(!Number.isFinite(x)||x<e.b[j]-1e-6||x>e.b[j+3]+1e-6) assert.fail(e.k);
      }
    }
  }
  assert.equal(offset*4,t[1]);
  assert.ok(index.bbox[3]<0);
});
test('four layers, Polish, Latin and FMA lookup refer to the same meshes',()=>{
  assert.deepEqual({...atlas.catCount},{bone:5,muscle:16,artery:1,vein:1});
  assert.equal(atlas.roots('isa').length,4);
  for(const e of index.elements){
    const c=index.concepts[e.c];
    for(const q of [c.name,c.la,c.id]) assert.ok(atlas.search(q).includes(e.c),q);
  }
  assert.equal(atlas.search('kosc lokciowa')[0],atlas.search('FMA 23467')[0]);
  assert.equal(atlas.search('biceps brachii').length,2);
});
test('renderer loads packed bytes, supports demo and rejects damaged geometry',async()=>{
  let corrupt=false;
  const context={window:{},location:{hash:'#atlas=arm',protocol:'https:'},history:{replaceState(){}},
    document:{querySelector:()=>({style:{}})},crypto:crypto.webcrypto,buildProceduralAtlas:()=>({demo:true}),
    fetch:async file=>{
      const buf=fs.readFileSync(path.join(dir,file));
      if(corrupt && file.endsWith('.bin'))buf[0]^=1;
      return new Response(buf);
    }};
  const source=text('app.js').replace('  boot();','  window.api={loadBest,loadSiteAtlas};');
  vm.runInNewContext(source,context);
  const api=context.window.api;
  const result=await api.loadBest();
  assert.equal(result.index.sha256,index.sha256);
  assert.equal(result.bin.byteLength,bytes.length);
  assert.ok((await api.loadSiteAtlas('demo')).demo);
  corrupt=true;
  await assert.rejects(api.loadSiteAtlas('arm'),/checksum mismatch/);
});

test('selecting a bundled mesh shows its source without a Wikipedia request',async()=>{
  const nodes = {};
  const context = {window:{},location:{protocol:'https:'},document:{querySelector:id=>nodes[id]??={}}};
  const source = text('app.js').replace('  boot();','  window.inspect = (a,i)=>{atlas=a;return loadWiki(i);};');
  vm.runInNewContext(source,context);
  await context.window.inspect(atlas,index.elements[0].c);
  assert.match(nodes['#wikiLink'].href,/FMA23130\.stl$/);
  assert.match(nodes['#wikiSource'].textContent,/BodyParts3D/);
  await context.window.inspect(atlas,0);
  assert.equal(nodes['#wikiLink'].hidden,true);
});
