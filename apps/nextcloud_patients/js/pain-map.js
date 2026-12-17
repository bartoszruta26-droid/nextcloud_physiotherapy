(() => {
    'use strict'
    let pending
    function reset() { pending = null }
    window.addEventListener('message', event => {
        if (!pending || event.origin !== location.origin || event.source !== pending.child) return
        const data = event.data
        if (data?.type !== 'atlas-structure' || typeof data.id !== 'string' || !/^FJ[0-9]{4}M?$/.test(data.id) ||
            typeof data.name !== 'string' || !data.name.trim() || /[\x00-\x1f<>]/.test(data.name)) return
        const {region, previous, status} = pending
        reset()
        if (region.value !== previous) {
            status.textContent = 'Zmieniono okolicę w formularzu. Zachowano wpis ręczny.'
            return
        }
        region.value = (data.id + ' · ' + data.name.trim()).slice(0,160)
        status.textContent = 'Wybrano ' + region.value + '. Sprawdź stronę ciała.'
        region.focus()
    })
    function mount(box, kind) {
        reset()
        if (kind !== 'measurement') return
        const field = key => box.querySelector('[data-detail="' + key + '"]')
        const status = document.createElement('span')
        status.setAttribute('role','status')
        function action(label, handler) {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = label
            button.onclick = handler
            box.appendChild(button)
        }
        const metric = field('metric'), value = field('value'), region = field('bodyRegion')
        function bounds() {
            const nrs = metric.value.trim().toUpperCase() === 'NRS'
            value.pattern = nrs ? '[0-9]|10' : '.*'
            value.title = nrs ? 'Wpisz liczbę całkowitą od 0 do 10' : ''
            value.inputMode = nrs ? 'numeric' : 'decimal'
        }
        metric.addEventListener('input', bounds)
        action('Ból · NRS 0–10', () => {
            if ([metric,value,field('unit'),field('method')].some(input => input.value.trim())) {
                status.textContent = 'Zachowano wpisany pomiar. Rozpocznij NRS w pustym pomiarze.'
                return
            }
            metric.value = 'NRS'
            field('unit').value = 'pkt'
            field('method').value = 'Samoocena bólu NRS 0–10'
            bounds()
            status.textContent = value.title + '. Uzupełnij okolicę i stronę ciała.'
            value.focus()
        })
        const link = document.querySelector('#care-links a[data-app="anatomy"]')
        if (link && new URL(link.href).origin === location.origin) {
            action('Wybierz okolicę w atlasie 3D', () => {
                reset()
                const url = new URL(link.href)
                if (url.origin !== location.origin) return
                url.hash = 'choose-for-measurement'
                const child = window.open(url.href, '_blank')
                if (child) pending = {child, region, previous:region.value, status}
                status.textContent = child ? 'W atlasie wybierz „Użyj struktury w pomiarze”.' : 'Przeglądarka zablokowała atlas. Wpisz okolicę ręcznie.'
            })
        }
        box.appendChild(status)
    }
    globalThis.PatientPainMap = {mount,reset}
})()
