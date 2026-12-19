'use strict'

// Cluster in model coordinates. Preserve the source frame for layered rendering.
function simplify([points,faces],cells) {
    const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity]
    for(let i=0;i<points.length;i++){
        const axis=i%3
        min[axis]=Math.min(min[axis],points[i])
        max[axis]=Math.max(max[axis],points[i])
    }
    const span=Math.max(...max.map((v,i)=>v-min[i]))
    if(!(span>0 && Number.isFinite(span)))return null
    const ratio=cells/span
    const clusters=new Map(), sums=[], counts=[]
    const indices=new Uint32Array(points.length/3)
    const cell=i=>Math.min(cells-1,Math.floor((points[i]-min[i%3])*ratio))
    for(let i=0;i<points.length;i+=3){
        const key=cell(i)+cells*(cell(i+1)+cells*cell(i+2))
        let id=clusters.get(key)
        if(id===undefined){
            id=counts.length
            clusters.set(key,id)
            counts.push(0)
            sums.push(0,0,0)
        }
        indices[i/3]=id
        counts[id]++
        for(let j=0;j<3;j++)sums[3*id+j]+=points[i+j]
    }
    const vertices=Float32Array.from(sums,(v,i)=>v/counts[Math.floor(i/3)])
    const triangles=[]
    for(let i=0;i<faces.length;i+=3){
        const a=indices[faces[i]],b=indices[faces[i+1]],c=indices[faces[i+2]]
        if(a!==b && b!==c && c!==a)triangles.push(a,b,c)
    }
    if(triangles.length<300 || triangles.length>=faces.length*0.85)return null
    const Index=counts.length<=65536?Uint16Array:Uint32Array
    return [vertices,new Index(triangles)]
}

self.onmessage=({data})=>{
    const {mesh,cells,limit}=data
    try{
        const result=simplify(mesh,cells)
        if(result && result[0].byteLength+result[1].byteLength<=limit){
            self.postMessage(result,result.map(array=>array.buffer))
            return
        }
    }catch{
        // A missing preview always falls back to original geometry.
    }
    self.postMessage(null)
}
