/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const vec=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(v=>Number.isFinite(v)&&Math.abs(v)<=1e7);
 function basis(g){
  if(!g||!vec(g.orientation,6)||!vec(g.position,3)||!vec(g.spacing,2)||g.spacing.some(v=>v<=0)||!Number.isInteger(g.rows)||!Number.isInteger(g.cols)||g.rows<=0||g.cols<=0||g.rows*g.cols>4194304||typeof g.frame!=='string'||!g.frame)return null;
  const x=g.orientation.slice(0,3),y=g.orientation.slice(3);
  if(Math.abs(Math.hypot(...x)-1)>0.001||Math.abs(Math.hypot(...y)-1)>0.001||Math.abs(dot(x,y))>0.001)return null;
  const n=cross(x,y),length=Math.hypot(...n);
  return {x,y,n:n.map(v=>v/length),g};
 }
 function direction(v){
  const axes=[['R','L'],['A','P'],['I','S']];
  return v.map((x,i)=>({x,i})).filter(({x})=>Math.abs(x)>0.0001).sort((a,b)=>Math.abs(b.x)-Math.abs(a.x)||a.i-b.i).map(({x,i})=>axes[i][x>0?1:0]).join('');
 }
 function orientationLabels(g){
  const b=basis(g);if(!b)return null;
  return {left:direction(b.x.map(v=>-v)),right:direction(b.x),top:direction(b.y.map(v=>-v)),bottom:direction(b.y)};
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
 // Clip the target-plane intersection to the finite source image footprint.
 function footprintIntersection(source,target){
  const r=intersection(source,target);if(!r.line)return r;
  const s=basis(source.geometry),t=basis(target.geometry);
  function sourceCoordinates(p){
   const world=t.g.position.map((v,i)=>v+(p[0]-0.5)*t.g.spacing[1]*t.x[i]+(p[1]-0.5)*t.g.spacing[0]*t.y[i]);
   const delta=sub(world,s.g.position),xx=dot(s.x,s.x),yy=dot(s.y,s.y),xy=dot(s.x,s.y),det=xx*yy-xy*xy;
   const a=dot(delta,s.x),b=dot(delta,s.y);
   return [(a*yy-b*xy)/det/s.g.spacing[1]+0.5,(b*xx-a*xy)/det/s.g.spacing[0]+0.5];
  }
  const [a,b]=r.line,pa=sourceCoordinates(a),pb=sourceCoordinates(b);let lo=0,hi=1;
  for(let i=0;i<2;i++){
   const max=i===0?s.g.cols:s.g.rows,d=pb[i]-pa[i];
   if(!Number.isFinite(pa[i])||!Number.isFinite(pb[i]))return {reason:'geometry'};
   if(Math.abs(d)<1e-10){if(pa[i]<-1e-7||pa[i]>max+1e-7)return {reason:'footprint'};continue;}
   const q0=-pa[i]/d,q1=(max-pa[i])/d;
   lo=Math.max(lo,Math.min(q0,q1));hi=Math.min(hi,Math.max(q0,q1));
   if(hi-lo<1e-9)return {reason:'footprint'};
  }
  return {line:[lo,hi].map(k=>a.map((v,i)=>v+(b[i]-v)*k))};
 }
 // Hit-test a line in screen pixels, independent of pixel aspect and zoom.
 function segmentDistance(point,a,b){
  if(![point,a,b].every(v=>vec(v,2)))return Infinity;
  const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/len)):0;
  return Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy);
 }
 // Orthogonal projection of a patient-space point onto a compatible displayed plane.
 function projectPoint(anchor,target){
  const b=basis(target?.geometry);
  if(!b||!anchor||!vec(anchor.point,3)||!anchor.study||anchor.study!==target.study||anchor.frame!==b.g.frame)return null;
  const delta=sub(anchor.point,b.g.position),distance=dot(delta,b.n);
  const xx=dot(b.x,b.x),yy=dot(b.y,b.y),xy=dot(b.x,b.y),det=xx*yy-xy*xy;
  const a=dot(delta,b.x),c=dot(delta,b.y);
  const x=(a*yy-c*xy)/det/b.g.spacing[1]+0.5,y=(c*xx-a*xy)/det/b.g.spacing[0]+0.5;
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(distance)||x<0||y<0||x>b.g.cols||y>b.g.rows)return null;
  return {x,y,distance};
 }
 const api={intersection,footprintIntersection,orientationLabels,planeName,imagePoint,nearestPlane,segmentDistance,projectPoint};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomReference=api;
})(globalThis);
