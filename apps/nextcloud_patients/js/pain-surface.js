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

    function panel(parent,id,raw,change) {
        const open=add(parent,'button',change?'Wskaż punkt bólu w 3D':'Pokaż zapisany punkt bólu w 3D')
        const note=add(parent,'p')
        note.setAttribute('role','status')
        const area=add(parent,'div')
        const request=new AbortController()
        open.onclick=async()=>{
            open.disabled=true
            note.textContent='Wczytywanie struktury…'
            try {
                const data=await model(id,request.signal)
                if(!open.isConnected) return
                const saved=raw?decode(data,raw):null
                if(raw&&!saved){
                    note.textContent='Model lub punkt jest niezgodny z zapisem. Nie wyświetlono lokalizacji.'
                    return
                }
                viewer(area,data,saved,change)
                note.textContent=''
                open.hidden=true
            } catch {
                if(!open.isConnected) return
                area.replaceChildren()
                note.textContent='Model niedostępny. Sprawdź dostęp i wersję atlasu oraz połączenie HTTPS.'
                open.disabled=false
            }
        }
        return ()=>request.abort()
    }

    function editor(parent) {
        const field=add(parent,'input')
        field.type='hidden'
        field.dataset.detail='surfacePoint'
        const area=add(parent,'div')
        let context='',cancel
        return (region,side,supported)=>{
            const id=modelId(region)
            const next=supported&&id&&side&&side!=='not_applicable'?region+'|'+side:''
            if(context===next) return
            context=next
            cancel?.()
            area.replaceChildren()
            const cleared=!!field.value
            field.value=''
            if(cleared) add(area,'p','Po zmianie danych usunięto punkt ze szkicu.')
            if(next) cancel=panel(area,id,null,value=>{field.value=value})
        }
    }
    function history(parent,details) {
        const id=modelId(details.bodyRegion)
        if(!id||typeof details.surfacePoint!=='string') return
        if(!document.getElementById('patient-mesh')?.dataset.url){
            add(parent,'p','Zapisano punkt 3D. Do podglądu potrzebny jest Anatomy Atlas.')
            return
        }
        panel(parent,id,details.surfacePoint,null)
    }

    function groupsFor(days) {
        const series=new Map()
        for(const date of Object.keys(days).sort()){
            for(const p of days[date]){
                const id=modelId(p.region)
                if(!id || !p.series || !p.surfacePoint?.startsWith('v1:'+id+':')) continue
                const key=JSON.stringify([p.series,p.region,p.side,p.type,p.unit])
                if(!series.has(key)) series.set(key,[])
                series.get(key).push({...p,id,date})
            }
        }
        return [...series.values()].filter(rows=>rows.length>1).map(rows=>
            rows.sort((a,b)=>a.date.localeCompare(b.date)||a.sequence-b.sequence))
    }

    function caption(p){
        return p.date+' · nr '+p.sequence+' · '+p.type+' '+p.value+' '+p.unit
    }


    function paintPair(canvas,draw,pair,angles) {
        const [yaw,pitch,zoom]=angles
        const points=draw(yaw*Math.PI/180,pitch*Math.PI/180,zoom/100,{anchors:pair.map(p=>p.anchor)})
        const ctx=canvas.getContext('2d')
        points.forEach((point,index)=>{
            if(!point?.visible) return
            ctx.beginPath()
            ctx.arc(point.x,point.y,index?4:9,0,Math.PI*2)
            ctx.strokeStyle='#fff'
            ctx.lineWidth=index?2:6
            ctx.stroke()
            if(index){
                ctx.fillStyle='#be123c'
                ctx.fill()
            }else{
                ctx.strokeStyle='#07459d'
                ctx.lineWidth=3
                ctx.stroke()
            }
        })
        return points.map((point,i)=>(i?'B':'A')+(point?.visible?' widoczny':' zasłonięty lub poza kadrem')).join(' · ')
    }


    function comparison(parent,data,rows,title){
        const valid=rows.map(row=>({...row,location:decode(data,row.surfacePoint)})).filter(p=>p.location)
        if(valid.length<rows.length) add(parent,'p','Pominięte punkty niezgodne z aktualnym modelem: '+(rows.length-valid.length))
        if(valid.length<2){
            add(parent,'p','Brak dwóch zgodnych lokalizacji.')
            return
        }
        const picks=['A · pierścień','B · punkt'].map((label,i)=>{
            const select=add(add(parent,'label',label),'select')
            valid.forEach(row=>add(select,'option',caption(row)))
            select.selectedIndex=i?valid.length-1:0
            select.onchange=update
            return select
        })
        const status=add(parent,'p')
        status.setAttribute('role','status')
        const canvas=add(parent,'canvas')
        canvas.width=canvas.height=420
        canvas.style.cssText='display:block;max-width:100%;height:auto'
        const draw=window.AtlasMesh.renderer(canvas,...data.geometry)
        let pair
        const controls=add(parent,'fieldset')
        const sliders=[['Obrót',-180,180],['Nachylenie',-90,90],['Zoom (%)',50,300]].map(([label,min,max])=>{
            const slider=add(add(controls,'label',label),'input')
            slider.type='range'
            slider.min=min
            slider.max=max
            slider.oninput=refresh
            return slider
        })
        function restore(index){
            sliders.forEach((s,i)=>{s.value=pair[index].angles[i]})
            refresh()
        }
        add(controls,'button','Widok A').onclick=()=>restore(0)
        add(controls,'button','Widok B').onclick=()=>restore(1)
        function refresh(){
            const visibility=paintPair(canvas,draw,pair,sliders.map(s=>Number(s.value)))
            const [a,b]=picks.map(p=>valid[p.selectedIndex])
            const delta=Math.round((Number(String(b.value).replace(',','.'))-Number(String(a.value).replace(',','.')))*1e6)/1e6
            status.textContent=visibility+' · B − A = '+delta.toLocaleString('pl-PL',{maximumFractionDigits:6})+' '+a.unit
            canvas.setAttribute('aria-label',title+' · '+status.textContent)
        }
        const download=add(controls,'button','Zapisz porównanie PNG na urządzeniu')
        const notice=add(controls,'p','Plik zawiera daty i wyniki medyczne. Zapisuj tylko w chronionym miejscu.')
        download.onclick=()=>{
            if(canvas.hidden) return
            const report=document.createElement('canvas')
            report.width=900
            report.height=680
            const ctx=report.getContext('2d')
            ctx.fillStyle='white'
            ctx.fillRect(0,0,900,680)
            ctx.fillStyle='#16324b'
            ctx.font='bold 22px sans-serif'
            ctx.fillText('Porównanie lokalizacji bólu',24,36)
            ctx.font='18px sans-serif'
            ctx.fillText(title,24,70,850)
            picks.forEach((select,i)=>{
                ctx.fillStyle=i?'#be123c':'#07459d'
                ctx.fillText((i?'B · punkt · ':'A · pierścień · ')+caption(valid[select.selectedIndex]),24,105+i*30,850)
            })
            ctx.drawImage(canvas,240,150)
            ctx.fillStyle='#16324b'
            ctx.fillText(status.textContent,24,610,850)
            ctx.fillText('Model atlasowy · położenie orientacyjne · bez pomiaru odległości',24,646)
            report.toBlob(blob=>{
                if(!download.isConnected) return
                if(!blob){notice.textContent='Nie utworzono obrazu.';return}
                const link=document.createElement('a')
                link.href=URL.createObjectURL(blob)
                link.download='porownanie-3d.png'
                link.click()
                setTimeout(()=>URL.revokeObjectURL(link.href),30000)
            },'image/png')
        }
        function update(){
            const [a,b]=picks.map(p=>p.selectedIndex)
            controls.hidden=canvas.hidden=a>=b
            if(canvas.hidden){
                status.textContent='Wybierz wpis A poprzedzający B według daty i numeru.'
                return
            }
            pair=[valid[a].location,valid[b].location]
            restore(1)
        }
        update()
    }

    function timeline(parent,days){
        const groups=groupsFor(days)
        if(!groups.length) return
        const box=add(parent,'fieldset')
        add(box,'legend','Porównanie punktów bólu 3D')
        if(!window.AtlasMesh?.multiAnchor||!document.getElementById('patient-mesh')?.dataset.url){
            add(box,'p','Porównanie wymaga aktualnego modułu Anatomy Atlas.')
            return
        }
        const sides={left:'lewa',right:'prawa',midline:'linia pośrodkowa',bilateral:'obustronnie'}
        const select=add(add(box,'label','Seria pomiarów'),'select')
        groups.forEach(rows=>{
            const p=rows[0]
            add(select,'option',[p.region,sides[p.side],p.type,'seria '+p.series,'wpisów '+rows.length].join(' · '))
        })
        const open=add(box,'button','Nałóż punkty z dwóch wpisów')
        const area=add(box,'div')
        let request
        select.onchange=()=>{
            request?.abort()
            area.replaceChildren()
            open.disabled=false
        }
        open.onclick=async()=>{
            const rows=groups[select.selectedIndex]
            const title=select.selectedOptions[0].textContent
            const current=request=new AbortController()
            open.disabled=true
            area.textContent='Wczytywanie modelu…'
            try{
                const data=await model(rows[0].id,current.signal)
                if(current.signal.aborted||!area.isConnected) return
                area.replaceChildren()
                comparison(area,data,rows,title)
            }catch{
                if(current.signal.aborted||!area.isConnected) return
                area.textContent='Nie można wyświetlić modelu. Historia 2D pozostaje dostępna.'
                open.disabled=false
            }
        }
    }
    globalThis.PatientSurface={editor,history,timeline}
})()
