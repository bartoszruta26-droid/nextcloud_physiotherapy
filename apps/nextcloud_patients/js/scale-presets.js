(() => {
    'use strict'
    const panel = document.getElementById('scale-presets')
    const box = document.getElementById('medical-details')
    if (!panel || !box) return
    const presets = JSON.parse(panel.dataset.presets)
    function mount() {
        const field = key => box.querySelector('[data-detail="'+key+'"]')
        const score = field('score')
        panel.replaceChildren()
        panel.hidden = !score
        if (!score) return
        const status = document.createElement('p')
        status.setAttribute('role','status')
        const fields = ['instrument','instrumentVersion','minimum','maximum','method']
        for (const [instrument,preset] of Object.entries(presets)) {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = instrument+' · 0–'+preset.max
            button.onclick = () => {
                if (score.value.trim() || score.validity.badInput || fields.some(k=>!field(k).readOnly && field(k).value.trim())) {
                    status.textContent = 'Zachowano wpisane dane. Szablon wymaga pustych pól skali i wyniku.'
                    return
                }
                const values = [instrument,preset.version,'0',String(preset.max),'Wynik całkowity']
                fields.forEach((key,i)=>{
                    field(key).value = values[i]
                    field(key).readOnly = true
                })
                score.type = 'number'
                score.min = '0'
                score.max = String(preset.max)
                score.step = String(preset.step)
                status.textContent = 'Wpisz wynik od 0 do '+preset.max+' (krok '+preset.step+').'
                score.focus()
            }
            panel.append(button)
        }
        const custom = document.createElement('button')
        custom.type = 'button'
        custom.textContent = 'Własna skala'
        custom.onclick = () => {
            if (!field('instrument').readOnly) return
            if (score.value || score.validity.badInput) {
                status.textContent = 'Przed zmianą skali usuń wynik.'
                return
            }
            for (const key of fields) {
                field(key).readOnly = false
                field(key).value = ''
            }
            score.type = 'text'
            for (const key of ['min','max','step']) score.removeAttribute(key)
            status.textContent = 'Uzupełnij dane własnej skali.'
            field('instrument').focus()
        }
        panel.append(custom,status)
    }
    new MutationObserver(mount).observe(box,{childList:true})
    mount()
})()
