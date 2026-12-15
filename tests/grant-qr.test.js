const assert=require('node:assert/strict');
const {matrix,draw}=require('../js/grant-qr.js');
const url='https://example.test/index.php/apps/nextcloud_physiotherapy/#physio-grant='+'a'.repeat(32);
const m=matrix(url);assert.ok(m.length>=21&&m.length<=177);assert.ok(m.every(row=>row.length===m.length&&row.every(x=>typeof x==='boolean')));
assert.deepEqual(matrix(url),m);assert.notDeepEqual(matrix(url.replace(/a{32}$/,'b'.repeat(32))),m);
for(const [r,c] of [[0,0],[0,m.length-7],[m.length-7,0]])for(let y=0;y<7;y++)for(let x=0;x<7;x++)assert.equal(m[r+y][c+x],x===0||x===6||y===0||y===6||(x>=2&&x<=4&&y>=2&&y<=4));
for(const bad of ['javascript:alert(1)','https://example.test/#wrong',url.replace('https://','https://user:pass@'),url.replace('#','?a=1#')])assert.throws(()=>matrix(bad));
const calls=[],ctx={fillStyle:'',fillRect(...args){calls.push([this.fillStyle,...args]);}},canvas={getContext:()=>ctx};draw(canvas,url);assert.equal(canvas.width,canvas.height);assert.equal(calls[0][0],'#fff');assert.ok(calls.slice(1).every(c=>c[0]==='#000'&&c[1]>0&&c[2]>0));
console.log('QR matrix and canvas tests OK');
