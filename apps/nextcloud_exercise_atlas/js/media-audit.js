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

    const labels = {
        available: 'Dostępne', empty: 'Brak dostępnych zatwierdzonych materiałów',
        partial: 'Część materiałów niedostępna', changed: 'Katalog zmieniono podczas sprawdzania',
        denied: 'Brak dostępu', limited: 'Limit zapytań', error: 'Błąd pobierania katalogu',
        unfinished: 'Przekroczono limit 20 stron',
    }

    document.addEventListener('DOMContentLoaded', () => {
        const panel = document.querySelector('[data-nextcloud_exercise_atlas-audit]')
        if (!panel) return
        const action = panel.querySelector('button')
        const status = panel.querySelector('output')
        const gaps = panel.querySelector('input')
        const list = panel.querySelector('ol')
        let active
        gaps.onchange = () => {
            for (const row of list.children) row.hidden = gaps.checked && row.dataset.result === 'available'
        }
        window.addEventListener('pagehide', () => active?.abort())
        action.onclick = async () => {
            if (active) {
                active.abort()
                return
            }
            const entries = targets()
            list.replaceChildren()
            if (!entries.size) {
                status.textContent = 'Brak widocznych pozycji z identyfikatorem materiałów.'
                return
            }
            active = new AbortController()
            const title = action.textContent
            action.textContent = 'Zatrzymaj'
            let count = 0
            let missing = 0
            const progress = () => {
                status.textContent = 'Sprawdzono ' + count + ' z ' + entries.size +
                    '. Bez dostępnych materiałów: ' + missing + '. Niesprawdzone: ' + (entries.size - count) + '.'
            }
            progress()
            try {
                await scan(entries, active.signal, (button, result) => {
                    const row = document.createElement('li')
                    const jump = document.createElement('button')
                    jump.type = 'button'
                    const heading = button.closest('article')?.querySelector('h3') ||
                        button.closest('dd')?.previousElementSibling
                    jump.textContent = heading?.textContent.trim() || button.value
                    jump.onclick = () => button.focus()
                    row.dataset.result = result
                    row.hidden = gaps.checked && result === 'available'
                    row.append(jump, ' — ' + labels[result])
                    list.append(row)
                    count++
                    if (result === 'empty') missing++
                    progress()
                })
                if (count < entries.size) status.textContent += ' Przerwano.'
            } finally {
                action.textContent = title
                active = null
            }
        }
    })
})()
