/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const vec=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e7);
 function basis(g){
  if(!g||!vec(g.orientation,6)||!vec(g.position,3)||!vec(g.spacing,2)||g.spacing.some(v=>v<=0)||!Number.isInteger(g.rows)||!Number.isInteger(g.cols)||g.rows<=0||g.cols<=0||g.rows*g.cols>4194304||typeof g.frame!=='string'||!g.frame)return null;
  const x=g.orientation.slice(0,3),y=g.orientation.slice(3);
  if(Math.abs(Math.hypot(...x)-1)>0.001||Math.abs(Math.hypot(...y)-1)>0.001||Math.abs(dot(x,y))>0.001)return null;
  const n=cross(x,y),length=Math.hypot(...n);
  return {x,y,n:n.map(v=>v/length),g};
 }
 function planeName(g){
  const b=basis(g);if(!b)return 'Płaszczyzna nieustalona';
  const n=b.n.map(Math.abs),i=n.indexOf(Math.max(...n));
  return n[i]>=0.999?['Strzałkowa','Czołowa','Osiowa'][i]:'Ukośna';
 }
 // Pixel centers use (0,0); the SVG overlay uses pixel edges, hence +0.5.
 // Intersection of the infinite active plane with the target image rectangle.
 function intersection(source,target){
  const s=basis(source?.geometry),t=basis(target?.geometry);
  if(!s||!t)return {reason:'geometry'};
  if(typeof source.study!=='string'||!source.study||source.study!==target.study||s.g.frame!==t.g.frame)return {reason:'frame'};
  if(Math.hypot(...cross(s.n,t.n))<1e-4)return {reason:'parallel'};
  const a=dot(s.n,t.x)*t.g.spacing[1],b=dot(s.n,t.y)*t.g.spacing[0],c=dot(s.n,sub(t.g.position,s.g.position));
  const xmin=-0.5,xmax=t.g.cols-0.5,ymin=-0.5,ymax=t.g.rows-0.5;
  const points=[],eps=1e-7;
  function add(x,y){
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<xmin-eps||x>xmax+eps||y<ymin-eps||y>ymax+eps)return;
   x=Math.min(xmax,Math.max(xmin,x));y=Math.min(ymax,Math.max(ymin,y));
   if(!points.some(p=>Math.hypot(p[0]-x,p[1]-y)<eps))points.push([x,y]);
  }
  if(Math.abs(b)>1e-12){add(xmin,-(a*xmin+c)/b);add(xmax,-(a*xmax+c)/b);}
  if(Math.abs(a)>1e-12){add(-(b*ymin+c)/a,ymin);add(-(b*ymax+c)/a,ymax);}
  if(points.length<2)return {reason:'outside'};
  let best=[points[0],points[1]],dist=0;
  for(const p of points)for(const q of points){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>dist){dist=d;best=[p,q];}}
  return {line:best.map(p=>p.map(v=>v+0.5))};
 }
 // Convert a position on the displayed image (normalized edge coordinates) to patient space.
 function imagePoint(view,u,v){
  const b=basis(view?.geometry);
  if(!b||!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return null;
  const x=(u*b.g.cols-0.5)*b.g.spacing[1],y=(v*b.g.rows-0.5)*b.g.spacing[0];
  return b.g.position.map((p,i)=>p+x*b.x[i]+y*b.y[i]);
 }
 // Only compare parallel slices in one study/frame, with an explicit range check.
 function nearestPlane(source,point,candidates){
  const s=basis(source?.geometry);
  if(!s||!vec(point,3)||!Array.isArray(candidates)||!candidates.length||!source.study)return null;
  const offsets=[];
  for(const candidate of candidates){
   const b=basis(candidate?.geometry);
   if(!b||candidate.study!==source.study||b.g.frame!==s.g.frame||Math.abs(dot(s.n,b.n))<0.99999)return null;
   offsets.push(dot(s.n,sub(b.g.position,s.g.position)));
  }
  const p=dot(s.n,sub(point,s.g.position)),lo=Math.min(...offsets),hi=Math.max(...offsets);
  if(p<lo-0.001||p>hi+0.001)return null;
  let index=0,distance=Infinity;
  for(let i=0;i<offsets.length;i++){const d=Math.abs(p-offsets[i]);if(d<distance){index=i;distance=d;}}
  return {index,distance};
 }
 const api={intersection,planeName,imagePoint,nearestPlane};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomReference=api;
})(globalThis);
