const assert=require('node:assert/strict');
const {map}=require('../js/exercise-import.js');
const x=map({name:'Sample',category:'stretching',level:'beginner',instructions:['A','B'],primaryMuscles:['shoulders'],images:['unlicensed.jpg'],owner:'other'});
assert.equal(x.category,'gymnastics');assert.equal(x.instructions,'A\nB');assert.equal(x.mediaReference,'');assert.equal(x.bodyRegion,'shoulders');assert.equal(x.owner,undefined);assert.equal(x.sets,0);
assert.throws(()=>map({name:''}));
console.log('Import mapping OK');