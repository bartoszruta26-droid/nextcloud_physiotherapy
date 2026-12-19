/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function metrics(points,scale){
  const [a,b,c]=points;
  if(!a||!b)return null;
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!length)return null;
  const result={length:length*(scale||1),unit:scale?'mm':'px',
   slope:Math.atan2(-dy,dx)*180/Math.PI};
  if(c){
   const x=c.x-b.x,y=c.y-b.y;
   if(!Math.hypot(x,y))return null;
   result.angle=Math.atan2(Math.abs(dx*y-dy*x),-dx*x-dy*y)*180/Math.PI;
  }
  return result;
 }
 const root=document.getElementById('motion-review');
 if(!root)return;
 function add(parent,tag,text=''){
  const node=document.createElement(tag);
  node.textContent=text;parent.append(node);return node;
 }
 function button(parent,title,action){
  const b=add(parent,'button',title);b.type='button';b.onclick=action;return b;
 }
 const fmt=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:2});
})();
