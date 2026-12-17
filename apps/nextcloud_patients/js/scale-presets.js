(() => {
    'use strict'
    const nihLabels = ['1a Świadomość','1b Pytania','1c Polecenia','2 Spojrzenie','3 Pole widzenia',
        '4 Motoryka twarzy','5a Lewa ręka','5b Prawa ręka','6a Lewa noga','6b Prawa noga',
        '7 Ataksja kończyn','8 Czucie','9 Funkcje językowe','10 Dyzartria','11 Wygaszanie i nieuwaga']
    const nihLimits = [3,2,2,2,3,3,4,4,4,4,2,2,3,2,2]
    globalThis.formatNihss = raw => raw.split(',').map((v,i)=>nihLabels[i]+' – '+v).join(' · ')
    const activities = ['Jedzenie','Kąpiel','Higiena osobista','Ubieranie','Kontrola stolca','Kontrola moczu','Toaleta','Przesiadanie się między łóżkiem a krzesłem','Poruszanie się po płaskim podłożu','Schody']
    globalThis.barthelLabels = activities
    const pomaLabels = [
        'Równowaga w siadzie','Wstawanie z krzesła','Próby wstania','Pierwsze 5 sekund stania',
        'Równowaga w staniu','Reakcja na wychylenie','Stanie z zamkniętymi oczami',
        'Obrót 360° – ciągłość','Obrót 360° – stabilność','Siadanie',
        'Rozpoczęcie chodu','Długość kroku – prawa','Długość kroku – lewa',
        'Unoszenie lewej stopy','Unoszenie prawej stopy','Symetria kroków','Ciągłość kroków',
        'Tor chodu','Stabilność tułowia','Rozstaw pięt'
    ]
    const pomaLimits = [1,2,2,2,2,2,1,1,1,2, 1,1,1,1,1,1,1,2,2,1]
    function subtotals(values) {
        function section(start) {
            const items = values.slice(start,start+10)
            if (items.length!==10 || !items.every((v,i)=>/^[012]$/.test(v) && +v<=pomaLimits[start+i])) return '—'
            return items.reduce((sum,v)=>sum+Number(v),0)
        }
        return 'Równowaga '+section(0)+'/16 · Chód '+section(10)+'/12'
    }
    globalThis.formatTinetti = raw => {
        const values = raw.split(',')
        return subtotals(values)+' · '+values.map((v,i)=>pomaLabels[i]+' – '+v).join(' · ')
    }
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
        let bergButton, barthelButton, tinettiButton, nihButton
        function makeButton(instrument,preset) {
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
            return button
        }
        for (const [instrument,preset] of Object.entries(presets)) {
            const button = makeButton(instrument,preset)
            if (instrument === "Berg Balance Scale") bergButton = button
            if (instrument === 'Barthel Index') barthelButton = button
            if (instrument === "NIHSS") nihButton = button
            if (instrument === "Tinetti") tinettiButton = button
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
        const barthel = document.createElement('button')
        barthel.type = 'button'
        barthel.textContent = 'Barthel · oblicz z 10 ocen'
        let ratings = [], itemKey
        function leaveItems() {
            if (ratings.some(input=>input.value !== '')) {
                status.textContent = 'Zachowano oceny. Przed zmianą usuń przyznane punkty.'
                return false
            }
            if (ratings.length) {
                ratings = []
                grid.replaceChildren()
                grid.hidden = true
                score.readOnly = false
                score.parentElement.querySelector('[data-detail="' + itemKey + '"]').remove()
            }
            return true
        }
        function calculate(button,instrument,title,key,labels,limits) {
            if (!leaveItems()) return
            button.onclick()
            if (field('instrument').value !== instrument || !field('instrument').readOnly ||
                score.value !== '' || score.validity.badInput) return
            const saved = document.createElement('input')
            saved.type = 'hidden'
            itemKey = key
            saved.dataset.detail = key
            const n = limits.length
            const odi = key === 'odiItems'
            const dash = key === 'dashItems'
            const {step,max} = dash ? {step:1,max:100} : odi ? odiPreset : presets[instrument]
            const choices = limits.map(limit=>dash ? ['1','2','3','4','5','X'] : Array.from({length:limit/step+1},(_,i)=>String(i*step)))
            if (odi) {
                for (const options of choices) options.push('X')
                field('method').value = 'ODI · suma punktów z ocenionych sekcji'
            }
            if (dash) field('method').value = 'Wskaźnik ograniczeń i objawów'
            score.parentElement.append(saved)
            score.readOnly = true
            grid.hidden = false
            const legend = document.createElement('legend')
            legend.textContent = title+' · oceny cząstkowe'
            grid.append(legend)
            if (key === 'nihssItems') {
                const help = document.createElement('p')
                help.textContent = 'Przepisz oceny z arkusza NIHSS. Jeśli pozycja jest nieocenialna (UN), nie wpisuj zera. Kalkulator wymaga pełnej punktacji. Niepełne badanie opisz we wpisie badania przedmiotowego.'
                grid.append(help)
            }
            function update() {
                const values = ratings.map(input=>input.value)
                const count = values.filter((v,i)=>choices[i].includes(v)).length
                if (dash) {
                    const minimum = n===30 ? 27 : 10
                    const answers = values.filter(v=>/^[1-5]$/.test(v))
                    const excess = values.filter(v=>v==='X').length > n-minimum
                    const complete = count===n && answers.length>=minimum
                    const sum = answers.reduce((total,v)=>total+Number(v),0)
                    saved.value = complete ? values.join(',') : ''
                    score.value = complete ? String(Math.round((sum-answers.length)*2500/answers.length)/100) : ''
                    const warning = 'Wymagane odpowiedzi · minimum '+minimum+' z '+n+'.'
                    for (const input of ratings) input.setCustomValidity(excess && input.value==='X' ? warning : '')
                    status.textContent = complete ? title+' · '+score.value+'/100 pkt · odpowiedzi '+answers.length+'/'+n :
                        warning+' Wpisano '+answers.length+'. Oznacz pominięte pozycje.'
                    return
                }
                if (odi) {
                    const skipped = values.filter(v=>v==='X').length
                    const complete = count===n && skipped<=1
                    const maximum = skipped===1 ? 45 : 50
                    field('maximum').value = score.max = String(maximum)
                    const sum = values.reduce((total,v)=>total+(v==='X'?0:Number(v)),0)
                    saved.value = complete ? values.join(',') : ''
                    score.value = complete ? String(sum) : ''
                    for (const input of ratings) input.setCustomValidity(skipped>1 && input.value==='X' ? 'Można pominąć jedną sekcję.' : '')
                    status.textContent = skipped>1 ? 'Można pominąć jedną sekcję.' : complete ?
                        'ODI · '+sum+'/'+maximum+' pkt · '+(100*sum/maximum).toLocaleString('pl-PL',{maximumFractionDigits:2})+'%' :
                        'Uzupełniono '+count+' z 10 sekcji. Pominięto '+skipped+'.'
                    return
                }
                saved.value = count===n ? values.join(',') : ''
                score.value = count===n ? String(values.reduce((sum,v)=>sum+Number(v),0)) : ''
                status.textContent = count===n ? 'Suma '+title+' · '+score.value+'/'+max : 'Oceniono '+count+' z '+n+' zadań.'
                if (key === "tinettiItems") status.textContent += " · "+subtotals(values)
            }
            for (let i=1;i<=n;i++) {
                const label = document.createElement('label')
                label.textContent = dash ? 'Pozycja '+i : odi ? 'Sekcja '+i : labels[i-1] || 'Zadanie '+i
                if (key === "tinettiItems") label.textContent = (i<=10 ? "Równowaga · " : "Chód · ")+label.textContent
                const input = document.createElement('select')
                input.required = true
                for (const v of ['',...choices[i-1]]) {
                    const option = document.createElement('option')
                    option.value = v
                    option.textContent = v==='X' ? 'Pominięta' : v || 'Brak oceny'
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
        toggle.onclick = () => calculate(bergButton,'Berg Balance Scale','Berg','bergItems',[],Array(14).fill(4))
        barthel.onclick = () => calculate(barthelButton,'Barthel Index','Barthel','barthelItems',activities,[10,5,5,10,10,10,10,15,15,10])
        const tinetti = document.createElement("button")
        tinetti.type = "button"
        tinetti.textContent = "Tinetti · równowaga i chód"
        tinetti.onclick = () => calculate(tinettiButton,"Tinetti","Tinetti","tinettiItems",pomaLabels,pomaLimits)
        const nih = document.createElement('button')
        nih.type = 'button'
        nih.textContent = 'NIHSS · oblicz z 15 ocen'
        nih.onclick = () => calculate(nihButton,'NIHSS','NIHSS','nihssItems',nihLabels,nihLimits)
        const odiPreset = {version:'ODI 2.0',step:1,max:50}
        const odi = document.createElement('button')
        odi.type = 'button'
        odi.textContent = 'ODI 2.0 · punkty z 10 sekcji'
        odi.onclick = () => calculate(makeButton('ODI',odiPreset),'ODI','ODI 2.0','odiItems',[],Array(10).fill(5))
        panel.append(toggle,grid,barthel,tinetti,nih,odi)
        for (const [instrument,n] of [['DASH',30],['QuickDASH',11]]) {
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = instrument+' · punkty z arkusza ('+n+')'
            const preset = {version:instrument+' '+n,step:0.01,max:100}
            button.onclick = () => calculate(makeButton(instrument,preset),instrument,instrument,'dashItems',[],Array(n).fill(5))
            panel.append(button)
        }
    }
    new MutationObserver(mount).observe(box,{childList:true})
    mount()
})()
