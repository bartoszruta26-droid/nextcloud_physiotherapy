/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function exportSegment(labels,id,spec,format,{surface,glb,maxTriangles=1000000,localOrigin=true}={}){
 if(!labels||typeof labels.isolate!=='function'||!surface||typeof surface.extract!=='function'||!['stl','glb'].includes(format)||typeof localOrigin!=='boolean')throw Error('Invalid export configuration');
 const mesh=surface.extract(labels.isolate(id),spec,maxTriangles);
 if(!mesh.triangles)throw Error('Empty segment');
 const p=mesh.positions;
 if(localOrigin){const origin=p.slice(0,3);for(let i=0;i<p.length;i++)p[i]-=origin[i%3];}
 if(format==='stl')return {buffer:surface.stl(mesh),mime:'model/stl',extension:'stl',triangles:mesh.triangles,localOrigin};
 if(!glb||typeof glb.encode!=='function')throw Error('GLB unavailable');
 const normals=new Float32Array(mesh.triangles*3);
 for(let i=0;i<mesh.triangles;i++){
 const j=i*9,a=[p[j+3]-p[j],p[j+4]-p[j+1],p[j+5]-p[j+2]],b=[p[j+6]-p[j],p[j+7]-p[j+1],p[j+8]-p[j+2]],n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n);
 if(!l||!Number.isFinite(l))throw Error('Degenerate surface');
 for(let k=0;k<3;k++)normals[i*3+k]=n[k]/l;
 }
 return {buffer:glb.encode({vertices:p,normals,triangles:mesh.triangles}),mime:'model/gltf-binary',extension:'glb',triangles:mesh.triangles,localOrigin};
}
const api={exportSegment};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSegmentExport=api;
})(globalThis);
