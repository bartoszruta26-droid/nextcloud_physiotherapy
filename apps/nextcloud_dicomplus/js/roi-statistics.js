/* SPDX-License-Identifier: Apache-2.0
 * Adapted from the mean and squared-deviation method in Biofeedback,
 * src/formulas.cpp, commit 3af2bc9b1893cfc99618b2a9071700add1985e3a.
 * Changes: select ROI pixel centers, use compensated sums, population
 * deviation rather than sample deviation, validate dimensions and values.
 * See biofeedback-LICENSE.txt.
 */
(function(root){
 'use strict';
 function statistics(image,mode,points){
  if(!['rectangle','ellipse'].includes(mode)||!Array.isArray(points)||points.length!==2||Array.from(points).some(p=>!Array.isArray(p)||p.length!==2||Array.from(p).some(v=>!Number.isFinite(v)||v<0||v>1)))return null;
  const {rows,cols,values}=image??{};
  if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows*cols>4194304||!(values instanceof Float64Array)||values.length!==rows*cols)return null;
  const [a,b]=points;
  const x0=Math.min(a[0],b[0])*cols,x1=Math.max(a[0],b[0])*cols,y0=Math.min(a[1],b[1])*rows,y1=Math.max(a[1],b[1])*rows;
  if(x1<=x0||y1<=y0)return null;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)/2,ry=(y1-y0)/2;
  const c0=Math.max(0,Math.ceil(x0-.5)),c1=Math.min(cols-1,Math.floor(x1-.5)),r0=Math.max(0,Math.ceil(y0-.5)),r1=Math.min(rows-1,Math.floor(y1-.5));
  function each(fn){for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(mode==='rectangle'||((c+.5-cx)/rx)**2+((r+.5-cy)/ry)**2<=1)fn(values[r*cols+c]);}
  let count=0,min=Infinity,max=-Infinity,sum=0,compensation=0,bad=false;
  each(v=>{if(!Number.isFinite(v)){bad=true;return;}count++;min=Math.min(min,v);max=Math.max(max,v);const y=v-compensation,t=sum+y;compensation=(t-sum)-y;sum=t;});
  if(bad||!count||!Number.isFinite(sum))return null;
  const mean=sum/count;
  let sq=0,correction=0;
  each(v=>{const y=(v-mean)**2-correction,t=sq+y;correction=(t-sq)-y;sq=t;});
  const sd=Math.sqrt(sq/count);return Number.isFinite(sd)?{count,min,max,mean,sd}:null;
 }
 const api={statistics};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomRoiStatistics=api;
})(globalThis);
