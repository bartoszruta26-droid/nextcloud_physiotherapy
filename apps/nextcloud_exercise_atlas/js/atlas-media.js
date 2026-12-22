(() => {
    'use strict'
    function mediaSummary(items) {
        const counts = new Map()
        for (const item of items) {
            const ext = item.name.toLowerCase().split('.').pop()
            const group = /^(jpg|jpeg|webp|png|gif|svg|avif)$/.test(ext) ? 'Obrazy' :
                /^(mp4|webm|mov|mkv)$/.test(ext) ? 'Filmy' :
                /^(mp3|wav|flac|ogg|m4a)$/.test(ext) ? 'Audio' :
                /^(vtt|srt)$/.test(ext) ? 'Napisy' :
                /^(glb|gltf|obj|stl)$/.test(ext) ? 'Modele 3D' : 'Inne'
            counts.set(group,(counts.get(group)||0)+1)
        }
        return ['Obrazy','Filmy','Audio','Napisy','Modele 3D','Inne']
            .map(group=>group+' '+(counts.get(group)||0)).join(' · ')
    }
    async function audit(id, signal) {
        const files = new Map()
        let after = 0, setVersion = 'latest', partial = false
        for (let index=0; index<40; index++) {
            const response = await fetch(OC.generateUrl('/apps/nextcloud_exercise_atlas/api/v1/media'), {
                method:'POST', credentials:'same-origin', cache:'no-store', redirect:'error', signal,
                headers:{'Content-Type':'application/json',requesttoken:OC.requestToken},
                body:JSON.stringify({id,after,setVersion})
            })
            if (!response.ok) throw Error()
            const page = await response.json()
            if (page.restart !== false || !/^[a-f0-9]{64}$/.test(page.setVersion) ||
                (after && page.setVersion!==setVersion) || !Array.isArray(page.items) ||
                typeof page.partial!=='boolean') throw Error()
            setVersion=page.setVersion
            partial ||= page.partial
            for (const item of page.items) {
                if (!/^[1-9][0-9]*$/.test(item.fileId) || typeof item.name!=='string') throw Error()
                files.set(String(item.fileId),item)
            }
            if (page.next===null) return {files,partial,setVersion}
            if (!Number.isSafeInteger(page.next)||page.next<=after) throw Error()
            after=page.next
        }
        return {files,partial:true}
    }
    async function registerFiles(files, signal, progress) {
        const ids = [...files.keys()]
        const counts = {added:0, unchanged:0, changed:0, unavailable:0}
        for (let offset=0; offset<ids.length; offset+=50) {
            if (signal.aborted) throw Error()
            const batch = ids.slice(offset,offset+50)
            const response = await fetch(OC.generateUrl('/apps/nextcloud_physiotherapy/api/v1/files/registry'), {
                method:'POST', mode:'same-origin', cache:'no-store', redirect:'error', signal,
                headers:{'Content-Type':'application/json',requesttoken:OC.requestToken},
                body:JSON.stringify({module:'exercise',operation:'include',ids:batch})
            })
            if (!response.ok) throw Error()
            const data = await response.json()
            if (data.apiVersion!==1 || !Array.isArray(data.items) || data.items.length!==batch.length) throw Error()
            const expected = new Set(batch)
            for (const item of data.items) {
                if (!expected.delete(item.id) || !Object.prototype.hasOwnProperty.call(counts,item.status)) throw Error()
                counts[item.status]++
            }
            progress(offset+batch.length,ids.length)
        }
        return counts
    }
    const pending = new WeakMap()
    function offerImport(output,source,id,version,original,reviewButton) {
        const size=original.size
        const button=document.createElement('button')
        button.type='button'
        const caption='Dodaj zestaw do mojego rejestru ('+size+')'
        button.textContent=caption
        const status=document.createElement('span')
        status.setAttribute('role','status')
        output.append(' ',button,status)
        let active
        button.onclick=async()=>{
            if (active) { active.abort(); return }
            if (source.value!==id) return
            active=new AbortController()
            reviewButton.disabled=true
            button.textContent='Przerwij dodawanie'
            status.textContent=' Ponowne sprawdzanie zestawu…'
            let saving=false
            try {
                const current=await audit(id,active.signal)
                if (active.signal.aborted || source.value!==id || !button.isConnected ||
                    current.partial || current.setVersion!==version || current.files.size!==size ||
                    [...original.keys()].some(key=>!current.files.has(key))) throw Error()
                saving=true
                const counts=await registerFiles(current.files,active.signal,(done,total)=>{
                    if (source.value!==id || !button.isConnected) throw Error()
                    status.textContent=' Potwierdzono '+done+' z '+total
                })
                status.textContent=' Dodano: '+counts.added+' · bez zmian: '+counts.unchanged+
                    ' · zmiany do sprawdzenia: '+counts.changed+' · niedostępne: '+counts.unavailable
            } catch {
                status.textContent=saving?
                    ' Nie potwierdzono całości. Część wpisów mogła zostać zapisana. Sprawdź dostęp do Physiotherapy i ponów.':
                    ' Przerwano przed zapisem. Sprawdź zestaw ponownie.'
            } finally {
                active=null
                reviewButton.disabled=false
                button.textContent=caption
            }
        }
    }
    async function review(control) {
        const previous=pending.get(control)
        if (previous) { previous.abort(); return }
        const panel=control.parentElement
        const source=panel.querySelector('button[data-nextcloud_exercise_atlas-media]')
        const output=panel.querySelector('[data-media-summary]')
        const id=source.value, controller=new AbortController()
        pending.set(control,controller)
        control.textContent='Anuluj przegląd'
        output.textContent='Sprawdzanie zatwierdzonych materiałów…'
        try {
            const {files,partial,setVersion}=await audit(id,controller.signal)
            if (controller.signal.aborted || source.value!==id) throw Error()
            output.textContent=(partial?'Wynik niepełny. ':'')+'Dostępne pliki według rozszerzenia · '+
                files.size+' · '+mediaSummary(files.values())+
                (partial?' · Część plików lub stron niedostępna.':'')
            if (!partial && files.size && output.append) offerImport(output,source,id,setVersion,files,control)
        } catch {
            output.textContent=controller.signal.aborted?'Anulowano przegląd.':'Nie można potwierdzić zawartości biblioteki. Ponów przegląd.'
        } finally {
            pending.delete(control)
            control.textContent='Sprawdź zestaw materiałów'
        }
    }
    document.addEventListener('click', async event => {
        if (event.target.hasAttribute?.('data-exercise-audit')) return review(event.target)
        const button = event.target.closest('button[data-nextcloud_exercise_atlas-media]')
        if (!button || button.disabled) return
        button.disabled = true
        const panel = button.parentElement
        const status = panel.querySelector('[role=status]')
        status.textContent = 'Pobieranie materiałów…'
        const list = panel.querySelector('ul')
        const id = button.value
        const reset = () => {
            list.replaceChildren()
            button.dataset.after = '0'
            button.dataset.version = 'latest'
            button.dataset.partial = '0'
            button.dataset.mediaId = id
            button.textContent = 'Odśwież materiały'
        }
        if (!Number(button.dataset.after) || button.dataset.mediaId !== id) reset()
        try {
            for (let attempt = 0; attempt < 2; attempt++) {
                const after = Number(button.dataset.after)
                const setVersion = button.dataset.version
                const response = await fetch(OC.generateUrl('/apps/nextcloud_exercise_atlas/api/v1/media'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', requesttoken: OC.requestToken },
                    body: JSON.stringify({ id, after, setVersion }),
                })
                if (!response.ok) {
                    reset()
                    status.textContent = response.status === 503 ? 'Biblioteka nie jest skonfigurowana.' :
                        response.status === 403 ? 'Brak dostępu do biblioteki.' : 'Biblioteka chwilowo niedostępna.'
                    return
                }
                const page = await response.json()
                if (button.value !== id) {
                    reset()
                    status.textContent = 'Zmieniono wybór. Odśwież materiały.'
                    return
                }
                if (page.restart === true || (after && page.setVersion !== setVersion)) {
                    reset()
                    status.textContent = attempt ? 'Katalog nadal się zmienia. Spróbuj ponownie.' : 'Aktualizowanie katalogu…'
                    continue
                }
                if (page.restart !== false || !/^[a-f0-9]{64}$/.test(page.setVersion)
                    || (page.next !== null && (!Number.isSafeInteger(page.next) || page.next <= after))) {
                    throw new Error('Invalid catalog page')
                }
                for (const item of page.items) {
                    if (!/^[1-9][0-9]*$/.test(item.fileId)) continue
                    const link = document.createElement('a')
                    link.href = OC.generateUrl('/f/' + item.fileId)
                    link.textContent = item.name
                    const row = document.createElement('li')
                    row.append(link, ' — ' + item.author + ' · ' + item.license)
                    list.append(row)
                }
                button.dataset.version = page.setVersion
                button.dataset.after = String(page.next || 0)
                if (page.partial) button.dataset.partial = '1'
                button.textContent = page.next === null ? 'Odśwież materiały' : 'Pokaż kolejne materiały'
                status.textContent = button.dataset.partial === '1' ? 'Część materiałów jest niedostępna.' :
                    panel.querySelector('li') ? '' : page.next === null ?
                        'Brak dostępnych zatwierdzonych materiałów.' : 'Sprawdź kolejną stronę.'
                return
            }
        } catch {
            reset()
            status.textContent = 'Nie udało się pobrać materiałów.'
        } finally {
            button.disabled = false
        }
    })
})()
