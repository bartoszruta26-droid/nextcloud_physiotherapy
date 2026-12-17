(() => {
    'use strict'
    function tint(value) {
        const t = Number(value)/10
        return [40+210*t,160-120*t,220-180*t]
    }
    function companions(groups, group, id, date) {
        const matches = new Map()
        if (!group.side || !group.method) return []
        for (const other of groups) {
            const key = /^(FJ[0-9]{4}M?) · /.exec(other.bodyRegion)?.[1]
            if (!key || key === id || other.kind || other.metric !== 'NRS' ||
                other.unit !== 'pkt' || other.method !== group.method || other.side !== group.side) continue
            for (const p of other.points) {
                if (p.date !== date || !/^(10|[0-9])$/.test(p.value)) continue
                const previous = matches.get(key)
                if (!previous || previous.point.sequence < p.sequence)
                    matches.set(key,{key,point:p,label:other.bodyRegion})
            }
        }
        return [...matches.values()]
    }
    function combined(mesh, canvas, parts) {
        const ctx = canvas.getContext('2d')
        const size = canvas.width
        const scene = {sharedDepth:true, pixels:ctx.createImageData(size,size),
            depth:new Float32Array(size*size), min:[Infinity,Infinity,Infinity], max:[-Infinity,-Infinity,-Infinity]}
        for (const part of parts) part.geometry[0].forEach((v,i)=>{
            const axis = i%3
            scene.min[axis] = Math.min(scene.min[axis],v)
            scene.max[axis] = Math.max(scene.max[axis],v)
        })
        const draws = parts.map(p=>mesh.renderer(canvas,...p.geometry,scene,tint(p.point.value)))
        return (...angles)=>{
            scene.depth.fill(-Infinity)
            scene.pixels.data.fill(0)
            for (const render of draws) render(...angles)
            ctx.putImageData(scene.pixels,0,0)
        }
    }
    globalThis.PatientNrsPreview = (parent, group, groups = []) => {
        const mesh = window.AtlasMesh
        const url = document.getElementById('patient-mesh')?.dataset.url
        const id = /^(FJ[0-9]{4}M?) · /.exec(group.bodyRegion)?.[1]
        if (!mesh || !url?.includes('MODELID') || !id || group.kind ||
            group.metric !== 'NRS' || group.unit !== 'pkt' ||
            !group.points.every(p => /^(10|[0-9])$/.test(p.value))) return
        const endpoint = new URL(url.replace('MODELID',id), location.href)
        if (endpoint.origin !== location.origin) return
        function add(tag, text = '', target = parent) {
            const node = document.createElement(tag)
            node.textContent = text
            target.append(node)
            return node
        }
        const load = add('button','Pokaż ból na strukturze 3D')
        load.type = 'button'
        const status = add('p')
        const preview = add("div")
        status.setAttribute('role','status')
        load.onclick = async () => {
            load.disabled = true
            status.textContent = 'Wczytywanie modelu…'
            try {
                const response = await fetch(endpoint.href,{referrerPolicy:'no-referrer',redirect:'error'})
                if (!response.ok) throw Error()
                const geometry = mesh.decode(await response.arrayBuffer(),id)
                if (!load.isConnected) return
                const canvas = add('canvas','',preview)
                canvas.width = canvas.height = 280
                const visit = add('select','',preview)
                visit.setAttribute('aria-label','Pomiar NRS na modelu')
                for (const p of group.points) {
                    const option = document.createElement('option')
                    option.textContent = p.date+' · nr '+p.sequence+' · '+p.value+'/10'
                    visit.append(option)
                }
                visit.selectedIndex = group.points.length-1
                const angle = add('input','',preview)
                angle.type = 'range'
                angle.min = '-180'
                angle.max = '180'
                angle.value = '0'
                angle.setAttribute('aria-label','Obrót modelu w stopniach')
                function slider(label,min,max,value) {
                    const control=add('input','',add('label',label+' ',preview))
                    control.type='range'
                    control.min=String(min)
                    control.max=String(max)
                    control.value=String(value)
                    return control
                }
                const tilt=slider('Nachylenie (°)',-90,90,0)
                const zoom=slider('Powiększenie (%)',50,300,100)
                const reset=add('button','Przywróć widok',preview)
                reset.type='button'
                reset.onclick=()=>{
                    angle.value=tilt.value='0'
                    zoom.value='100'
                    angle.oninput()
                }
                let draw
                const extras = add('div','',preview)
                angle.oninput = tilt.oninput = zoom.oninput = () => draw(Number(angle.value)*Math.PI/180,Number(tilt.value)*Math.PI/180,Number(zoom.value)/100)
                visit.onchange = () => {
                    const point = group.points[visit.selectedIndex]
                    extras.replaceChildren()
                    const color = tint(point.value)
                    draw = mesh.renderer(canvas,...geometry,null,color)
                    angle.oninput()
                    status.textContent = group.bodyRegion+' · '+point.date+' · NRS '+point.value+'/10 · 0 niebieski, 10 czerwony'
                    canvas.setAttribute('aria-label',status.textContent)
                    const options = companions(groups,group,id,point.date)
                    if (!options.length) return
                    const panel = add('fieldset','',extras)
                    add('legend','Ta sama data, strona i metoda · ostatni wpis każdej dodatkowej struktury',panel)
                    const choices = options.map(part=>{
                        const label = add('label',part.label+' · nr '+part.point.sequence+' · NRS '+part.point.value+'/10',panel)
                        const input = add('input','',label)
                        input.type = 'checkbox'
                        return {part,input}
                    })
                    const apply = add('button','Pokaż zaznaczone razem (do 7 dodatkowych)',panel)
                    apply.type = 'button'
                    const note = add('p','',panel)
                    note.setAttribute('role','status')
                    const single = draw
                    apply.onclick = async () => {
                        const selected = choices.filter(c=>c.input.checked)
                        draw = single
                        angle.oninput()
                        if (selected.length > 7) {
                            note.textContent = 'Wybierz najwyżej 7 dodatkowych struktur.'
                            return
                        }
                        if (!selected.length) { note.textContent = ''; return }
                        panel.disabled = true
                        note.textContent = 'Wczytywanie struktur…'
                        try {
                            const parts = [{geometry,point}]
                            for (const {part} of selected) {
                                const target = new URL(url.replace('MODELID',part.key),location.href)
                                if (target.origin !== location.origin) throw Error()
                                const response = await fetch(target.href,{referrerPolicy:'no-referrer',redirect:'error'})
                                if (!response.ok) throw Error()
                                const bytes = await response.arrayBuffer()
                                if (!panel.isConnected) return
                                parts.push({geometry:mesh.decode(bytes,part.key),point:part.point})
                            }
                            draw = combined(mesh,canvas,parts)
                            angle.oninput()
                            note.textContent = 'Na modelu razem z główną strukturą · '+selected.map(({part})=>part.label+' ('+part.point.value+'/10)').join(', ')
                        } catch {
                            if (!panel.isConnected) return
                            draw = single
                            angle.oninput()
                            note.textContent = 'Nie wczytano kompletu. Widoczna jest tylko główna struktura.'
                        } finally { panel.disabled = false }
                    }
                }
                visit.onchange()
                load.hidden = true
            } catch {
                if (!load.isConnected) return
                preview.replaceChildren()
                load.disabled = false
                status.textContent = 'Nie udało się wyświetlić modelu. Historia pozostaje dostępna.'
            }
        }
    }
})()
