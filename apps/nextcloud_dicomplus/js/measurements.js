/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const geometry=typeof module==='object'&&module.exports?require('./reference-lines.js'):root.PhysioDicomReference;
 const validPoint=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>Number.isFinite(v)&&v>=0&&v<=1);
 function calculate(view,mode,points){
  if(!view||!['CT','MR'].includes(view.modality)||!Array.isArray(points)||!['distance','angle','rectangle','ellipse'].includes(mode))return null;
  const count=mode==='angle'?3:2;
  if(points.length!==count||!Array.from(points).every(validPoint))return null;
  const world=points.map(p=>geometry.imagePoint(view,p[0],p[1]));
  if(world.some(p=>!p))return null;
  const diff=(a,b)=>a.map((v,i)=>v-b[i]);
  if(mode==='distance'){const value=Math.hypot(...diff(world[1],world[0]));return Number.isFinite(value)?{value,unit:'mm'}:null;}
  if(mode==='rectangle'||mode==='ellipse'){
   const [a,b]=points;
   const corner=geometry.imagePoint(view,b[0],a[1]);
   if(!corner)return null;
   const width=Math.hypot(...diff(corner,world[0])),height=Math.hypot(...diff(world[1],corner));
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<1e-8||height<1e-8)return null;
   const value=width*height*(mode==='ellipse'?Math.PI/4:1);
   return Number.isFinite(value)?{value,unit:'mm²',width,height}:null;
  }
  const a=diff(world[0],world[1]),b=diff(world[2],world[1]),la=Math.hypot(...a),lb=Math.hypot(...b);
  if(la<1e-8||lb<1e-8)return null;
  const cosine=a.reduce((s,v,i)=>s+(v/la)*(b[i]/lb),0);
  const value=Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI;
  return Number.isFinite(value)?{value,unit:'°'}:null;
 }
 function addPoint(previous,mode,p){
  if(!['distance','angle','rectangle','ellipse'].includes(mode)||!validPoint(p))return null;
  const count=mode==='angle'?3:2;
  const points=previous?.mode===mode&&Array.isArray(previous.points)&&previous.points.length<count&&Array.from(previous.points).every(validPoint)?previous.points:[];
  return {mode,points:[...points,p.slice()]};
 }
 const api={calculate,addPoint};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomMeasurements=api;
})(globalThis);
