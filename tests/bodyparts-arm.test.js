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
  assert.deepEqual({...atlas.catCount},{bone:32,muscle:44,artery:1,vein:1});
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

test('fifteen study views resolve complete FMA sets, optionally with bone context',()=>{
  const views=atlas.studyViews();
  assert.equal(views.length,15);
  assert.deepEqual(Array.from(views,v=>v.focus.length),[4,3,2,3,2,2,27,8,5,14,4,7,8,6,3]);
  assert.deepEqual(Array.from(views[0].focus,i=>index.elements[i].k),
    ['FMA32544','FMA32547','FMA32553','FMA13414']);
  for(const [v,view] of views.entries()){
    assert.ok(view.bones.every(i=>index.elements[i].t==='bone'));
    assert.ok(view.focus.every(i=>(index.elements[i].t==='bone')===(v>=6 && v<10)));
    assert.ok(atlas.bbox(view.focus.concat(view.bones)).every(Number.isFinite));
  }
  assert.equal(new Atlas({...index,searchAliases:false}).studyViews().length,0);
  assert.equal(new Atlas({...index,elements:index.elements.filter(e=>e.k!=='FMA32544')}).studyViews().length,14);
});

test('study buttons isolate, frame, remove bone context and restore the whole model',()=>{
  const nodes={};
  function node(){return {children:[],setAttribute(){},addEventListener(k,f){this[k]=f;},
    appendChild(n){this.children.push(n);},remove(){}};}
  const document={createElement:node,createTextNode:s=>s,querySelectorAll:()=>[],
    querySelector:key=>nodes[key]??=node()};
  const renderer={selected:new Uint8Array(78),visible:new Uint8Array(78),clip:{on:true},
    camera:{},requestRender(){},frame(b){this.box=b;}};
  const context={window:{},document,location:{protocol:'https:'}};
  const src=text('app.js').replace('  boot();',
    '  window.init=(a,r,list)=>{atlas=a; renderer=r; userHidden=new Uint8Array(78); buildStudyViews(list);};');
  vm.runInNewContext(src,context);
  let panel;
  context.window.init(atlas,renderer,{after:n=>{panel=n;}});
  panel.children[2].click();
  assert.equal(renderer.visible.filter(Boolean).length,6);
  assert.equal(renderer.clip.on,false);
  panel.children[1].children[0].checked=false;
  panel.children[2].click();
  assert.equal(renderer.visible.filter(Boolean).length,4);
  assert.deepEqual(renderer.box,atlas.bbox(atlas.studyViews()[0].focus));
  panel.children[8].click();
  assert.equal(renderer.visible.filter(Boolean).length,27);
  panel.children[1].children[0].checked=true;
  panel.children[11].click();
  assert.equal(renderer.visible.filter(Boolean).length,19);
  panel.children.at(-1).click();
  assert.equal(renderer.visible.filter(Boolean).length,78);
});


test('right wrist includes both carpal rows in the bone and limb trees',()=>{
  const ids = [24435,24437,24439,24441,24443,23725,24446,24448];
  for(const id of ids){
    const i = index.elements.findIndex(e=>e.k==='FMA'+id);
    assert.ok(i>=0);
    const e = index.elements[i];
    assert.equal(e.t,'bone');
    for(const group of index.concepts.slice(0,2)) assert.ok(group.el.includes(i));
    assert.ok(index.concepts[1].pc.includes(e.c));
    assert.ok(index.concepts[1].ic.includes(e.c));
    assert.ok(e.b[1]<index.elements[1].b[1] && e.b[4]>0.79 && e.b[4]<0.83);
  }
  assert.equal(atlas.search('kosc lodeczkowata')[0],atlas.search('os scaphoideum')[0]);
});

test('hand views partition 27 distinct bones and preserve the two thumb phalanges',()=>{
  const [hand,wrist,palm,fingers]=atlas.studyViews().slice(6);
  const parts=[...wrist.focus,...palm.focus,...fingers.focus];
  assert.equal(new Set(parts).size,27);
  assert.deepEqual([...hand.focus],parts);
  const thumb=Array.from(fingers.focus,i=>index.elements[i])
    .filter(e=>index.concepts[e.c].name.endsWith('kciuka'));
  assert.deepEqual(thumb.map(e=>e.k),['FMA24450','FMA24459']);
  for(const i of parts){
    const e=index.elements[i];
    assert.ok(index.concepts[1].el.includes(i));
    assert.ok(e.b[4]<0.83 && e.b[3]<0);
    assert.ok(e.b.every((x,j)=>j<3?x>=index.bbox[j]:x<=index.bbox[j]));
  }
});

test('forearm and hand views cover each added muscle mesh once, including 32-bit indices',()=>{
  const selected=atlas.studyViews().slice(10).flatMap(view=>view.focus);
  assert.equal(new Set(selected).size,28);
  assert.equal(selected.length,28);
  const group=index.concepts.find(c=>c.id==='group-muscle');
  let maxVertex=0;
  for(const i of selected){
    const e=index.elements[i];
    assert.ok(i>=50 && e.t==='muscle' && group.el.includes(i));
    assert.ok(group.pc.includes(e.c) && group.ic.includes(e.c));
    assert.ok(e.b[3]<0 && e.b[1]>0.6 && e.b[4]<1.15);
    for(let k=e.o;k<e.o+e.n;k++){
      maxVertex=Math.max(maxVertex,bytes.readUInt32LE(index.buffers.indices[0]+4*k));
    }
  }
  assert.ok(maxVertex>65535 && maxVertex<index.counts.vertices);
  assert.equal(atlas.search('pronator teres').length,2);
  assert.equal(atlas.search('zginacz powierzchowny palców').length,1);
});
