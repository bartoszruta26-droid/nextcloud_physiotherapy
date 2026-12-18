/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
const vertex=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;out vec4 color;
uniform sampler3D vox;uniform vec3 extent;uniform mat3 rotation;
uniform float aspect,opacity;uniform int steps,mode;
void main(){
 float scale=length(extent);
 vec3 origin=rotation*vec3((uv.x-.5)*scale*aspect,(uv.y-.5)*scale,-scale);
 vec3 dir=rotation*vec3(0.,0.,1.);
 vec3 safeDir=vec3(abs(dir.x)<1e-7?1e-7:dir.x,abs(dir.y)<1e-7?1e-7:dir.y,abs(dir.z)<1e-7?1e-7:dir.z);
 vec3 a=(-extent*.5-origin)/safeDir,b=(extent*.5-origin)/safeDir;
 vec3 lo=min(a,b),hi=max(a,b);
 float start=max(0.,max(lo.x,max(lo.y,lo.z))),end=min(hi.x,min(hi.y,hi.z));
 if(end<=start){color=vec4(0.,0.,0.,1.);return;}
 float delta=(end-start)/float(steps),acc=0.,alpha=0.,peak=mode==2?1.:0.;
 for(int i=0;i<512;i++){if(i>=steps)break;
 vec3 p=(origin+dir*(start+(float(i)+.5)*delta))/extent+.5;
 float v=texture(vox,clamp(p,0.,1.)).r;
 if(mode==1)peak=max(peak,v);else if(mode==2)peak=min(peak,v);else{
 float w=1.-exp(-v*opacity*delta);acc+=(1.-alpha)*w*v;alpha+=(1.-alpha)*w;if(alpha>.995)break;}
 }
 float result=mode==0?acc:peak;color=vec4(vec3(result),1.);
}`;
function pack(volume,low,high){
 const {nx,ny,nz,dx,dy,dz}=volume.spec,n=nx*ny*nz;
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||n>16777216||![dx,dy,dz].every(v=>Number.isFinite(v)&&v>0)||!(volume.values instanceof Float64Array)||volume.values.length!==n||!Number.isFinite(low)||!Number.isFinite(high)||high<=low||!Number.isFinite(high-low))throw Error('Invalid volume');
 const data=new Uint8Array(n);
 for(let i=0;i<n;i++){const v=volume.values[i];if(!Number.isFinite(v))throw Error('Invalid voxel');data[i]=Math.round(255*Math.max(0,Math.min(1,(v-low)/(high-low))));}
 const extent=[nx*dx,ny*dy,nz*dz],max=Math.max(...extent);
 if(!Number.isFinite(max)||max<=0)throw Error('Invalid extent');
 return {data,size:[nx,ny,nz],extent:extent.map(v=>v/max)};
}
function create(canvas,volume,low,high){
 const packed=pack(volume,low,high),gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
 if(!gl||packed.size.some(v=>v>gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)))throw Error('WebGL2 volume unsupported');
 const shaders=[];let program,texture,vao,disposed=false;
 function dispose(){if(disposed)return;disposed=true;for(const s of shaders)gl.deleteShader(s);if(program)gl.deleteProgram(program);if(texture)gl.deleteTexture(texture);if(vao)gl.deleteVertexArray(vao);}
 function shader(type,source){const s=gl.createShader(type);if(!s)throw Error('Shader allocation failed');shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 try{
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 texture=gl.createTexture();vao=gl.createVertexArray();if(!texture||!vao)throw Error('GPU allocation failed');
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,texture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,p,gl.CLAMP_TO_EDGE);
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,p,gl.LINEAR);
 gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...packed.size,0,gl.RED,gl.UNSIGNED_BYTE,packed.data);
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU upload failed');
 }catch(e){dispose();throw e;}
 function render({yaw=0,pitch=0,steps=256,opacity=8,mode=0}={}){
 if(disposed||gl.isContextLost())throw Error('Renderer unavailable');
 if(![yaw,pitch,opacity].every(Number.isFinite)||opacity<0||opacity>100||!Number.isInteger(steps)||steps<16||steps>512||![0,1,2].includes(mode))throw Error('Invalid render options');
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
 gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(program);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,texture);
 const u=name=>gl.getUniformLocation(program,name);
 gl.uniform1i(u('vox'),0);gl.uniform3fv(u('extent'),packed.extent);gl.uniformMatrix3fv(u('rotation'),false,[c,0,-s,s*b,a,c*b,s*a,-b,c*a]);gl.uniform1f(u('aspect'),gl.drawingBufferWidth/Math.max(1,gl.drawingBufferHeight));gl.uniform1f(u('opacity'),opacity);gl.uniform1i(u('steps'),steps);gl.uniform1i(u('mode'),mode);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 return {render,dispose};
}
const api={pack,create};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomVolumeGpu=api;
})(globalThis);
