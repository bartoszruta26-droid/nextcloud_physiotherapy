'use strict'

// Store the front surface of each structure per pixel. Hidden parts never intercept clicks.
function layerPainter(canvas) {
    const size = canvas.width, length = size * size
    const ctx = canvas.getContext('2d')
    const frame = ctx.createImageData(size, size)
    const scene = {pixels:ctx.createImageData(size,size), depth:new Float32Array(length)}
    const hits = new Int16Array(length)
    const stacks = new Array(length)
    function paint(parts, yaw, pitch, scale, moving=false) {
        stacks.fill(null)
        hits.fill(-1)
        frame.data.fill(0)
        parts.forEach((part,index) => {
            if (part.hidden || part.group.hidden || part.alpha === 0) return
            const draw=moving && part.previewDraw || part.draw
            draw(yaw,pitch,scale)
            for (let i=0; i<length; i++) {
                const z = scene.depth[i]
                if (z === -Infinity) continue
                const pixel = {index, z, light:scene.pixels.data[i*4]/255, next:null}
                let prev = null, cur = stacks[i]
                while (cur && cur.z > z) {
                    if (parts[cur.index].alpha === 1) break
                    prev = cur
                    cur = cur.next
                }
                if (cur && cur.z > z) continue
                if (part.alpha < 1) pixel.next = cur
                if (prev) prev.next = pixel
                else stacks[i] = pixel
            }
        })
        for (let i=0; i<length; i++) {
            if (!stacks[i]) continue
            hits[i] = stacks[i].index
            let a=0, r=0, g=0, b=0
            for (let p=stacks[i]; p; p=p.next) {
                const part = parts[p.index], weight = (1-a)*part.alpha
                const color = part.group.color
                r += color[0]*weight*p.light
                g += color[1]*weight*p.light
                b += color[2]*weight*p.light
                a += weight
            }
            frame.data.set([r/a,g/a,b/a,a*255],i*4)
        }
        ctx.putImageData(frame,0,0)
    }
    function hit(offset,parts,through) {
        if (!through) return hits[offset]
        for (let p=stacks[offset]; p; p=p.next) {
            const part=parts[p.index]
            if (part && !part.hidden && !part.group.hidden && part.alpha===1) return p.index
        }
        return -1
    }
    return {scene,paint,hits,hit}
}

window.AtlasLayers = function(root,decode,renderer,connectPlan) {
    const box = document.querySelector('#bp-layers')
    if (!box) return
    const get = selector => box.querySelector(selector)
    const canvas = get('canvas'), picker = get('select'), status = get('output')
    const source = root.querySelector('select')
    const options = new Map(Array.from(source.options,o=>[o.value,o]))
    const groups = [
        ['Kostno-stawowy',[255,229,182]], ['Mięśniowy',[246,121,99]],
        ['Krwionośny',[247,69,124]], ['Limfatyczny',[91,224,158]],
        ['Nerwowy',[255,220,72]], ['Pokarmowy',[183,149,255]],
        ['Oddechowy',[98,196,255]], ['Moczowy',[238,174,88]],
        ['Rozrodczy',[225,146,197]], ['Dokrewny',[181,212,90]],
        ['Narządy zmysłów',[145,182,242]], ['Powłokowy',[213,171,140]],
        ['Pozostałe',[170,210,239]]
    ].map(([label,color])=>({label,color,hidden:false}))
    const preset = {
        FJ1452:[1,'Mięsień skośny zewnętrzny brzucha','Abdominal external oblique muscle'],
        FJ1452M:[1,'Mięsień skośny zewnętrzny brzucha','Abdominal external oblique muscle'],
        FJ2561:[3,'Śledziona','Spleen'], FJ2564:[5,'Żołądek','Stomach'],
        FJ3145:[5,'Nerka','Kidney'], FJ3147:[5,'Nerka','Kidney'],
        FJ3427:[2,'Aorta','Descending aorta'], FJ3441:[2,'Żyła główna dolna','Inferior vena cava'],
        FJ4426:[4,'Rdzeń kręgowy','Spinal cord']
    }
    for (const id of ['FJ3225','FJ3226','FJ3227','FJ3236','FJ3330','FJ3331','FJ3332','FJ3348']) {
        preset[id] = [0,'Żebro','Rib']
    }
    // Only compare known candidates, and verify both arrays before sharing storage.
    const pairedMeshes=new Map()
    function shareMesh(id,option,mesh) {
        const twin=option.dataset.twin
        if (!twin) return mesh
        const other=pairedMeshes.get(twin)
        if (other && mesh.every((a,k)=>{
            const b=other[k]
            if (a.constructor!==b.constructor || a.byteLength!==b.byteLength) return false
            const bytes=new Uint8Array(b.buffer,b.byteOffset,b.byteLength)
            return new Uint8Array(a.buffer,a.byteOffset,a.byteLength).every((v,i)=>v===bytes[i])
        })) return other
        pairedMeshes.set(id,mesh)
        return mesh
    }
    const motionControl=get('[data-motion-lod]')
    const constrained=(globalThis.navigator?.deviceMemory||8)<=4 || (globalThis.navigator?.hardwareConcurrency||8)<=4
    const previewBudget=(constrained?12:32)*1024*1024
    const pending=[], queued=new WeakSet()
    let worker=null, previewBytes=0, failed=false
    function stopPreviews(){
        worker?.terminate()
        worker=null
        pending.length=0
        previewBytes=0
    }
    function prepare(){
        if(worker || failed || !pending.length || !motionControl?.checked)return
        const url=motionControl.dataset.worker
        if(!url || typeof Worker==='undefined')return
        try{
            const active=worker=new Worker(url)
            const next=()=>{
                if(active!==worker)return
                if(!pending.length || !motionControl.checked || previewBudget-previewBytes<4096){
                    active.terminate()
                    worker=null
                    return
                }
                const part=pending.shift()
                active.onmessage=({data})=>{
                    if(active!==worker)return
                    if(data){
                        previewBytes+=data[0].byteLength+data[1].byteLength
                        part.preview=data
                    }
                    next()
                }
                active.postMessage({mesh:part.mesh,cells:constrained?32:56,limit:previewBudget-previewBytes})
            }
            active.onerror=()=>{
                if(worker!==active)return
                failed=true
                stopPreviews()
            }
            next()
        }catch{
            failed=true
            stopPreviews()
        }
    }
    const parts = [], painter = layerPainter(canvas)
    let yaw=0, pitch=0, frame, start, controller
    let gpu
    try { gpu=window.atlasGPU?.(canvas,constrained?48:128) } catch { gpu=null }
    const args=()=>[parts,painter.scene,yaw,pitch,get('[data-scale]').value/100]
    const accelerated=()=>gpu && parts.length
    let moving=false
    const lodStatus=get('[data-lod-status]')
    function paint() {
        if(typeof document!=='undefined' && document.hidden)return
        if(lodStatus){
            let full=0, shown=0
            for(const p of parts){
                if(p.hidden || p.group.hidden || p.alpha===0)continue
                full+=p.mesh[1].length/3
                shown+=((moving && p.preview)||p.mesh)[1].length/3
            }
            lodStatus.textContent=!full?'':shown<full
                ? 'Podgląd ruchu · '+shown+' z '+full+' trójkątów'
                : 'Pełna geometria · '+full+' trójkątów'
            if(full && motionControl?.checked && (failed || typeof Worker==='undefined' || !motionControl.dataset.worker)){
                lodStatus.textContent+=' · Generowanie podglądów niedostępne'
            }
        }
        if (accelerated()) {
            try {
                gpu.draw(...args(),false,false,undefined,undefined,moving)
                const stats=gpu.usage?.()
                get('[data-engine]').textContent=stats
                    ? 'WebGL 2 · bufory geometrii '+(stats.used/1048576).toFixed(1)+' / '+stats.budget/1048576+' MiB · usunięcia '+stats.evictions
                        +(stats.candidatesInView!=null?' · po filtrze BVH '+stats.candidatesInView+'/'+parts.length:'')
                    : 'WebGL 2'
                return
            } catch { gpu.clear(); gpu=null }
        }
        get('[data-engine]').textContent=parts.length?'CPU':''
        for(const p of parts){
            if(p.hidden || p.group.hidden || p.alpha===0)continue
            if(moving && p.preview){
                if(!p.previewDraw)p.previewDraw=renderer(canvas,...p.preview,painter.scene)
            }else if(!p.draw)p.draw=renderer(canvas,...p.mesh,painter.scene)
        }
        painter.paint(parts,yaw,pitch,get('[data-scale]').value/100,moving)
    }
    const redraw = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(paint)
    }
    // Retain CPU geometry so returning to the tab needs no new downloads.
    if(typeof document!=='undefined' && document.addEventListener){
        document.addEventListener('visibilitychange',()=>{
            if(document.hidden){
                clearTimeout(settleTimer)
                moving=false
                start=null
                cancelAnimationFrame(frame)
                gpu?.clear()
            }else if(parts.length)redraw()
        })
    }
    let settleTimer
    function settle(){
        clearTimeout(settleTimer)
        if(!moving)return
        moving=false
        cancelAnimationFrame(frame)
        paint()
    }
    function motion(){
        moving=Boolean(motionControl?.checked)
        clearTimeout(settleTimer)
        if(moving)settleTimer=setTimeout(settle,160)
        redraw()
    }
    function queuePreviews(){
        if(!motionControl?.checked || failed || typeof Worker==='undefined')return
        for(const part of parts){
            if(queued.has(part) || part.mesh[1].length<12000)continue
            queued.add(part)
            pending.push(part)
        }
        prepare()
    }
    if(motionControl)motionControl.onchange=()=>{
        settle()
        queuePreviews()
        redraw()
    }
    function fit() {
        const {scene} = painter
        scene.min = [Infinity,Infinity,Infinity]
        scene.max = [-Infinity,-Infinity,-Infinity]
        for (const part of parts) {
            if (!part.bounds) {
                const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity]
                part.mesh[0].forEach((value,i)=>{
                    const axis=i%3
                    min[axis]=Math.min(min[axis],value)
                    max[axis]=Math.max(max[axis],value)
                })
                part.bounds={min,max}
            }
            for (let i=0;i<3;i++) {
                scene.min[i]=Math.min(scene.min[i],part.bounds.min[i])
                scene.max[i]=Math.max(scene.max[i],part.bounds.max[i])
            }
            part.previewDraw=null
            part.draw=null
        }
        redraw()
    }
    const marked=new Set()
    const history=[]
    const undo=get('[data-layer-undo]')
    let activeSlider=null
    function remember(slider=null) {
        if (!parts.length || (slider && slider===activeSlider)) return
        activeSlider=slider
        // Store only visibility, never geometry. Negative values encode hidden parts.
        const state=new Float64Array(parts.length)
        for (let i=0;i<parts.length;i++) {
            const p=parts[i]
            state[i]=p.hidden ? -p.alpha : p.alpha
        }
        if (history.length>=20) history.shift()
        history.push({state,hidden:groups.map(g=>g.hidden)})
        undo.disabled=false
    }
    for (const selector of ['[data-alpha]','[data-mark-alpha]']) {
        get(selector).onchange=()=>{ activeSlider=null }
    }
    undo.onclick=()=>{
        const snapshot=history.pop()
        if (!snapshot) return
        activeSlider=null
        snapshot.state.forEach((value,i)=>{
            parts[i].hidden=value<0 || Object.is(value,-0)
            parts[i].alpha=Math.abs(value)
        })
        groups.forEach((g,i)=>{
            g.hidden=snapshot.hidden[i]
            g.check.checked=!g.hidden
        })
        undo.disabled=!history.length
        describe()
        redraw()
    }
    get('[data-mark-system]').onclick=()=>{
        const selected=parts[picker.selectedIndex]
        if (!selected) return
        for (const p of parts) {
            if (p.group!==selected.group || marked.has(p)) continue
            marked.add(p)
            p.choice.text='✓ '+p.option.text
        }
        syncPlanSelection()
        describe()
    }
    const planModels=Object.entries(JSON.parse(root.dataset.planModels || '{}'))
        .map(([key,list])=>[key,list.split(',')])
    const meshSearch = get('[data-mesh-link]')?.dataset?.base ? get('[data-mesh-search]') : null
    if (meshSearch) meshSearch.onchange = syncPlanSelection
    function syncPlanSelection() {
        const ids=new Set(), models=new Set(), linked=new Set(), keys=[]
        for (const p of marked) {
            models.add(p.id)
            if (p.option.dataset.muscle) {
                ids.add(p.option.dataset.muscle)
                linked.add(p.id)
            }
        }
        for (const [key,list] of planModels) {
            if (!list.every(id=>models.has(id))) continue
            keys.push(key)
            for (const id of list) linked.add(id)
        }
        connectPlan(get('[data-mark-plan]'),[...ids].join(','),undefined,keys.join(','))
        if (meshSearch) {
            const link = get('[data-mesh-link]')
            const href = atlasExerciseSearch(link.dataset.base, location.origin, ids, keys,
                get('[data-mesh-muscles]').value, get('[data-mesh-structures]').value)
            meshSearch.hidden = !marked.size
            link.hidden = !href
            if (href) link.href = href
            else link.removeAttribute('href')
            const issues = get('[data-mesh-issues]')
            const name = id => options.get(id)?.text || id
            const messages = []
            for (const id of models) {
                if (!linked.has(id)) messages.push('Poza filtrem · '+name(id))
            }
            for (const {key, missing} of atlasPartialTargets(models, planModels)) {
                messages.push(key+' · brakuje: '+missing.map(name).join(', '))
            }
            issues.replaceChildren(...messages.map(message => {
                const item = document.createElement('li')
                item.textContent = message
                return item
            }))
            get('[data-mesh-audit]').hidden = !messages.length
            get('[data-mesh-status]').textContent = !href
                ? 'Brak filtrów do wyszukania.'
                : 'Liczba modeli uwzględnionych w wyszukiwaniu: '+linked.size+' z '+models.size
        }
        get('[data-mark-summary]').textContent=marked.size
            ? 'Mięśnie w filtrze: '+ids.size+' · Pozostałe filtry: '+keys.length+' · Struktury bez powiązania: '+(marked.size-linked.size) : ''
    }
    function mark(part) {
        if (!part) return
        if (marked.has(part)) marked.delete(part)
        else marked.add(part)
        syncPlanSelection()
        part.choice.text=(marked.has(part)?'✓ ':'')+part.option.text
        describe()
    }
    function unmark() {
        for (const p of marked) p.choice.text=p.option.text
        marked.clear()
        syncPlanSelection()
        describe()
    }
    get('[data-mark]').onclick=()=>mark(parts[picker.selectedIndex])
    get('[data-unmark]').onclick=unmark
    function applyMarked(action,alpha=1) {
        if (!marked.size) return
        remember(action==='opacity' ? 'marked' : null)
        if (action==='solo') {
            for (const p of parts) p.hidden=!marked.has(p)
        }
        for (const p of marked) {
            p.hidden=action==='hide'
            if (p.hidden) continue
            p.alpha=alpha
            p.group.hidden=false
            p.group.check.checked=true
        }
        describe()
        redraw()
    }
    for (const action of ['solo','hide','show']) {
        get('[data-mark-'+action+']').onclick=()=>applyMarked(action)
    }
    get('[data-mark-alpha]').oninput=e=>applyMarked('opacity',1-e.target.value/100)
    function describe() {
        const part = parts[picker.selectedIndex]
        get('[data-edit]').disabled = !part
        get('[data-mark]').textContent=marked.has(part)?'Usuń z wyboru':'Dodaj do wyboru'
        get('[data-mark-count]').textContent='Zaznaczono: '+marked.size
        get('[data-mark-actions]').disabled=!marked.size
        if (marked.size) {
            const alpha=marked.values().next().value.alpha
            let mixed=false
            for (const p of marked) if (p.alpha!==alpha) {mixed=true; break}
            const percent=Math.round(100*(1-alpha))
            get('[data-mark-alpha]').value=percent
            get('[data-mark-percent]').textContent=mixed?'Różne wartości':percent+'%'
        } else get('[data-mark-percent]').textContent=''
        connectPlan(get('[data-plan-muscle]'), part?.option.dataset.muscle, part?.option)
        if (!part) return
        get('[data-alpha]').value = Math.round(100*(1-part.alpha))
        get('[data-percent]').textContent = get('[data-alpha]').value+'%'
        get('[data-hide]').textContent = part.hidden || part.group.hidden || part.alpha===0 ? 'Przywróć' : 'Ukryj'
        const slug = part.option.dataset.muscle
        const title = part.option.dataset.polish
        const [,pl,en] = preset[part.id] || (slug && title ? [1,title,slug.replaceAll('-',' ')+' muscle'] : [])
        const name = part.option.text.split(' · ')[1]
        get('[data-about]').textContent = [part.group.label,pl,name,part.id,part.group.hidden?'Układ ukryty':''].filter(Boolean).join(' · ')
        for (const lang of ['pl','en']) {
            const link = get('[data-'+lang+']')
            const title = lang==='pl' ? pl : en
            const query = part.option.dataset.muscle?.replaceAll('-',' ') || name.replace(/\b(left|right)\b/ig,'').trim()
            link.href = 'https://'+lang+'.wikipedia.org/'+(title?'wiki/'+encodeURIComponent((title[0].toUpperCase()+title.slice(1)).replaceAll(' ','_')):'w/index.php?search='+encodeURIComponent(query))
            link.textContent = (title?'Wikipedia ':'Szukaj w Wikipedii ')+lang.toUpperCase()
        }
    }
    for (const group of groups) {
        const label=document.createElement('label'), check=document.createElement('input')
        check.type='checkbox'
        check.checked=true
        check.disabled=true
        check.onchange=()=>{ remember(); group.hidden=!check.checked; describe(); redraw() }
        group.check=check
        label.append(check,group.label)
        get('[data-groups]').append(label)
    }
    function clear() {
        clearTimeout(settleTimer)
        moving=false
        stopPreviews()
        controller?.abort()
        get('[data-stop]').disabled=true
        get('[data-stop]').onclick=null
        gpu?.clear()
        get('[data-through]').checked=false
        marked.clear()
        syncPlanSelection()
        get('[data-multi]').checked=false
        history.length=0
        activeSlider=null
        undo.disabled=true
        pairedMeshes.clear()
        parts.length=0
        picker.replaceChildren()
        for (const group of groups) {
            group.check.disabled=true
            group.check.checked=true
            group.hidden=false
        }
        get('[data-about]').textContent=''
        get('[data-percent]').textContent=''
        for (const link of box.querySelectorAll('a')) link.removeAttribute('href')
        status.textContent=''
        describe()
        redraw()
    }
    async function load(ids) {
        controller?.abort()
        const current = controller = new AbortController()
        const errors=[], staged=[]
        const stop=get('[data-stop]')
        stop.disabled=false
        function publish() {
            if (!staged.length) return
            const selected=picker.selectedIndex
            for (const part of staged) {
                part.group.check.disabled=false
                parts.push(part)
                part.choice=new Option(part.option.text,part.id)
                picker.add(part.choice)
            }
            queuePreviews()
            staged.length=0
            picker.selectedIndex=queue.length>12 && selected>=0 ? selected : parts.length-1
            describe()
            fit()
        }
        stop.onclick=()=>{
            current.abort()
            stop.onclick=null
            stop.disabled=true
            publish()
            status.textContent='Zatrzymano · w scenie '+parts.length+' struktur.'
        }
        const pending = new Map()
        async function fetchPart(id) {
            const url=root.dataset.url.replace('MODELID',id)
            if(globalThis.atlasModelCache)return globalThis.atlasModelCache.load(url,options.get(id),current.signal)
            const response=await fetch(url,{signal:current.signal})
            if (!response.ok) throw Error()
            return response.arrayBuffer()
        }
        const loaded=new Set(parts.map(p=>p.id))
        const queue=[...new Set(ids)].filter(id=>options.has(id) && !loaded.has(id))
        for (const [i,id] of queue.entries()) {
            if (current.signal.aborted) return
            for (const next of queue.slice(i,i+4)) {
                if (!pending.has(next)) pending.set(next,fetchPart(next).catch(()=>null))
            }
            const option=options.get(id)
            status.textContent='Wczytywanie '+(i+1)+'/'+queue.length+' · '+id
            try {
                const data=await pending.get(id)
                pending.delete(id)
                if (!data) throw Error()
                if (current.signal.aborted) return
                const [points,faces]=decode(data,id)
                // Detach packed views so a single GLB member never retains the entire pack.
                const mesh=[new Float32Array(points),points.length/3<=65536 ? new Uint16Array(faces) : new Uint32Array(faces)]
                const group = groups.find(g=>g.label===option.dataset.system) ?? groups[groups.length-1]
                staged.push({id,mesh:shareMesh(id,option,mesh),option,group,hidden:false,alpha:1})
                if (gpu && staged.length===128) publish()
            } catch {
                if (current.signal.aborted) return
                errors.push(id)
            }
        }
        if (current.signal.aborted) return
        stop.disabled=true
        stop.onclick=null
        publish()
        status.textContent='Struktury: '+parts.length+(errors.length?' · Błąd pobierania: '+errors.join(', '):'')
    }
    get('[data-body]').onclick=()=>load([...options.keys()])
    get('[data-system-add]').onclick=()=>{
        const system=root.querySelector('[data-system-filter]').value
        if (!system) {
            status.textContent='Najpierw wybierz układ anatomiczny.'
            return
        }
        return load([...options].filter(([,o])=>o.dataset.system===system).map(([id])=>id))
    }
    get('[data-trunk]').onclick=()=>{ clear(); load(Object.keys(preset)) }
    get('[data-skeleton]').onclick=()=>{
        clear()
        const seen=new Set()
        const skeleton=[]
        for (const [id,o] of options) {
            if (o.dataset.system!=='Kostno-stawowy') continue
            const name=o.text.split(' · ')[1].toLowerCase()
            if (seen.has(name) || /bony part of|ligament|membrane/.test(name)) continue
            seen.add(name)
            skeleton.push(id)
        }
        return load(skeleton)
    }
    get('[data-compare]').onclick=()=>{
        const name=source.selectedOptions[0]?.dataset.sourceName
        const ids=[]
        const selected=source.selectedOptions[0]
        const byMesh=root.querySelector('[data-review]')?.value==='mesh'
        if (name) for (const o of source.options) {
            if (byMesh ? o===selected || o.value===selected.dataset.twin : o.dataset.sourceName===name) ids.push(o.value)
        }
        if (ids.length<2) {
            status.textContent='W wynikach brakuje drugiego pasującego modelu. Sprawdź filtry.'
            return
        }
        return load(ids)
    }
    get('[data-batch]').onclick=()=>{
        const loaded=new Set(parts.map(p=>p.id))
        const ids=[]
        for (const o of source.options) {
            if (!loaded.has(o.value)) ids.push(o.value)
            if (ids.length===12) break
        }
        if (ids.length) return load(ids.slice(0,12))
        else status.textContent='Brak kolejnych wyników.'
    }
    get('[data-add]').onclick=()=>{
        if (!source.value) return
        const index=parts.findIndex(p=>p.id===source.value)
        if (index<0) return load([source.value])
        picker.selectedIndex=index
        describe()
    }
    get('[data-empty]').onclick=clear
    get('[data-restore]').onclick=()=>{
        remember()
        for (const p of parts) { p.hidden=false; p.alpha=1; p.group.hidden=false; p.group.check.checked=true }
        describe()
        redraw()
    }
    picker.onchange=describe
    get('[data-alpha]').oninput=e=>{
        const p=parts[picker.selectedIndex]
        if (!p) return
        remember(p)
        p.group.hidden=false
        p.group.check.checked=true
        p.alpha=1-e.target.value/100
        p.hidden=false
        describe()
        redraw()
    }
    function isolate(system) {
        const selected=parts[picker.selectedIndex]
        if (!selected) return
        remember()
        for (const p of parts) {
            p.hidden=!system && p!==selected
            if (system ? p.group===selected.group : p===selected) p.alpha=1
            p.group.hidden=system && p.group!==selected.group
            p.group.check.checked=!p.group.hidden
        }
        describe()
        redraw()
    }
    get('[data-group-alpha]').onclick=()=>{
        const selected=parts[picker.selectedIndex]
        if (!selected) return
        remember()
        for (const p of parts) if (p.group===selected.group) p.alpha=selected.alpha
        describe()
        redraw()
    }
    get('[data-solo]').onclick=()=>isolate(false)
    get('[data-solo-system]').onclick=()=>isolate(true)
    get('[data-hide]').onclick=()=>{
        const p=parts[picker.selectedIndex]
        if (!p) return
        remember()
        if (p.hidden || p.group.hidden || p.alpha===0) {
            p.group.hidden=false
            p.group.check.checked=true
            if (p.alpha===0) p.alpha=1
            p.hidden=false
        }
        else p.hidden=!p.hidden
        describe()
        redraw()
    }
    get('[data-scale]').oninput=motion
    get('[data-home]').onclick=()=>{yaw=pitch=0; get('[data-scale]').value=100; redraw()}
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId)
        start={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
    }
    canvas.onpointermove=e=>{
        if (!start || !canvas.hasPointerCapture(e.pointerId)) return
        const dx=e.clientX-start.x, dy=e.clientY-start.y
        if (Math.hypot(dx,dy)<5 && !start.moved) return
        start.moved=true
        yaw=start.yaw+dx/85
        pitch=start.pitch+dy/85
        motion()
    }
    canvas.onpointercancel=()=>{start=null;settle()}
    canvas.onlostpointercapture=()=>{start=null;settle()}
    // The fragment selects only local catalogue IDs. Opening a link never starts a bulk download.
    if (typeof location !== 'undefined' && /^#(muscles|structures|joints)=/.test(location.hash)) {
        const joints=location.hash.startsWith('#joints=')
        const direct=joints || location.hash.startsWith('#structures=')
        const selection = joints ? atlasJointSelection(location.hash,options,planModels) : direct ? atlasStructureSelection(location.hash,options) : atlasMuscleSelection(location.hash, options)
        box.open=true
        const summary=document.createElement('p')
        summary.textContent='Powiązane modele: '+selection.ids.length+
            (selection.missing.length?' · Brak modelu: '+selection.missing.join(', '):'')
        const show=document.createElement('button')
        show.type='button'
        show.textContent=direct?'Dodaj struktury do sceny':'Dodaj zaznaczone mięśnie do sceny'
        if(joints)summary.textContent+=' · Widok kostny okolicy. Nie określa miejsca urazu.'
        show.disabled=!selection.ids.length || (joints && selection.missing.length>0)
        show.onclick=()=>load(selection.ids)
        status.before(summary,show)
        box.scrollIntoView?.()
    }
    canvas.onpointerup=e=>{
        settle()
        if (!start || start.moved) {start=null;return}
        start=null
        const rect=canvas.getBoundingClientRect()
        const x=Math.floor((e.clientX-rect.left)*canvas.width/rect.width)
        const y=Math.floor((e.clientY-rect.top)*canvas.height/rect.height)
        if (x<0 || x>=canvas.width || y<0 || y>=canvas.height) return
        const through=Boolean(e.shiftKey || get('[data-through]').checked)
        let index
        if (accelerated()) {
            try { index=gpu.hit(x,y,through,...args()) }
            catch { gpu.clear(); gpu=null; paint() }
        }
        if (index===undefined) index=painter.hit(y*canvas.width+x,parts,through)
        if (parts[index]) {
            picker.selectedIndex=index
            if (get('[data-multi]').checked || e.ctrlKey || e.metaKey) mark(parts[index])
            else describe()
        }
    }
    canvas.onkeydown=e=>{
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return
        e.preventDefault()
        yaw+=0.15*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
        pitch+=0.15*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
        redraw()
    }
}

function atlasMuscleSelection(hash, options) {
    const wanted=new Set(hash.slice('#muscles='.length).split(',').filter(id=>
        id.length<=100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)))
    const ids=[], found=new Set()
    for (const [id,option] of options) {
        const slug=option.dataset.muscle
        if (!wanted.has(slug)) continue
        ids.push(id)
        found.add(slug)
    }
    return {ids,missing:[...wanted].filter(id=>!found.has(id))}
}

function atlasStructureSelection(hash, options) {
    const ids=[],missing=[]
    for (const id of new Set(hash.slice('#structures='.length).split(','))) {
        if (!/^FJ[0-9]{4}M?$/.test(id)) continue
        if (options.has(id)) ids.push(id)
        else missing.push(id)
    }
    return {ids,missing}
}

// Resolve only complete, locally defined joint sets. Never load a partial side.
function atlasJointSelection(hash,options,planModels) {
    const invalid={ids:[],missing:['nieznany zestaw stawowy']}
    if(hash.length>256 || !hash.startsWith('#joints='))return invalid
    const keys=hash.slice(8).split(',')
    if(keys.length>4)return invalid
    const catalogue=new Map(planModels)
    const ids=new Set()
    for(const key of keys){
        const list=catalogue.get(key)
        if(!list?.length || !list.every(id=>/^FJ[0-9]{4}M?$/.test(id)))return invalid
        for(const id of list)ids.add(id)
    }
    const missing=[...ids].filter(id=>!options.has(id))
    return {ids:missing.length?[]:[...ids],missing}
}

function atlasExerciseSearch(base, origin, muscles, structures, muscleMode, structureMode) {
    if (!base || (!muscles.size && !structures.length)) return null
    let url
    try { url = new URL(base, origin) } catch { return null }
    if (url.origin !== origin || !/^https?:$/.test(url.protocol)) return null
    url.hash = ''
    const params = url.searchParams
    for (const key of [...params.keys()]) {
        if (/^(muscle|structure|selectedMuscles|extraStructures|offset)(\[|$)/.test(key)) params.delete(key)
    }
    params.set('matchMode',muscleMode === 'all' ? 'all' : 'any')
    params.set('structureMode',structureMode === 'any' ? 'any' : 'all')
    for (const id of muscles) params.append('selectedMuscles[]',id)
    for (const key of new Set(structures)) params.append('extraStructures[]',key)
    return url.href
}

function atlasPartialTargets(models, catalogue) {
    const partial = []
    for (const [key, list] of catalogue) {
        const missing = list.filter(id => !models.has(id))
        if (missing.length && missing.length < list.length) partial.push({key, missing})
    }
    return partial
}
