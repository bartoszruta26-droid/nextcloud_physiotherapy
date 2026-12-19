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

    function viewer(parent,model,saved,change) {
        const canvas=add(parent,'canvas')
        canvas.width=canvas.height=320
        canvas.style.cssText='display:block;max-width:100%;height:auto'
        canvas.setAttribute('aria-label',change?'Wskaż punkt bólu na modelu':'Zapisany punkt bólu')
        const draw=window.AtlasMesh.renderer(canvas,...model.geometry)
        const ctx=canvas.getContext('2d')
        const status=add(parent,'p')
        status.setAttribute('role','status')
        const controls=[['Obrót (°)',-180,180],['Nachylenie (°)',-90,90],['Powiększenie (%)',50,300]].map(([label,min,max])=>{
            const input=add(add(parent,'label',label),'input')
            input.type='range'
            input.min=min
            input.max=max
            input.oninput=refresh
            return input
        })
        const angles=()=>controls.map(c=>Number(c.value))
        function render(probe) {
            const [yaw,pitch,zoom]=angles()
            return draw(yaw*Math.PI/180,pitch*Math.PI/180,zoom/100,probe)
        }
        function refresh(){
            const point=render(saved)
            if(!saved) {
                status.textContent='Dotknij powierzchni modelu, aby zaznaczyć ból.'
                return
            }
            status.textContent=point?.visible?'Punkt bólu na powierzchni':'Punkt poza widokiem lub zasłonięty. Przywróć widok punktu.'
            if(!point?.visible) return
            ctx.beginPath()
            ctx.arc(point.x,point.y,5,0,2*Math.PI)
            ctx.fillStyle='#b00030'
            ctx.fill()
            ctx.lineWidth=2
            ctx.strokeStyle='#fff'
            ctx.stroke()
        }
        function restore(){
            const initial=saved?.angles||[0,0,100]
            controls.forEach((c,i)=>{c.value=initial[i]})
            refresh()
        }
        add(parent,'button','Przywróć widok punktu').onclick=restore
        restore()
        if(!change) return
        canvas.onclick=event=>{
            const rect=canvas.getBoundingClientRect()
            const x=Math.floor((event.clientX-rect.left)*canvas.width/rect.width)
            const y=Math.floor((event.clientY-rect.top)*canvas.height/rect.height)
            if(x<0||y<0||x>=canvas.width||y>=canvas.height) return
            const hit=render({pixel:y*canvas.width+x})
            if(!hit){
                refresh()
                status.textContent='Kliknięto tło. Wybór pozostał bez zmian.'
                return
            }
            const raw=encode(model.prefix,hit,angles())
            saved=decode(model,raw)
            change(raw)
            refresh()
        }
        add(parent,'button','Usuń punkt ze szkicu').onclick=()=>{
            saved=null
            change('')
            refresh()
        }
    }
})()
