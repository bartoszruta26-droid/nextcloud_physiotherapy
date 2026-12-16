/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { queue, Player } = require('../js/plan-player-core.js');

test('rest between synthetic exercises carries no stale instructions or section',()=>{
 const a={title:'A',section:'Pierwsza sekcja',instructions:'Tekst A',notes:'Notatka A',precautions:'Znacznik A',durationSeconds:1,restSeconds:2};
 const b={title:'B',section:'Druga sekcja',instructions:'Tekst B',notes:'Notatka B',precautions:'Znacznik B'};
 const player=new Player(queue({items:[a,b]}),()=>0);

 const fieldNames=['section','instructions','notes','precautions'];
 const describe=step=>fieldNames.map(name=>step[name]);
 assert.deepEqual(describe(player.current()),fieldNames.map(name=>a[name]));
 player.next();
 const rest=player.current();
 assert.equal(rest.kind,'rest');
 assert.equal(rest.seconds,2);
 for(const name of fieldNames)assert.equal(Object.hasOwn(rest,name),false,name);

 player.next();
 assert.deepEqual(describe(player.current()),fieldNames.map(name=>b[name]));
 assert.equal(player.previous(),true);
 assert.deepEqual(player.current(),rest);
});
