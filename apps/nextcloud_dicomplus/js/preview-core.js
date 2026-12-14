/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function decode(ds){
  const ts=ds.string('x00020010');
  if(!['1.2.840.10008.1.2','1.2.840.10008.1.2.1'].includes(ts))throw Error('Nieobsługiwana składnia transferu');
  const rows=ds.uint16('x00280010'),cols=ds.uint16('x00280011'),allocated=ds.uint16('x00280100'),stored=ds.uint16('x00280101'),high=ds.uint16('x00280102'),signed=ds.uint16('x00280103'),samples=ds.uint16('x00280002');
  const photo=ds.string('x00280004'),frames=ds.string('x00280008');
  if(!rows||!cols||rows*cols>4194304||![8,16].includes(allocated)||!stored||stored>allocated||high!==stored-1||![0,1].includes(signed)||samples!==1||!['MONOCHROME1','MONOCHROME2'].includes(photo)||(frames!==undefined&&frames!=='1'))throw Error('Nieobsługiwany format obrazu');
  for(const tag of ['x00283000','x00283010','x00283020','x00280120','x00280121','x20500010','x20500020','x52009229','x52009230'])if(ds.elements[tag])throw Error('Wymagany zaawansowany renderer');
  const pixel=ds.elements.x7fe00010;
  const count=rows*cols,bytes=allocated/8,required=count*bytes;
  if(!pixel||pixel.encapsulatedPixelData||!Number.isSafeInteger(pixel.dataOffset)||pixel.dataOffset<0||![required,required+(required%2)].includes(pixel.length)||pixel.dataOffset+required>ds.byteArray.length)throw Error('Nieprawidłowe dane pikseli');
  const slope=ds.floatString('x00281053')??1,intercept=ds.floatString('x00281052')??0;
  if(!Number.isFinite(slope)||slope===0||!Number.isFinite(intercept)||Math.abs(slope)>1e8||Math.abs(intercept)>1e12)throw Error('Nieobsługiwane skalowanie');
  const data=new DataView(ds.byteArray.buffer,ds.byteArray.byteOffset+pixel.dataOffset,required),values=new Float64Array(count);
  const modulus=2**stored,mask=modulus-1;
  let min=Infinity,max=-Infinity;
  for(let i=0;i<count;i++){
   let v=(allocated===8?data.getUint8(i):data.getUint16(i*2,true))&mask;
   if(signed&&v>=modulus/2)v-=modulus;
   v=v*slope+intercept;if(!Number.isFinite(v))throw Error('Nieprawidłowy piksel');
   values[i]=v;min=Math.min(min,v);max=Math.max(max,v);
  }
  const voi=ds.string('x00281056');
  if(voi&&voi!=='LINEAR')throw Error('Nieobsługiwana funkcja VOI');
  const c=ds.floatString('x00281050'),w=ds.floatString('x00281051');
  return {rows,cols,values,inverted:photo==='MONOCHROME1',center:Number.isFinite(c)?c:(min+max)/2,width:Number.isFinite(w)&&w>=1?w:Math.max(1,max-min+1),modality:ds.string('x00080060')||'?'};
 }
 function gray(v,c,w,inverted=false){
  if(!Number.isFinite(v)||!Number.isFinite(c)||!Number.isFinite(w)||w<1)throw Error('Nieprawidłowe okno');
  const lo=c-0.5-(w-1)/2,hi=c-0.5+(w-1)/2;
  const n=v<=lo?0:v>hi?255:Math.round(((v-(c-0.5))/(w-1)+0.5)*255);
  return inverted?255-n:n;
 }
 const api={decode,gray};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomPreview=api;
})(globalThis);
