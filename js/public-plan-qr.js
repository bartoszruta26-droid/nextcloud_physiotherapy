/* Local QR adapter; accepts only an explicitly supplied same-origin publication URL. */
(function(root){
'use strict';
function matrix(address,origin,encoder){
 if(typeof address!=='string'||address.length>1024||typeof encoder!=='function')throw new TypeError('Invalid QR input');
 const u=new URL(address),base=new URL(origin);
 if(u.protocol!=='https:'||u.origin!==base.origin||u.username||u.password||u.search||u.hash)throw new Error('Invalid publication URL');
 if(!/\/[a-f0-9]{64}$/.test(u.pathname))throw new Error('Invalid publication token');
 const code=encoder(0,'M');code.addData(u.href,'Byte');code.make();
 const n=code.getModuleCount();return Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>code.isDark(r,c)));
}
const api=Object.freeze({matrix});
if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioPublicQR=api;
})(globalThis);
