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
        let bergButton
        for (const [instrument,preset] of Object.entries(presets)) {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = instrument+' · 0–'+preset.max
            button.onclick = () => {
                if (!leaveItems()) return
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
            if (instrument === "Berg Balance Scale") bergButton = button
            panel.append(button)
        }
        const custom = document.createElement('button')
        custom.type = 'button'
        custom.textContent = 'Własna skala'
        custom.onclick = () => {
            if (!leaveItems()) return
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
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.textContent = 'Berg · oblicz z 14 ocen'
        const grid = document.createElement('fieldset')
        grid.hidden = true
        let ratings = []
        function leaveItems() {
            if (ratings.some(input=>input.value !== '')) {
                status.textContent = 'Zachowano oceny Berg. Przed zmianą usuń przyznane punkty.'
                return false
            }
            if (ratings.length) {
                ratings = []
                grid.replaceChildren()
                grid.hidden = true
                score.readOnly = false
                score.parentElement.querySelector('[data-detail="bergItems"]').remove()
            }
            return true
        }
        toggle.onclick = () => {
            if (ratings.length) return
            bergButton.onclick()
            if (field('instrument').value !== 'Berg Balance Scale' || !field('instrument').readOnly ||
                score.value !== '' || score.validity.badInput) return
            const saved = document.createElement('input')
            saved.type = 'hidden'
            saved.dataset.detail = 'bergItems'
            score.parentElement.append(saved)
            score.readOnly = true
            grid.hidden = false
            const legend = document.createElement('legend')
            legend.textContent = 'Berg · punkty w kolejności z arkusza badania'
            grid.append(legend)
            function update() {
                const values = ratings.map(input=>input.value)
                const count = values.filter(v=>/^[0-4]$/.test(v)).length
                saved.value = count===14 ? values.join(',') : ''
                score.value = count===14 ? String(values.reduce((sum,v)=>sum+Number(v),0)) : ''
                status.textContent = count===14 ? 'Suma Berg · '+score.value+'/56' : 'Oceniono '+count+' z 14 zadań.'
            }
            for (let i=1;i<=14;i++) {
                const label = document.createElement('label')
                label.textContent = 'Zadanie '+i
                const input = document.createElement('select')
                input.required = true
                for (const v of ['','0','1','2','3','4']) {
                    const option = document.createElement('option')
                    option.value = v
                    option.textContent = v || 'Brak oceny'
                    input.append(option)
                }
                input.onchange = update
                ratings.push(input)
                label.append(input)
                grid.append(label)
            }
            update()
            ratings[0].focus()
        }
        panel.append(toggle,grid)
    }
    new MutationObserver(mount).observe(box,{childList:true})
    mount()
})()
