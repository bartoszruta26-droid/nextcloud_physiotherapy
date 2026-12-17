'use strict'

// Offscreen WebGL keeps the visible canvas available to the translucent CPU painter.
window.atlasGPU = function(canvas) {
    const surface = document.createElement('canvas')
    surface.width = canvas.width
    surface.height = canvas.height
    const gl = surface.getContext('webgl2',{antialias:false,premultipliedAlpha:false})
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
    out vec4 pixel;
    void main(){
        vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
        float light=.28+.72*abs(dot(normal,vec3(-.34,-.45,.82)));
        pixel=vec4(color*(picking?1.:light),1.);
    }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Atlas link')
    const loc = Object.fromEntries(['rotation','center','extent','zoom','color','picking'].map(k=>[k,gl.getUniformLocation(program,k)]))
    const buffers = new Map()
    const ctx = canvas.getContext('2d')
    gl.useProgram(program)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.disable(gl.DITHER)
    gl.enableVertexAttribArray(0)
    function upload(target,data) {
        const buffer=gl.createBuffer()
        gl.bindBuffer(target,buffer)
        gl.bufferData(target,data,gl.STATIC_DRAW)
        return buffer
    }
    function clear() {
        for (const pair of buffers.values()) for (const buffer of pair) gl.deleteBuffer(buffer)
        buffers.clear()
    }
    function draw(parts,scene,yaw,pitch,zoom,pick=false) {
        if (gl.isContextLost()) throw Error('WebGL unavailable')
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
        gl.uniform4f(loc.rotation,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
        gl.uniform3fv(loc.center,scene.min.map((v,i)=>(v+scene.max[i])/2))
        gl.uniform1f(loc.extent,Math.max(...scene.max.map((v,i)=>v-scene.min[i])))
        gl.uniform1f(loc.zoom,zoom)
        gl.uniform1i(loc.picking,pick?1:0)
        parts.forEach((p,i)=>{
            if (p.hidden || p.group.hidden || p.alpha===0) return
            if (!buffers.has(p)) buffers.set(p,[
                upload(gl.ARRAY_BUFFER,new Float32Array(p.mesh[0])),
                upload(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(p.mesh[1]))
            ])
            const [vertices,faces]=buffers.get(p)
            gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
            gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces)
            const color=pick?[(i+1)&255,(i+1)>>8,0]:p.group.color
            gl.uniform3fv(loc.color,color.map(v=>v/255))
            gl.drawElements(gl.TRIANGLES,p.mesh[1].length,gl.UNSIGNED_INT,0)
        })
        if (gl.getError()!==gl.NO_ERROR) throw Error('WebGL draw')
        if (!pick) {
            ctx.clearRect(0,0,canvas.width,canvas.height)
            ctx.drawImage(surface,0,0)
        }
    }
    function hit(x,y,...args) {
        draw(...args,true)
        const pixel=new Uint8Array(4)
        gl.readPixels(x,canvas.height-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        return pixel[0]+256*pixel[1]-1
    }
    return {draw,hit,clear}
}
