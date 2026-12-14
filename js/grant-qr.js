/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const encoder=typeof module==='object'&&module.exports?require('./qrcode-vendor.js'):root.qrcode;
 function matrix(address){
  if(typeof address!=='string'||address.length>1024||!/^https?:\/\//.test(address)||!/^[\x21-\x7e]+$/.test(address))throw Error('Nieobsługiwany adres');
  const u=new URL(address);
  if(u.username||u.password||!/^#physio-grant=[a-f0-9]{32}$/.test(u.hash)||u.search)throw Error('Nieprawidłowy link konspektu');
  const code=encoder(0,'M');code.addData(address,'Byte');code.make();
  const n=code.getModuleCount();return Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>code.isDark(r,c)));
 }
 function draw(canvas,address){
  const cells=matrix(address),n=cells.length,scale=Math.max(2,Math.floor(280/(n+8)));
  canvas.width=canvas.height=(n+8)*scale;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
  cells.forEach((row,r)=>row.forEach((dark,c)=>{if(dark)ctx.fillRect((c+4)*scale,(r+4)*scale,scale,scale);}));
 }
 const api={matrix,draw};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioGrantQR=api;
})(globalThis);
