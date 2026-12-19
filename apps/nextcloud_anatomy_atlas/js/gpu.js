'use strict'

// Offscreen WebGL keeps the visible canvas available to the translucent CPU painter.
window.atlasGPU = function(canvas, budgetMiB=128) {
    const surface = document.createElement('canvas')
    surface.width = canvas.width
    surface.height = canvas.height
    const gl = surface.getContext('webgl2',{antialias:false,premultipliedAlpha:true})
    if (!gl) return null
    const program = gl.createProgram()
    function compile(type,src) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader,src)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Atlas shader')
        gl.attachShader(program,shader)
        gl.deleteShader(shader)
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 point;
    uniform vec3 center;
    uniform vec4 rotation;
    uniform float extent, zoom;
    out vec3 pos;
    void main(){
        vec3 p=(point-center)/extent;
        float z=rotation.x*p.z-rotation.y*p.x;
        pos=vec3(rotation.x*p.x+rotation.y*p.z,rotation.z*p.y-rotation.w*z,rotation.w*p.y+rotation.z*z);
        gl_Position=vec4(pos.xy*1.68*zoom,-pos.z,1.);
    }`)
    compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 pos;
    uniform vec3 color;
    uniform bool picking;
    uniform float opacity, seed;
    out vec4 pixel;
    void main(){
        vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
        float light=.28+.72*abs(dot(normal,vec3(-.34,-.45,.82)));
        // Stable screen-door coverage for multiple overlapping translucent surfaces.
        if (seed>0. && opacity<1.) {
            float noise=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+seed*.618034));
            if (noise>=opacity) discard;
        }
        pixel=vec4(color*(picking?1.:light),seed>0.?1.:opacity);
    }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Atlas link')
    const loc = Object.fromEntries(['rotation','center','extent','zoom','color','picking','opacity','seed'].map(k=>[k,gl.getUniformLocation(program,k)]))
    // Leaves refer to the original array so selection IDs survive spatial sorting.
    function buildTree(parts, ids) {
        const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity]
        for (const id of ids) {
            const box=parts[id].bounds
            for(let axis=0;axis<3;axis++){
                min[axis]=Math.min(min[axis],box.min[axis])
                max[axis]=Math.max(max[axis],box.max[axis])
            }
        }
        if(ids.length<=6)return {min,max,ids}
        const spans=max.map((v,i)=>v-min[i])
        const axis=spans.indexOf(Math.max(...spans))
        const center=({bounds})=>bounds.min[axis]+bounds.max[axis]
        ids.sort((a,b)=>center(parts[a])-center(parts[b]) || a-b)
        const mid=ids.length>>1
        return {min,max,left:buildTree(parts,ids.slice(0,mid)),right:buildTree(parts,ids.slice(mid))}
    }
    let tree=null, source=null, indexed=0
    function candidates(parts,outside) {
        if(parts.length<24)return null
        if(source!==parts || indexed!==parts.length){
            if(parts.some(p=>!p.bounds))return null
            tree=buildTree(parts,parts.map((_,i)=>i))
            source=parts
            indexed=parts.length
        }
        const result=[]
        function visit(node){
            if(outside(node))return
            if(node.ids)result.push(...node.ids)
            else { visit(node.left); visit(node.right) }
        }
        visit(tree)
        return result.sort((a,b)=>a-b)
    }
    const buffers = new Map()
    const budget=(budgetMiB===48?48:128)*1024*1024
    let used=0, evictions=0, candidatesInView=null
    function size(mesh){return mesh[0].byteLength+mesh[1].byteLength}
    function acquire(mesh){
        const cached=buffers.get(mesh)
        if(cached){
            buffers.delete(mesh)
            buffers.set(mesh,cached)
            return cached
        }
        const bytes=size(mesh)
        if(bytes>budget)throw Error('Mesh exceeds WebGL budget')
        while(used+bytes>budget){
            const oldest=buffers.keys().next().value
            for(const buffer of buffers.get(oldest))gl.deleteBuffer(buffer)
            used-=size(oldest)
            buffers.delete(oldest)
            evictions++
        }
        const pair=uploadMesh(mesh)
        buffers.set(mesh,pair)
        used+=bytes
        return pair
    }
    const colors = new WeakMap()
    const pickColor = new Float32Array(3)
    const ctx = canvas.getContext('2d')
    gl.useProgram(program)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.disable(gl.DITHER)
    gl.enableVertexAttribArray(0)
    function upload(target,data) {
        const buffer=gl.createBuffer()
        if(!buffer)throw Error('WebGL allocation')
        try {
            gl.bindBuffer(target,buffer)
            gl.bufferData(target,data,gl.STATIC_DRAW)
            if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL upload')
        } catch(error) {
            gl.deleteBuffer(buffer)
            throw error
        }
        return buffer
    }
    function uploadMesh(mesh){
        const vertices=upload(gl.ARRAY_BUFFER,mesh[0])
        try {
            return [vertices,upload(gl.ELEMENT_ARRAY_BUFFER,mesh[1])]
        } catch(error) {
            gl.deleteBuffer(vertices)
            throw error
        }
    }
    function clear() {
        for (const pair of buffers.values()) for (const buffer of pair) gl.deleteBuffer(buffer)
        buffers.clear()
        used=evictions=0
        candidatesInView=null
        source=tree=null
        indexed=0
    }
    function draw(parts,scene,yaw,pitch,zoom,pick=false,through=false,x,y,moving=false) {
        if (gl.isContextLost()) throw Error('WebGL unavailable')
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
        const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch)
        const center=scene.min.map((v,i)=>(v+scene.max[i])/2)
        const extent=Math.max(...scene.max.map((v,i)=>v-scene.min[i]))
        gl.uniform4f(loc.rotation,cy,sy,cp,sp)
        gl.uniform3fv(loc.center,center)
        gl.uniform1f(loc.extent,extent)
        // Orthographic projection of each world-space box. Keep a pixel of
        // slack for rasterization and float rounding at the selection edge.
        const scale=1.68*zoom/extent
        const tx=pick ? (2*x+1)/surface.width-1 : 0
        const ty=pick ? 1-(2*y+1)/surface.height : 0
        const limitX=(pick ? 0 : 1)+2/surface.width
        const limitY=(pick ? 0 : 1)+2/surface.height
        function outside({min,max}) {
            const dx=(max[0]-min[0])/2, dy=(max[1]-min[1])/2, dz=(max[2]-min[2])/2
            const u=min[0]+dx-center[0], v=min[1]+dy-center[1], w=min[2]+dz-center[2]
            const radiusX=Math.abs(cy)*dx+Math.abs(sy)*dz
            if (Math.abs((cy*u+sy*w)*scale-tx)>limitX+radiusX*scale) return true
            const radiusY=Math.abs(cp)*dy+Math.abs(sp)*(Math.abs(cy)*dz+Math.abs(sy)*dx)
            return Math.abs((cp*v-sp*(cy*w-sy*u))*scale-ty)>limitY+radiusY*scale
        }
        gl.uniform1f(loc.zoom,zoom)
        gl.uniform1i(loc.picking,pick?1:0)
        let single=null, multiple=false
        if (!pick) for (const p of parts) {
            if (p.hidden || p.group.hidden || p.alpha<=0 || p.alpha>=1) continue
            if (single) { multiple=true; single=null; break }
            single=p
        }
        function render(p,i) {
            if (p.hidden || p.group.hidden || p.alpha===0 || (pick && through && p.alpha<1)) return
            if (p.bounds && scale>0 && outside(p.bounds)) return
            const mesh=(!pick && moving && p.preview) || p.mesh
            const [vertices,faces]=acquire(mesh)
            gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
            gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces)
            if (pick) {
                pickColor[0]=((i+1)&255)/255
                pickColor[1]=((i+1)>>8)/255
                gl.uniform3fv(loc.color,pickColor)
            } else {
                if (!colors.has(p.group)) colors.set(p.group,p.group.color.map(v=>v/255))
                gl.uniform3fv(loc.color,colors.get(p.group))
            }
            gl.uniform1f(loc.opacity,pick?1:p.alpha)
            gl.uniform1f(loc.seed,multiple ? i+1 : 0)
            gl.drawElements(gl.TRIANGLES,mesh[1].length,mesh[1].BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0)
        }
        const ids=scale>0 ? candidates(parts,outside) : null
        if(!pick)candidatesInView=ids ? ids.length : null
        if(ids){
            for(const i of ids)if(parts[i]!==single)render(parts[i],i)
        }else parts.forEach((p,i)=>{ if (p!==single) render(p,i) })
        if (single) {
            // Resolve the nearest surface before blending to avoid double tinting back faces.
            gl.colorMask(false,false,false,false)
            render(single,0)
            gl.colorMask(true,true,true,true)
            gl.depthFunc(gl.EQUAL)
            gl.enable(gl.BLEND)
            gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
            render(single,0)
            gl.disable(gl.BLEND)
            gl.depthFunc(gl.LEQUAL)
        }
        if (gl.getError()!==gl.NO_ERROR) throw Error('WebGL draw')
        if (!pick) {
            ctx.clearRect(0,0,canvas.width,canvas.height)
            ctx.drawImage(surface,0,0)
        }
    }
    function hit(x,y,through,...args) {
        const row=canvas.height-1-y
        gl.enable(gl.SCISSOR_TEST)
        try {
            gl.scissor(x,row,1,1)
            draw(...args,true,through,x,y)
        } finally {
            gl.disable(gl.SCISSOR_TEST)
        }
        const pixel=new Uint8Array(4)
        gl.readPixels(x,canvas.height-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        return pixel[0]+256*pixel[1]-1
    }
    return {draw,hit,clear,usage:()=>({used,budget,evictions,candidatesInView})}
}
