(() => {
    'use strict'
    // BodyParts3D OBJ uses millimetres and Z-up. Match the packed glTF axes.
    function decode(data, id) {
        const view = new DataView(data)
        const decoder = new TextDecoder()
        if (view.getUint32(0, true) !== 0x46546c67) {
            const vertices = [], indices = []
            for (const line of decoder.decode(data).split('\n')) {
                if (line.startsWith('v ')) {
                    const [, x, y, z] = line.trim().split(/\s+/)
                    vertices.push(+x, +z, -y)
                } else if (line.startsWith('f ')) {
                    for (const token of line.trim().split(/\s+/).slice(1)) indices.push(parseInt(token, 10) - 1)
                }
            }
            return [vertices, indices]
        }
        // Only the bundled, non-interleaved GLBs with uniform node scale.
        const end = 20 + view.getUint32(12, true)
        const gltf = JSON.parse(decoder.decode(data.slice(20, end)))
        const node = gltf.nodes.find(n => n.name === id)
        const primitive = gltf.meshes[node.mesh].primitives[0]
        function values(index) {
            const a = gltf.accessors[index]
            const b = gltf.bufferViews[a.bufferView]
            const Type = {5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}[a.componentType]
            if (b.byteStride || b.buffer !== 0) throw Error()
            return new Type(data, end + 8 + (b.byteOffset || 0) + (a.byteOffset || 0), a.count * (a.type === 'VEC3' ? 3 : 1))
        }
        return [values(primitive.attributes.POSITION), values(primitive.indices)]
    }

    // Input coordinates are centred in a unit cube. Keep the original frame.
    function clusterMesh(points, faces, resolution) {
        const cells = new Map()
        const remap = new Uint32Array(points.length / 3)
        const sums = [], counts = []
        const cell = x => Math.max(0, Math.min(resolution-1, Math.floor((x+0.5)*resolution)))
        for (let i=0; i<points.length; i+=3) {
            const key = (cell(points[i])*resolution+cell(points[i+1]))*resolution+cell(points[i+2])
            let index = cells.get(key)
            if (index === undefined) {
                index = counts.length
                cells.set(key,index)
                counts.push(0)
                sums.push(0,0,0)
            }
            remap[i/3] = index
            counts[index]++
            for (let axis=0; axis<3; axis++) sums[index*3+axis] += points[i+axis]
        }
        const reduced = []
        for (let i=0; i<faces.length; i+=3) {
            const a=remap[faces[i]], b=remap[faces[i+1]], c=remap[faces[i+2]]
            if (a!==b && a!==c && b!==c) reduced.push(a,b,c)
        }
        if (!reduced.length || reduced.length >= faces.length*0.85) return null
        return {
            points: Float32Array.from(sums,(value,i)=>value/counts[Math.floor(i/3)]),
            faces: Uint32Array.from(reduced)
        }
    }
    function surfacePoint(vertices, faces, {face,m,n}) {
        if (!Number.isInteger(face) || face<0 || face>=faces.length/3 ||
            !(m>=0 && n>=0 && m+n<=1.00000001)) return null
        const i=face*3
        const point=[0,1,2].map(axis=>vertices[3*faces[i]+axis]*(1-m-n)+
            vertices[3*faces[i+1]+axis]*m+vertices[3*faces[i+2]+axis]*n)
        return point.every(Number.isFinite) ? point : null
    }
    function distance3(a,b) {
        return Math.hypot(...a.map((v,i)=>v-b[i]))
    }
    function triangleMetrics(a,b,c) {
        const u=a.map((v,i)=>v-b[i]), v=c.map((x,i)=>x-b[i])
        if (!Math.hypot(...u) || !Math.hypot(...v)) return null
        const cross=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
        const dot=u.reduce((sum,x,i)=>sum+x*v[i],0)
        return {degrees:Math.atan2(cross,dot)*180/Math.PI,area:cross/2}
    }
    function meshStats(vertices,faces) {
        const count=vertices.length/3
        if (!Number.isInteger(count) || !faces.length || faces.length%3 ||
            faces.length>600000 || count>1000000) return null
        const parent=new Int32Array(count).fill(-1)
        let components=0
        function find(i) {
            if (parent[i]===-1) {parent[i]=i;components++}
            while (parent[i]!==i) {
                parent[i]=parent[parent[i]]
                i=parent[i]
            }
            return i
        }
        const edges=new Map()
        function edge(a,b) {
            const left=find(a), right=find(b)
            if (left!==right) {parent[left]=right;components--}
            const key=Math.min(a,b)*count+Math.max(a,b)
            const sign=a<b?1:-1
            const old=edges.get(key)
            edges.set(key,old===undefined?sign:old===-sign?0:2)
        }
        const origin=faces[0]*3
        let area=0, flat=0, signed=0
        for (let i=0;i<faces.length;i+=3) {
            const a=faces[i], b=faces[i+1], c=faces[i+2]
            if (![a,b,c].every(v=>Number.isInteger(v)&&v>=0&&v<count)) return null
            const x=vertices[3*a], y=vertices[3*a+1], z=vertices[3*a+2]
            const u=vertices[3*b]-x, v=vertices[3*b+1]-y, w=vertices[3*b+2]-z
            const p=vertices[3*c]-x, q=vertices[3*c+1]-y, r=vertices[3*c+2]-z
            const nx=v*r-w*q, ny=w*p-u*r, nz=u*q-v*p
            const size=Math.hypot(nx,ny,nz)/2
            if (!size) flat++
            signed+=(x-vertices[origin])*nx+(y-vertices[origin+1])*ny+(z-vertices[origin+2])*nz
            area+=size
            edge(a,b); edge(b,c); edge(c,a)
        }
        if (!Number.isFinite(area)) return null
        let unmatched=0
        for (const value of edges.values()) if (value!==0) unmatched++
        const volume=components!==1||flat||unmatched||!Number.isFinite(signed)||!signed ? null : Math.abs(signed)/6
        return {area,flat,unmatched,components,volume}
    }
    function renderer(canvas, vertices, faces, scene = null, tint = [255,218,170], savedPreview = undefined) {
        const count = vertices.length / 3
        if (!count || !faces.length || faces.length % 3 || faces.some(i => !Number.isInteger(i) || i < 0 || i >= count)) throw Error()
        const min = [Infinity, Infinity, Infinity], max = min.map(v => -v)
        vertices.forEach((v, i) => {
            min[i % 3] = Math.min(min[i % 3], v)
            max[i % 3] = Math.max(max[i % 3], v)
        })
        if (scene) { min.splice(0, 3, ...scene.min); max.splice(0, 3, ...scene.max) }
        const extent = Math.max(...max.map((v, i) => v - min[i]))
        if (!(extent > 0)) throw Error()
        const points = Float32Array.from(vertices, (v, i) => (v - (min[i%3] + max[i%3]) / 2) / extent)
        const ctx = canvas.getContext('2d')
        const size = canvas.width
        const pixels = scene?.pixels ?? ctx.createImageData(size, size)
        const depth = scene?.depth ?? new Float32Array(size * size)
        const projected = new Float32Array(points.length)
        const original = {points, faces}
        let preview = scene ? undefined : savedPreview
        function preparePreview() {
            if (preview !== undefined) return preview
            preview = null
            if (scene || faces.length < 18000 || count > 400000 || faces.length > 2400000) return null
            const device = globalThis.navigator
            const limited = device?.deviceMemory <= 4 || device?.hardwareConcurrency <= 4
            preview = clusterMesh(points, faces, limited ? 40 : 72)
            return preview
        }
        function draw(yaw, pitch, zoom, probe = null, moving = false) {
            const mesh = moving && !probe && zoom <= 2 ? preparePreview() : null
            return raster(mesh || original, yaw, pitch, zoom, probe)
        }
        draw.cachedPreview = () => preview
        draw.previewTriangles = () => preparePreview()?.faces.length / 3 || 0
        return draw

        function raster({points, faces}, yaw, pitch, zoom, probe) {
            let hit = null
            const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch)
            const scale = size * 0.84 * zoom
            for (let i = 0; i < points.length; i += 3) {
                const x = points[i], y = points[i+1], z = points[i+2]
                const rotated = c*z - s*x
                projected[i] = size/2 + scale*(c*x + s*z)
                projected[i+1] = size/2 - scale*(u*y - v*rotated)
                projected[i+2] = scale*(v*y + u*rotated)
            }
            if (!scene?.sharedDepth) {
                depth.fill(-Infinity)
                pixels.data.fill(0)
            }
            // Orthographic rasterization with a depth buffer, including on devices without WebGL.
            const p = projected
            for (let i = 0; i < faces.length; i += 3) {
                const a = faces[i]*3, b = faces[i+1]*3, d = faces[i+2]*3
                const x = p[a], y = p[a+1], z = p[a+2]
                const bx = p[b]-x, by = p[b+1]-y, bz = p[b+2]-z
                const dx = p[d]-x, dy = p[d+1]-y, dz = p[d+2]-z
                const area = bx*dy - by*dx
                if (Math.abs(area) < 0.0001) continue
                const nx = by*dz - bz*dy, ny = bz*dx - bx*dz
                const light = 0.28 + 0.72*Math.abs(0.82*area - 0.34*nx + 0.45*ny)/Math.hypot(nx,ny,area)
                const x0 = Math.max(0, Math.ceil(Math.min(x,p[b],p[d])))
                const x1 = Math.min(size-1, Math.max(x,p[b],p[d]))
                const y0 = Math.max(0, Math.ceil(Math.min(y,p[b+1],p[d+1])))
                const y1 = Math.min(size-1, Math.max(y,p[b+1],p[d+1]))
                for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) {
                    const m = ((k-x)*dy - (j-y)*dx)/area
                    const n = (bx*(j-y) - by*(k-x))/area
                    if (m < 0 || n < 0 || m+n > 1) continue
                    const distance = z + m*bz + n*dz
                    const at = j*size+k
                    if (distance <= depth[at]) continue
                    depth[at] = distance
                    if (probe && at === probe.pixel) hit = {face:i/3, m, n}
                    pixels.data[4*at] = light*tint[0]
                    pixels.data[4*at+1] = light*tint[1]
                    pixels.data[4*at+2] = light*tint[2]
                    pixels.data[4*at+3] = 255
                }
            }
            if (!scene) ctx.putImageData(pixels, 0, 0)
            function project({face,m,n}) {
                if (!Number.isInteger(face) || face < 0 || face >= faces.length/3 ||
                    !(m >= 0 && n >= 0 && m+n <= 1.00000001)) return null
                const a=3*faces[3*face], b=3*faces[3*face+1], d=3*faces[3*face+2]
                const coord = i => p[a+i]*(1-m-n)+p[b+i]*m+p[d+i]*n
                const x=Math.round(coord(0)), y=Math.round(coord(1))
                const inside=x>=0 && y>=0 && x<size && y<size
                const front=inside ? depth[y*size+x] : -Infinity
                return {x,y,visible:Number.isFinite(front) && coord(2)>=front-1}
            }
            if (probe?.anchors) return probe.anchors.map(project)
            if (probe?.anchor) return project(probe.anchor)
            if (probe) return hit
        }
    }

    function init() {
        const root = document.querySelector('#bp-view')
        if (!root) return
        const get = selector => root.querySelector(selector)
        // Only a complete single-model mapping identifies a structure on its own.
        // Multi-bone joint previews still require the marked set in layers.js.
        const directStructures = new Map()
        for (const [key, ids] of Object.entries(JSON.parse(root.dataset.planModels || '{}'))) {
            if (!/^FJ[0-9]+M?$/.test(ids)) continue
            const keys = directStructures.get(ids) || []
            keys.push(key)
            directStructures.set(ids, keys)
        }
        function connectPlan(link, slug, option, structures='') {
            const choose = link?.nextElementSibling
            if (choose?.hasAttribute('data-choose-structure')) {
                choose.hidden = !option || location.hash !== '#choose-for-measurement' || !window.opener
                choose.onclick = () => {
                    if (choose.hidden || !window.opener || window.opener.closed) return
                    const name = option.text.split(' · ')[1] || option.text
                    window.opener.postMessage({type:'atlas-structure', id:option.value, name}, location.origin)
                    window.opener.focus()
                }
            }
            if (!link) return
            link.hidden = true
            link.onclick = null
            link.removeAttribute?.('href')
            if (option && !structures) structures = option.dataset?.planStructures || ''
            slug = slug || ''
            if ((!slug && !structures) || !root.dataset.physio) return
            const url = new URL(root.dataset.physio, location.href)
            if (url.origin !== location.origin) return
            url.hash = 'plan-muscle-' + slug + (structures ? '&structures='+structures : '')
            link.href = url.href
            link.hidden = false
            link.onclick = e => {
                if (location.hash !== '#choose-for-plan' || !window.opener || window.opener.closed) return
                e.preventDefault()
                window.opener.postMessage({type:'physio-select-muscle',muscle:slug,...(structures ? {structures} : {})}, location.origin)
                window.opener.focus()
            }
        }
        if (typeof window !== 'undefined') {
            for (const option of get('select').options) {
                const keys = directStructures.get(option.value)
                if (keys) option.dataset.planStructures = keys.join(',')
            }
        }
        if (typeof window !== 'undefined') window.AtlasLayers?.(root, decode, renderer, connectPlan)
        const select = get('select'), search = get('[type=search]'), output = get('output')
        const canvas = get('canvas'), zoom = get('[type=range]'), button = get('[data-load]')
        const options = Array.from(select.options)
        const filter = get('[data-system-filter]')
        const review = get('[data-review]')
        const frequencies = new Map()
        const fmaCounts = new Map()
        const identifier = text => {
            const match = /^(FMA|FJ)[\s:_-]*(\d+)(M?)$/i.exec(text.trim())
            return match ? (match[1]+match[2]+match[3]).toUpperCase() : ''
        }
        // Byte-identical decoded vertices and indices, verified by ATLAS_FULL_TEST.
        const twins = new Map()
        for (const pair of ["FJ1684:FJ5108","FJ1702:FJ5224","FJ1703:FJ5225","FJ1712:FJ5157","FJ1916:FJ2386","FJ1924:FJ2394","FJ2440:FJ2769","FJ2653:FJ3664","FJ2654:FJ3665","FJ2772:FJ3201"]) {
            const [a,b]=pair.split(':')
            twins.set(a,b)
            twins.set(b,a)
        }
        if (filter?.append && typeof window.atlasSystem === 'function') {
            const counts = new Map()
            for (const option of options) {
                const [region,name] = option.text.split(' · ')
                const system = window.atlasSystem(region,name)
                const fma = identifier(option.text.split(' · ')[2] || '')
                if (fma.startsWith('FMA')) {
                    option.dataset.fma = fma
                    fmaCounts.set(fma,(fmaCounts.get(fma)||0)+1)
                }
                option.dataset.system = system
                counts.set(system,(counts.get(system)||0)+1)
                option.text = [system,name,...option.text.split(' · ').slice(2)].join(' · ')
                option.dataset.region = region
                option.dataset.sourceName = name
                if (twins.has(option.value)) option.dataset.twin=twins.get(option.value)
                if (region==='Pozostałe') frequencies.set(name,(frequencies.get(name)||0)+1)
            }
            for (const [label,count] of [...counts].sort(([a],[b])=>a.localeCompare(b,'pl')))
                filter.append(new Option(label+' ('+count+')',label))
            if (review) review.onchange = () => search.oninput()
            filter.onchange = () => search.oninput()
        }
        const comparison = get('[data-fma-compare]')
        const related = get('[data-same-fma]')
        const all = get('[data-all]')
        const exercises = get('a[data-exercises]')
        const muscle = root.dataset.muscle
        let scope = muscle ? options.filter(o => o.dataset.muscle === muscle) : options
        let request, draw, yaw, pitch, frame, last, settle, owner
        let usePreview = true
        // Keep only part-local buffers. GLB views otherwise retain the entire pack.
        const geometry = new Map()
        const memory = globalThis.navigator?.deviceMemory
        const budget = (memory > 4 ? 24 : 8) * 1024 * 1024
        let used = 0
        function remember(id, vertices, faces, preview) {
            let bytes = vertices.length * 8 + faces.length * 4
            if (preview) {
                const extra = preview.points.byteLength + preview.faces.byteLength
                if (bytes + extra <= budget) bytes += extra
                else preview = undefined
            }
            if (bytes > budget) return
            while (used + bytes > budget || geometry.size >= 24) {
                const oldest = geometry.keys().next().value
                used -= geometry.get(oldest).bytes
                geometry.delete(oldest)
            }
            geometry.set(id, {vertices: Float64Array.from(vertices), faces: Uint32Array.from(faces), preview, bytes})
            used += bytes
        }
        globalThis.addEventListener?.('pagehide', () => {
            request?.abort()
            geometry.clear()
            used = 0
        })
        const marks=[]
        let measure, reading, locate, calculate, statsOutput
        function describe() {
            if (!reading) return
            const fmt=x=>x.toLocaleString('pl-PL',{maximumFractionDigits:3})
            const points=marks.map(mark=>mark.point)
            const lines=points.map((p,i)=>'ABC'[i]+' ('+p.map(fmt).join('; ')+')')
            if (points.length>=2) lines.push('AB = '+fmt(distance3(points[0],points[1]))+' j.')
            if (points.length===3) {
                const result=triangleMetrics(...points)
                lines.push('BC = '+fmt(distance3(points[1],points[2]))+' j.',
                    'AC = '+fmt(distance3(points[0],points[2]))+' j.')
                if (result) lines.push('Kąt ABC = '+fmt(result.degrees)+'°','Pole trójkąta = '+fmt(result.area)+' j.²')
            }
            if (measure?.checked && points.length<3) lines.push('Wskaż punkt '+'ABC'[points.length])
            reading.textContent=lines.join(' · ')
        }
        function clear() {
            marks.length=0
            locate=null
            calculate=null
            if (statsOutput) statsOutput.textContent=''
            if (measure) measure.checked=false
            describe()
            request?.abort()
            globalThis.clearTimeout?.(settle)
            last = owner = null
            draw = null
            cancelAnimationFrame(frame)
            canvas.hidden = get('[data-controls]').hidden = true
            const url = select.selectedOptions[0]?.dataset?.exercises
            connectPlan(get('[data-plan-muscle]'), select.selectedOptions[0]?.dataset?.muscle, select.selectedOptions[0])
            exercises.hidden = !url
            exercises.href = url || ''
            button.disabled = !select.value
            if (related) {
                const fma = select.selectedOptions[0]?.dataset?.fma
                const count = fmaCounts.get(fma) || 0
                related.hidden = count < 2
                related.textContent = 'Pokaż modele ' + fma + ' (' + count + ')'
            }
            const current = select.selectedOptions[0]
            if (comparison?.replaceChildren) {
                comparison.replaceChildren()
                const group = current?.dataset?.fma
                comparison.hidden = !group || select.length < 2 || identifier(search.value.trim()) !== group
                if (!comparison.hidden) {
                    for (const option of select.options) {
                        const pick = document.createElement('button')
                        pick.type = 'button'
                        pick.dataset.part = option.value
                        pick.textContent = option.value + ' · Trójkąty: ' + (+option.dataset.triangles || 'brak danych')
                        pick.setAttribute('aria-pressed', String(option === current))
                        pick.onclick = () => {
                            if (select.value === option.value) return
                            select.value = option.value
                            clear()
                            comparison.querySelector('[aria-pressed="true"]')?.focus()
                        }
                        comparison.append(pick)
                    }
                }
            }
            output.textContent = 'Wyniki: ' + select.length
            if (+current?.dataset?.triangles) output.textContent += ' · Trójkąty w katalogu: ' + current.dataset.triangles
        }
        search.oninput = () => {
            const q = search.value.toLowerCase().trim()
            const exact = identifier(q)
            select.replaceChildren(...scope.filter(o =>
                (!review?.value || (review.value==='mesh' ? twins.has(o.value) : o.dataset.region==='Pozostałe' &&
                    (review.value!=='repeat' || frequencies.get(o.dataset.sourceName)>1))) &&
                (!filter?.value || filter.value===o.dataset.system) &&
                (exact ? (o.dataset?.fma === exact || o.value === exact) :
                 o.text.toLowerCase().includes(q) || o.dataset?.region?.toLowerCase().includes(q))))
            clear()
        }
        if (related) related.onclick = () => {
            const fma = select.selectedOptions[0]?.dataset?.fma
            if (!fma) return
            scope = options
            if (review) review.value = ''
            if (filter) filter.value = ''
            const previous = select.value
            search.value = fma
            all.hidden = false
            search.oninput()
            select.value = previous
            clear()
        }
        select.onchange = clear
        all.onclick = () => {
            scope = options
            if (review) review.value=""
            if (filter) filter.value = ""
            search.value = ''
            all.hidden = true
            search.oninput()
        }
        all.hidden = !muscle
        if (muscle) {
            search.oninput()
            if (!scope.length) output.textContent = 'Brak modelu 3D tego mięśnia. Opis znajdziesz poniżej.'
        } else clear()
        const controls = get('[data-controls]')
        let previewLabel
        if (controls?.append) {
            const label = document.createElement('label')
            const toggle = document.createElement('input')
            toggle.type = 'checkbox'
            toggle.checked = usePreview
            previewLabel = document.createElement('span')
            label.append(toggle,previewLabel)
            controls.append(label)
            toggle.onchange = () => {
                usePreview = toggle.checked
                refresh()
            }
        }
        if (controls?.append && canvas.getBoundingClientRect) {
            const label=document.createElement('label')
            measure=document.createElement('input')
            measure.type='checkbox'
            label.append(measure,' Pomiar 3D w jednostkach modelu (bez kalibracji klinicznej)')
            reading=document.createElement('output')
            reading.setAttribute?.('aria-live','polite')
            controls.append(label)
            for (const [title,action] of [['Cofnij punkt',()=>marks.pop()],['Wyczyść pomiar',()=>{marks.length=0}]]){
                const btn=document.createElement('button')
                btn.type='button'
                btn.textContent=title
                btn.onclick=()=>{action();describe();refresh()}
                controls.append(btn)
            }
            controls.append(reading)
            const statsButton=document.createElement('button')
            statsButton.type='button'
            statsButton.textContent='Zmierz pełną siatkę'
            statsOutput=document.createElement('output')
            statsButton.onclick=()=>{
                const result=calculate?.()
                if (!result) {
                    statsOutput.textContent='Pomiar niedostępny. Limit 200 000 trójkątów i miliona wierzchołków.'
                    return
                }
                const format=v=>v.toLocaleString('pl-PL',{maximumSignificantDigits:6})
                statsOutput.textContent='Pole '+format(result.area)+' j.² · '+
                    (result.volume===null?'Objętość niedostępna':'Szacowana objętość '+format(result.volume)+' j.³')+
                    ' · Składowe '+result.components+' · Nieparzyste lub niespójne krawędzie '+result.unmatched+
                    ' · Trójkąty o zerowym polu '+result.flat+
                    '. Jednostki modelu. Nie sprawdzono samoprzecięć. Bez kalibracji klinicznej.'
            }
            controls.append(statsButton,statsOutput)
            measure.onchange=()=>{describe();refresh()}
        }
        function refresh(moving = false) {
            globalThis.clearTimeout?.(settle)
            cancelAnimationFrame(frame)
            const quick = usePreview && moving === true && typeof setTimeout === 'function'
            frame = requestAnimationFrame(() => {
                if (!draw) return
                if (!marks.length) {
                    draw(yaw,pitch,zoom.value/100,null,quick && !measure?.checked)
                    return
                }
                const projected=draw(yaw,pitch,zoom.value/100,{anchors:marks.map(m=>m.anchor)})
                const ctx=canvas.getContext('2d')
                ctx.save()
                ctx.font='bold 16px sans-serif'
                ctx.textAlign='center'
                ctx.textBaseline='middle'
                projected.forEach((p,i)=>{
                    if (!p?.visible) return
                    ctx.beginPath()
                    ctx.arc(p.x,p.y,11,0,Math.PI*2)
                    ctx.fillStyle='#063957'
                    ctx.fill()
                    ctx.strokeStyle='#fff'
                    ctx.stroke()
                    ctx.fillStyle='#fff'
                    ctx.fillText('ABC'[i],p.x,p.y)
                })
                ctx.restore()
            })
            if (quick) settle = setTimeout(() => refresh(), 160)
        }
        function reset() {
            yaw = pitch = 0
            zoom.value = 100
            refresh()
        }
        button.onclick = async () => {
            clear()
            if (!select.value) return
            const id = select.value
            const url = root.dataset.url.replace('MODELID', id)
            const token = request = new AbortController()
            output.textContent = 'Wczytywanie…'
            try {
                const cached = geometry.get(id)
                let vertices, faces
                if (cached) {
                    vertices = cached.vertices
                    faces = cached.faces
                    geometry.delete(id)
                    geometry.set(id, cached)
                } else {
                    let data
                    if (globalThis.atlasModelCache) {
                        data = await globalThis.atlasModelCache.load(url, select.selectedOptions[0], token.signal)
                    } else {
                        const response = await fetch(url, {signal: token.signal})
                        if (!response.ok) throw Error()
                        data = await response.arrayBuffer()
                    }
                    if (token.signal.aborted) return
                    ;[vertices, faces] = decode(data, id)
                }
                draw = renderer(canvas, vertices, faces, null, undefined, cached?.preview)
                calculate=()=>meshStats(vertices,faces)
                locate=anchor=>surfacePoint(vertices,faces,anchor)
                if (previewLabel) {
                    const triangles = draw.previewTriangles()
                    previewLabel.parentElement.hidden = !triangles
                    previewLabel.textContent = ' Uproszczony obrót do 200% powiększenia (' +
                        triangles + ' trójkątów). Drobne struktury mogą znikać w ruchu.'
                }
                if (!cached) remember(id, vertices, faces, draw.cachedPreview())
                canvas.hidden = get('[data-controls]').hidden = false
                get('a[download]').href = url
                output.textContent = select.selectedOptions[0].text + ' · BodyParts3D · Trójkąty: ' + faces.length / 3
                reset()
            } catch {
                if (!token.signal.aborted) output.textContent = 'Nie udało się otworzyć modelu. Spróbuj ponownie.'
            }
        }
        get('[data-reset]').onclick = reset
        zoom.oninput = () => refresh(true)
        zoom.onchange = () => refresh()
        const requested = typeof location !== 'undefined' && /^#structure-(FJ[0-9]{4}M?)$/.exec(location.hash)
        if (requested) {
            const id = requested[1]
            if (scope.some(option => option.value === id)) {
                select.value = id
                clear()
                root.scrollIntoView?.()
                button.onclick()
            } else {
                select.selectedIndex = -1
                clear()
                output.textContent = 'Nie znaleziono zapisanej struktury w atlasie.'
            }
        }
        canvas.onpointerdown = e => {
            if (owner != null) return
            if (measure?.checked && draw && locate) {
                if (marks.length>=3) return
                const rect=canvas.getBoundingClientRect()
                const x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width)
                const y=Math.floor((e.clientY-rect.top)*canvas.height/rect.height)
                if (!(x>=0 && y>=0 && x<canvas.width && y<canvas.height)) return
                const anchor=draw(yaw,pitch,zoom.value/100,{pixel:y*canvas.width+x})
                const point=anchor && locate(anchor)
                if (!point) reading.textContent='Wskaż widoczną powierzchnię modelu.'
                else if (marks.some(mark=>distance3(mark.point,point)<1e-9)) reading.textContent='Wybierz inny punkt.'
                else {marks.push({anchor,point});describe()}
                refresh()
                return
            }
            canvas.setPointerCapture(e.pointerId)
            owner = e.pointerId
            last = [e.clientX, e.clientY]
        }
        canvas.onpointermove = e => {
            if (owner !== e.pointerId || !canvas.hasPointerCapture(e.pointerId) || !last) return
            yaw += (e.clientX-last[0])/80
            pitch += (e.clientY-last[1])/80
            last = [e.clientX,e.clientY]
            refresh(true)
        }
        canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
            if (owner !== e.pointerId) return
            owner = last = null
            refresh()
        }
        canvas.onkeydown = e => {
            if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
            e.preventDefault()
            yaw += 0.15*((e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))
            pitch += 0.15*((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))
            refresh(true)
        }
    }
    if (typeof window !== "undefined") window.AtlasMesh = {decode, renderer, clusterMesh, surfacePoint, distance3, triangleMetrics, surfaceVersion:1, multiAnchor:true}
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
    else init()
})()
