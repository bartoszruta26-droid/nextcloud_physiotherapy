const test = require('node:test');
const assert = require('node:assert/strict');
const destination = require('../apps/nextcloud_anatomy_atlas/js/exercise-selection.js');
global.location = new URL('https://nc.example/cloud/apps/anatomy/');
const link = {dataset:{base:'/cloud/apps/exercises/?lang=pl&offset=60&selectedMuscles[0]=old',sex:'female',view:'back'}};
const pick = (value,exerciseKey='extraStructures',checked=true)=>({value,dataset:{exerciseKey},checked});
const modes = [{name:'matchMode',value:'all'},{name:'structureMode',value:'any'}];
test('empty selection disables navigation',()=>assert.equal(destination(link,[pick('acl-left',undefined,false)],modes),null));
test('foreign target is rejected',()=>assert.equal(destination({dataset:{base:'https://other.example/'}},[pick('acl-right')],modes),null));
test('mixed groups preserve laterality and independent modes',()=>{
 const url = new URL(destination(link,[pick('acl-left'),pick('acl-right'),pick('acl-left'),pick('m','selectedMuscles')],modes));
 assert.deepEqual(url.searchParams.getAll('extraStructures[]'),['acl-left','acl-right']);
 assert.deepEqual(url.searchParams.getAll('selectedMuscles[]'),['m']);
 for (const {name,value} of modes) assert.equal(url.searchParams.get(name),value);
 assert.equal(url.searchParams.get('view'),'back');
 assert.equal(url.searchParams.get('lang'),'pl');
 assert.equal(url.searchParams.has('offset'),false);
 assert.equal(url.searchParams.has('selectedMuscles[0]'),false);
});
