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
})()
