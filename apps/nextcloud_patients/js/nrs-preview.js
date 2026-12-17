(() => {
    'use strict'
    globalThis.PatientNrsPreview = (parent, group) => {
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
                let draw
                angle.oninput = () => draw(Number(angle.value)*Math.PI/180,0,1)
                visit.onchange = () => {
                    const point = group.points[visit.selectedIndex]
                    const t = Number(point.value)/10
                    const color = [40+210*t,160-120*t,220-180*t]
                    draw = mesh.renderer(canvas,...geometry,null,color)
                    angle.oninput()
                    status.textContent = group.bodyRegion+' · '+point.date+' · NRS '+point.value+'/10 · 0 niebieski, 10 czerwony'
                    canvas.setAttribute('aria-label',status.textContent)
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
