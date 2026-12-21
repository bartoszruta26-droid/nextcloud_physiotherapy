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
})()
