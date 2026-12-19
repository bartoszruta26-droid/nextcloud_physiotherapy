(() => {
    'use strict'
    let pending
    function reset() { pending = null }
    window.addEventListener('message', event => {
        if (!pending || event.origin !== location.origin || event.source !== pending.child) return
        const data = event.data
        if (data?.type !== 'atlas-structure' || typeof data.id !== 'string' || !/^FJ[0-9]{4}M?$/.test(data.id) ||
            typeof data.name !== 'string' || !data.name.trim() || /[\x00-\x1f<>]/.test(data.name)) return
        const {region, previous, status, refresh} = pending
        reset()
        if (region.value !== previous) {
            status.textContent = 'Zmieniono okolicę w formularzu. Zachowano wpis ręczny.'
            return
        }
        region.value = (data.id + ' · ' + data.name.trim()).slice(0,160)
        status.textContent = 'Wybrano ' + region.value + '. Sprawdź stronę ciała.'
        refresh?.()
        region.focus()
    })
    function marker(box) {
        const panel = document.createElement('fieldset')
        const legend = document.createElement('legend')
        legend.textContent = 'Mapa ciała · oznaczenie w badaniu'
        panel.appendChild(legend)
        function control(key,label,options) {
            const wrapper = document.createElement('label')
            wrapper.textContent = label
            const input = document.createElement(options ? 'select' : 'input')
            input.dataset.detail = key
            if (options) for (const name of ['',...options]) {
                const option = document.createElement('option')
                option.value = name
                option.textContent = name || 'Wybierz'
                input.appendChild(option)
            }
            wrapper.appendChild(input)
            panel.appendChild(wrapper)
            return input
        }
        const type = control('markerType','Rodzaj',['Uraz','Blizna','Obrzęk','Punkt spustowy','Obszar terapii'])
        const region = control('markerRegion','Okolica lub struktura')
        region.maxLength = 160
        const side = control('markerSide','Strona',['Lewa','Prawa','Obustronnie','Linia pośrodkowa','Nie dotyczy'])
        const note = control('markerNote','Opis oznaczenia (opcjonalny)')
        note.maxLength = 500
        const status = document.createElement('span')
        status.setAttribute('role','status')
        const refresh = () => {
            const active = [type,region,side,note].some(input=>input.value.trim())
            type.required = region.required = side.required = active
            region.setCustomValidity(active && !region.value.trim() ? 'Podaj okolicę ciała.' : '')
        }
        panel.addEventListener('input',refresh)
        panel.addEventListener('change',refresh)
        globalThis.PatientBodyMap?.(panel,region,side,true,()=>{reset();refresh();status.textContent=""})
        atlasPicker(region,status,(label,handler)=>{
            const button = document.createElement('button')
            button.type = 'button'
            button.textContent = label
            button.onclick = handler
            panel.appendChild(button)
        },refresh)
        panel.appendChild(status)
        box.appendChild(panel)
    }
    function atlasPicker(region,status,action,refresh,caption='Wybierz okolicę w atlasie 3D') {
        const link = document.querySelector('#care-links a[data-app="anatomy"]')
        if (link && new URL(link.href).origin === location.origin) {
            action(caption, () => {
                reset()
                const url = new URL(link.href)
                if (url.origin !== location.origin) return
                url.hash = 'choose-for-measurement'
                const child = window.open(url.href, '_blank')
                if (child) pending = {child, region, previous:region.value, status, refresh}
                status.textContent = child ? 'W atlasie wybierz „Użyj struktury w pomiarze”.' : 'Przeglądarka zablokowała atlas. Wpisz okolicę ręcznie.'
            })
        }
    }
    function mount(box, kind) {
        reset()
        if (kind === 'examination') return marker(box)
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
        const pain=document.createElement('fieldset')
        const legend=document.createElement('legend')
        legend.textContent='Charakter i promieniowanie bólu · opcjonalnie dla NRS i VAS'
        pain.appendChild(legend)
        function painField(key, caption, tag='input') {
            const label=document.createElement('label')
            label.textContent=caption+' '
            const input=document.createElement(tag)
            input.dataset.detail=key
            if(tag==='input')input.maxLength=160
            label.appendChild(input)
            pain.appendChild(label)
            return input
        }
        const quality=painField('painQuality','Charakter bólu według pacjenta')
        const target=painField('radiationRegion','Okolica, do której promieniuje ból')
        const direction=painField('radiationSide','Strona docelowa','select')
        for(const [key,name] of [['','Nie podano'],['left','Lewa'],['right','Prawa'],['bilateral','Obustronnie'],['midline','Linia pośrodkowa']]){
            const option=document.createElement('option')
            option.value=key
            option.textContent=name
            direction.appendChild(option)
        }
        const surface=document.getElementById('patient-mesh')?.dataset.url ? globalThis.PatientSurface?.editor(pain) : null
        function validatePain(){
            const active=!!(quality.value.trim()||target.value.trim()||direction.value)
            const endpoint=!!(target.value.trim()||direction.value)
            const key=metric.value.trim().toUpperCase()
            const supported=(key==='NRS'&&field('unit').value.trim()==='pkt')||(key==='VAS 100 MM'&&field('unit').value.trim()==='mm')
            quality.setCustomValidity(active&&!supported?'Wybierz NRS (pkt) lub VAS 100 mm (mm) albo wyczyść pola bólu.':'')
            region.setCustomValidity(active&&!region.value.trim()?'Podaj początkową okolicę bólu.':'')
            const side=field('side').value
            surface?.(region.value.trim(),side,supported)
            field('side').setCustomValidity(active&&(!side||side==='not_applicable')?'Wybierz stronę początkową.':'')
            target.required=direction.required=endpoint
            target.setCustomValidity(endpoint&&(!target.value.trim()||(target.value.trim()===region.value.trim()&&direction.value===side))?'Wskaż inną okolicę lub stronę docelową.':'')
        }
        for(const input of [quality,target,direction,region,field('side'),field('unit'),metric]){
            input.addEventListener('input',validatePain)
            input.addEventListener('change',validatePain)
        }
        function bounds() {
            validatePain()
            const key = metric.value.trim().toUpperCase()
            const vas = key === 'VAS 100 MM'
            const nrs = key === 'NRS'
            const strength = key === 'MRC'
            const rom = ['ROM CZYNNY','ROM BIERNY'].includes(key)
            region.required = field('side').required = strength || rom
            value.pattern = vas ? '(0|[1-9][0-9]?)([.,][0-9]{1,6})?|100([.,]0{1,6})?' : nrs ? '[0-9]|10' : strength ? '[0-5]' : rom ? '-?(0|[1-9][0-9]{0,8})([.,][0-9]{1,6})?' : '.*'
            value.title = vas ? 'Wpisz odczyt z linii VAS od 0 do 100 mm' : nrs ? 'Wpisz liczbę całkowitą od 0 do 10' : strength ? 'Wpisz liczbę całkowitą od 0 do 5' : rom ? 'Wpisz kąt w stopniach' : ''
            value.inputMode = nrs || strength ? 'numeric' : 'decimal'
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
        const movement = document.createElement('select')
        movement.setAttribute('aria-label','Ruch do badania funkcjonalnego')
        for (const name of ['', 'Zgięcie','Wyprost','Odwiedzenie','Przywiedzenie','Rotacja wewnętrzna','Rotacja zewnętrzna','Nawracanie','Odwracanie','Zgięcie grzbietowe','Zgięcie podeszwowe']) {
            const option = document.createElement('option')
            option.value = name
            option.textContent = name || 'Wybierz badany ruch'
            movement.appendChild(option)
        }
        // Keep the movement in method so history groups each movement separately.
        globalThis.PatientBodyMap?.(box,region,field("side"),false,()=>{reset();validatePain();status.textContent=""})
        box.appendChild(pain)
        globalThis.PatientBodyMap?.(pain,target,direction,false,validatePain)
        const clear=document.createElement('button')
        clear.type='button'
        clear.textContent='Wyczyść kierunek promieniowania'
        clear.onclick=()=>{reset();target.value='';direction.value='';validatePain()}
        pain.appendChild(clear)
        atlasPicker(target,status,(caption,handler)=>{
            const pick=document.createElement('button')
            pick.type='button'
            pick.textContent=caption
            pick.onclick=handler
            pain.appendChild(pick)
        },validatePain,'Wybierz cel promieniowania w atlasie 3D')
        atlasPicker(region,status,action,validatePain)
        box.appendChild(movement)
        for (const [label,key,unit,method] of [
            ['Zakres czynny','ROM czynny','°','Goniometria czynna'],
            ['Zakres bierny','ROM bierny','°','Goniometria bierna'],
            ['Siła mięśniowa · MRC 0–5','MRC','pkt','Test manualny MRC']
        ]) {
            action(label, () => {
                if ([metric,value,field('unit'),field('method')].some(input => input.value.trim())) {
                    status.textContent = 'Zachowano wpisane dane. Użyj szablonu w pustym pomiarze.'
                    return
                }
                if (!movement.value) {
                    status.textContent = 'Najpierw wybierz badany ruch.'
                    movement.focus()
                    return
                }
                metric.value = key
                field('unit').value = unit
                field('method').value = method + ' · ' + movement.value
                movement.value = ''
                bounds()
                status.textContent = value.title + '. Uzupełnij okolicę i stronę ciała.'
                value.focus()
            })
        }
        action('Ból · VAS 0–100 mm', () => {
            if ([metric,value,field('unit'),field('method')].some(input => input.value.trim())) {
                status.textContent = 'Zachowano wpisane dane. Użyj VAS w pustym pomiarze.'
                return
            }
            metric.value = 'VAS 100 mm'
            field('unit').value = 'mm'
            field('method').value = 'VAS · odległość od początku linii 100 mm'
            bounds()
            status.textContent = value.title + '. Możesz wskazać okolicę w atlasie i stronę ciała.'
            value.focus()
        })
        box.appendChild(status)
    }
    globalThis.PatientPainMap = {mount,reset}
})()
