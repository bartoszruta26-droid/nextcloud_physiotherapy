(() => {
    'use strict'

    async function inspect(id, signal) {
        let version = 'latest'
        let after = 0
        let available = false
        for (let page = 0; page < 20; page++) {
            const response = await fetch(OC.generateUrl('/apps/nextcloud_exercise_atlas/api/v1/media'), {
                method: 'POST', signal, cache: 'no-store',
                headers: { 'Content-Type': 'application/json', requesttoken: OC.requestToken },
                body: JSON.stringify({ id, after, setVersion: version }),
            })
            if ([401, 403].includes(response.status)) return 'denied'
            if (response.status === 429) return 'limited'
            if (!response.ok) return 'error'
            const data = await response.json()
            if (data.restart === true || (after && data.setVersion !== version)) return 'changed'
            if (data.restart !== false || !/^[a-f0-9]{64}$/.test(data.setVersion)
                || !Array.isArray(data.items) || typeof data.partial !== 'boolean'
                || data.items.some(item => !/^[1-9][0-9]*$/.test(item.fileId))) return 'error'
            if (data.partial) return 'partial'
            available ||= data.items.length > 0
            if (data.next === null) return available ? 'available' : 'empty'
            if (!Number.isSafeInteger(data.next) || data.next <= after) return 'error'
            version = data.setVersion
            after = data.next
        }
        return 'unfinished'
    }

    async function scan(entries, signal, report) {
        for (const [id, button] of entries) {
            if (signal.aborted) break
            const controller = new AbortController()
            const stop = () => controller.abort()
            signal.addEventListener('abort', stop)
            const timeout = setTimeout(stop, 15000)
            let result
            try {
                result = await inspect(id, controller.signal)
            } catch {
                result = 'error'
            } finally {
                clearTimeout(timeout)
                signal.removeEventListener('abort', stop)
            }
            if (signal.aborted) break
            report(button, result)
            if (['denied', 'limited', 'error'].includes(result)) break
        }
    }

    function targets() {
        const entries = new Map()
        for (const button of document.querySelectorAll('button[data-nextcloud_exercise_atlas-media]')) {
            if (button.value && button.getClientRects().length && !entries.has(button.value)) {
                entries.set(button.value, button)
            }
        }
        return entries
    }
})()
