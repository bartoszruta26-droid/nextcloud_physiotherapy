/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function dimensions(cols,rows,rotation){
  if(!Number.isFinite(cols)||!Number.isFinite(rows)||cols<=0||rows<=0||!Number.isSafeInteger(rotation)||rotation%90!==0)throw Error('Nieprawidłowe wymiary');
  const swap=((rotation%180)+180)%180===90;
  return {width:swap?rows:cols,height:swap?cols:rows};
 }
 function fit(cols,rows,rotation,w,h){
  const d=dimensions(cols,rows,rotation);
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Nieprawidłowy obszar widoku');
  const scale=Math.min(w/d.width,h/d.height,4);
  if(!Number.isFinite(scale)||scale<=0)throw Error('Nieprawidłowa skala dopasowania');
  return scale;
 }
 function css(rotation,scale,flipX,flipY){
  if(!Number.isSafeInteger(rotation)||rotation%90!==0||!Number.isFinite(scale)||scale<=0||scale>4)throw Error('Nieprawidłowa transformacja');
  return 'translate(-50%, -50%) rotate('+rotation+'deg) scale('+(flipX?-scale:scale)+','+(flipY?-scale:scale)+')';
 }
 const api={dimensions,fit,css};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomTransform=api;
})(globalThis);
