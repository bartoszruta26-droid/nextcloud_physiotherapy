/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function defaults(){return {window:null,invert:false,zoom:1,x:0,y:0};}
 function manualWindow(center,width){
  if(typeof center!=='number'||typeof width!=='number'||!Number.isFinite(center)||!Number.isFinite(width)||Math.abs(center)>1e14||width<1||width>1e14)throw Error('Nieprawidłowe okno');
  return {center,width};
 }
 function renderWindow(image,settings){
  const pair=settings.window??{center:image.center,width:image.width};
  return {...manualWindow(pair.center,pair.width),inverted:Boolean(image.inverted)!==Boolean(settings.invert)};
 }
 function zoomFactor(value){
  if(!Number.isFinite(value))throw Error('Nieprawidłowe powiększenie');
  return Math.max(1,Math.min(4,value));
 }
 function panBounds(width,height,viewWidth,viewHeight,x,y){
  if([width,height,viewWidth,viewHeight,x,y].some(n=>!Number.isFinite(n))||Math.min(width,height,viewWidth,viewHeight)<=0)throw Error('Nieprawidłowy obszar');
  const dx=Math.max(0,(width-viewWidth)/2),dy=Math.max(0,(height-viewHeight)/2);
  return {x:Math.max(-dx,Math.min(dx,x))||0,y:Math.max(-dy,Math.min(dy,y))||0};
 }
 const api={defaults,manualWindow,renderWindow,zoomFactor,panBounds};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomViewportSettings=api;
})(globalThis);
