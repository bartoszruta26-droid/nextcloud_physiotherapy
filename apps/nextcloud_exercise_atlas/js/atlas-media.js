(() => {
    'use strict'
    document.addEventListener('click', async event => {
        const button = event.target.closest('button[data-nextcloud_exercise_atlas-media]')
        if (!button || button.disabled) return
        button.disabled = true
        const panel = button.parentElement
        const status = panel.querySelector('[role=status]')
        status.textContent = 'Pobieranie materiałów…'
        try {
            const response = await fetch(OC.generateUrl('/apps/nextcloud_exercise_atlas/api/v1/media'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', requesttoken: OC.requestToken },
                body: JSON.stringify({ id: button.value, after: Number(button.dataset.after || 0) }),
            })
            if (!response.ok) {
                status.textContent = response.status === 503 ? 'Biblioteka nie jest skonfigurowana.' :
                    response.status === 403 ? 'Brak dostępu do biblioteki.' : 'Biblioteka chwilowo niedostępna.'
                return
            }
            const page = await response.json()
            for (const item of page.items) {
                if (!/^[1-9][0-9]*$/.test(item.fileId)) continue
                const link = document.createElement('a')
                link.href = OC.generateUrl('/f/' + item.fileId)
                link.textContent = item.name
                const row = document.createElement('li')
                row.append(link, ' — ' + item.author + ' · ' + item.license)
                panel.querySelector('ul').append(row)
            }
            button.dataset.after = String(page.next || 0)
            button.hidden = page.next === null
            button.textContent = 'Pokaż kolejne materiały'
            status.textContent = panel.querySelector('li') ? '' :
                button.hidden ? 'Brak dostępnych zatwierdzonych materiałów.' : 'Sprawdź kolejną stronę.'
        } catch {
            status.textContent = 'Nie udało się pobrać materiałów.'
        } finally {
            button.disabled = false
        }
    })
})()
