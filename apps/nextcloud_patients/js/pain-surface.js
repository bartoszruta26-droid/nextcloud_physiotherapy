(() => {
    'use strict'
    const modelId = region => /^(FJ[0-9]{4}M?) · /u.exec(region)?.[1]
    function add(parent,tag,text='') {
        const node=document.createElement(tag)
        node.textContent=text
        if(tag==='button') node.type='button'
        parent.append(node)
        return node
    }

    async function model(id,signal) {
        const template=document.getElementById('patient-mesh')?.dataset.url
        if(!template?.includes('MODELID') || !id || window.AtlasMesh?.surfaceVersion!==1) throw Error()
        const url=new URL(template.replace('MODELID',id),location.href)
        if(url.origin!==location.origin) throw Error()
        const response=await fetch(url,{signal,redirect:'error',referrerPolicy:'no-referrer'})
        if(!response.ok) throw Error()
        const bytes=await response.arrayBuffer()
        const hash=await crypto.subtle.digest('SHA-256',bytes)
        const digest=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
        return {prefix:['v1',id,digest].join(':'),geometry:window.AtlasMesh.decode(bytes,id)}
    }

    function encode(prefix,{face,m,n},angles) {
        const u=Math.round(m*1e6)
        const v=Math.min(1e6-u,Math.round(n*1e6))
        return [prefix,face,u,v,...angles].join(':')
    }

    function decode(model,raw) {
        if(!raw.startsWith(model.prefix+':')) return null
        const [face,u,v,...angles]=raw.split(':').slice(3).map(Number)
        if(!Number.isInteger(face)||face<0||face>=model.geometry[1].length/3||
            !(u>=0&&v>=0&&u+v<=1e6)||angles.length!==3||!angles.every(Number.isFinite)) return null
        return {anchor:{face,m:u/1e6,n:v/1e6},angles}
    }
})()
