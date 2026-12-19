'use strict'
;(() => {
    const budget = 64 * 1024 * 1024
    let database
    function open() {
        if (database) return database
        database = new Promise((resolve, reject) => {
            const request = indexedDB.open('nextcloud-anatomy-mesh-v1', 1)
            request.onupgradeneeded = () => {
                request.result.createObjectStore('geometry')
                request.result.createObjectStore('usage')
            }
            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
                const db = request.result
                db.onversionchange = () => { db.close(); database = null }
                db.onclose = () => { database = null }
                resolve(db)
            }
        }).catch(error => { database = null; throw error })
        return database
    }

    async function transaction(mode, operation) {
        const db = await open()
        return new Promise((resolve, reject) => {
            const tx = db.transaction(['geometry', 'usage'], mode)
            let result
            tx.oncomplete = () => resolve(result)
            tx.onabort = () => reject(tx.error || Error('IndexedDB'))
            try {
                operation(tx.objectStore('geometry'), tx.objectStore('usage'), value => { result = value })
            } catch (error) {
                tx.abort()
                reject(error)
            }
        })
    }

    function write(key, bytes, epoch) {
        return transaction('readwrite', (geometry, usage) => {
            if (epoch !== generation || !enabled()) return
            const request = usage.getAll()
            request.onsuccess = () => {
                if (epoch !== generation || !enabled()) return
                const entries = request.result.filter(row => row.key !== key)
                let total = entries.reduce((sum, row) => sum + row.size, bytes.byteLength)
                entries.sort((a,b) => a.used - b.used)
                for (const row of entries) {
                    if (total <= budget) break
                    geometry.delete(row.key)
                    usage.delete(row.key)
                    total -= row.size
                }
                geometry.put(bytes, key)
                usage.put({key, size:bytes.byteLength, used:Date.now()}, key)
            }
        })
    }

    function read(key) {
        return transaction('readwrite', (geometry, usage, done) => {
            const request = geometry.get(key)
            request.onsuccess = () => {
                const bytes = request.result
                if (!(bytes instanceof ArrayBuffer)) return
                usage.put({key, size:bytes.byteLength, used:Date.now()}, key)
                done(bytes)
            }
        })
    }


    async function matches(bytes, size, digest) {
        if (!bytes || bytes.byteLength !== size) return false
        const hash = await crypto.subtle.digest('SHA-256', bytes)
        return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('') === digest
    }

    async function bounded(operation) {
        let timer
        try {
            return await Promise.race([operation, new Promise(resolve => {
                timer = setTimeout(() => resolve(undefined), 350)
            })])
        } catch { return undefined }
        finally { clearTimeout(timer) }
    }

    async function load(url, option, signal) {
        const {digest, bytes} = option?.dataset || {}
        const size = Number(bytes)
        const epoch = generation
        const eligible = enabled() && /^[a-f0-9]{64}$/.test(digest) &&
            Number.isSafeInteger(size) && size > 0 && size <= 16777216
        if (eligible) {
            const cached = await bounded(read(digest))
            if (await matches(cached, size, digest) && epoch === generation && !signal.aborted) {
                hits++
                report()
                return cached
            }
        }
        const response = await fetch(url, {signal})
        if (!response.ok) throw Error()
        const data = await response.arrayBuffer()
        if (eligible && epoch === generation && !signal.aborted) {
            if (!await matches(data, size, digest)) throw Error('Model checksum mismatch')
            if (!signal.aborted) write(digest, data, epoch).catch(() => {
                storageError = true
                report()
            })
        }
        return data
    }


    let generation = 0, hits = 0, storageError = false, toggle, output
    function enabled() { return toggle?.checked && !toggle.disabled }
    function report() {
        if (!output) return
        output.textContent = storageError ? 'Problem z zapisem modeli. Dostępne jest pobieranie z serwera.'
            : enabled() ? 'Odczyty z urządzenia · '+hits : 'Pamięć wyłączona.'
    }
    function initialize() {
        const panel = document.getElementById('atlas-model-storage')
        if (!panel) return
        toggle = panel.querySelector('input')
        output = panel.querySelector('output')
        const erase = panel.querySelector('[data-erase]')
        toggle.checked = false
        toggle.disabled = !('indexedDB' in window && window.crypto?.subtle)
        erase.disabled = !('indexedDB' in window)
        toggle.onchange = () => { generation++; storageError = false; report() }
        erase.onclick = async () => {
            generation++
            toggle.checked = false
            erase.disabled = true
            output.textContent = 'Usuwanie…'
            try {
                await transaction('readwrite', (geometry, usage) => {
                    geometry.clear()
                    usage.clear()
                })
                hits = 0
                storageError = false
                output.textContent = 'Usunięto zapisane modele.'
            } catch { output.textContent = 'Nie udało się usunąć modeli.' }
            finally { erase.disabled = false }
        }
        report()
        if (toggle.disabled) output.textContent = 'Pamięć modeli niedostępna w tej przeglądarce.'
        window.atlasModelCache = {load}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once:true})
    else initialize()

})()
