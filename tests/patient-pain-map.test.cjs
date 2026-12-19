const {test} = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const read = file => fs.readFileSync(__dirname+'/../apps/'+file,'utf8')
const origin = 'https://cloud.example'
function setup() {
    const fields = {side:{value:'',addEventListener(){},setCustomValidity(){}}}, buttons = [], child = {}
    let receive
    const box = {
        querySelector(selector) {
            const key = selector.split('"')[1]
            return fields[key] ||= {value:'',focus(){},addEventListener(){},setCustomValidity(){}}
        },
        appendChild(el){if(el.tag!=='fieldset')buttons.push(el)}
    }
    const context = {
        URL, location:{origin},
        document:{getElementById:()=>null,querySelector:()=>({href:origin+'/atlas'}), createElement:tag=>({tag,value:'',dataset:{},addEventListener(){},setCustomValidity(){},setAttribute(){},appendChild(){},focus(){}})},
        window:{addEventListener:(_,fn)=>receive=fn,open(url){
            assert.equal(url,origin+'/atlas#choose-for-measurement')
            return child
        }}
    }
    vm.runInNewContext(read('nextcloud_patients/js/pain-map.js'),context)
    const map = context.PatientPainMap
    map.mount(box,'measurement')
    return {map,fields,buttons,send:(data,extra)=>receive({source:child,origin,data,...extra})}
}
const data = {type:'atlas-structure',id:'FJ1554M',name:'test'}
test('NRS leaves score empty, accepts zero through ten and preserves drafts',()=>{
    const {fields,buttons}=setup()
    buttons[0].onclick()
    assert.equal(fields.metric.value,'NRS')
    assert.equal(fields.value.value,'')
    const valid = new RegExp('^(?:'+fields.value.pattern+')$')
    for(const n of [0,5,10]) assert(valid.test(n))
    for(const n of [-1,11,1.5]) assert(!valid.test(n))
    fields.value.value='0'
    fields.method.value='draft'
    buttons[0].onclick()
    assert.equal(fields.method.value,'draft')
    assert.equal(fields.value.value,'0')
})
test('atlas sends only structure fields and patient accepts once from its own popup',()=>{
    const {fields,buttons,send}=setup()
    buttons[1].onclick()
    send(data,{origin:'https://other.example'})
    send(data,{source:{}})
    send({...data,id:'bad'})
    assert.equal(fields.bodyRegion.value,'')
    const src=read('nextcloud_anatomy_atlas/js/models.js')
    const choose={hasAttribute:()=>true}
    const connect=vm.runInNewContext('('+src.slice(src.indexOf('function connectPlan'),src.indexOf('if (typeof window',src.indexOf('function connectPlan'))).trim()+')',{
        location:{origin,hash:'#choose-for-measurement'},
        window:{opener:{focus(){},postMessage(msg,target){
            assert.equal(target,origin)
            assert.deepEqual({...msg},data)
            send(msg)
        }}}
    })
    connect({nextElementSibling:choose},'',{value:data.id,text:'group · test · FMA · id'})
    assert.equal(choose.hidden,false)
    choose.onclick()
    send({...data,name:'late'})
    assert.equal(fields.bodyRegion.value,'FJ1554M · test')
})
test('switching records or editing manually discards pending selections',()=>{
    const {map,fields,buttons,send}=setup()
    buttons[1].onclick()
    map.reset()
    send(data)
    assert.equal(fields.bodyRegion.value,'')
    buttons[1].onclick()
    fields.bodyRegion.value='manual'
    send(data)
    assert.equal(fields.bodyRegion.value,'manual')
})
for (const [index,key,unit] of [[3,'ROM czynny','°'],[4,'ROM bierny','°'],[5,'MRC','pkt']]) {
    test(key+' requires movement and location, retains side and protects draft',()=>{
        const {buttons,fields}=setup()
        buttons[index].onclick()
        assert.equal(fields.metric.value,'')
        fields.side.value='left'
        fields.bodyRegion.value='Bark'
        buttons[2].value='Zgięcie'
        buttons[index].onclick()
        assert.equal(fields.metric.value,key)
        assert.equal(fields.unit.value,unit)
        assert.equal(fields.side.value,'left')
        assert.equal(fields.bodyRegion.value,'Bark')
        assert(fields.side.required && fields.bodyRegion.required)
        const valid=new RegExp('^(?:'+fields.value.pattern+')$')
        assert(valid.test('0') && valid.test('5'))
        assert.equal(valid.test('6'),key!=='MRC')
        assert.equal(valid.test('-2,5'),key!=='MRC')
        fields.value.value='0'
        buttons[2].value='Wyprost'
        buttons[index].onclick()
        assert.match(fields.method.value,/Zgięcie$/)
        assert.equal(fields.value.value,'0')
    })
}

test('VAS records millimetres independently of NRS and preserves anatomy and zero',()=>{
    const {fields,buttons,send}=setup()
    buttons[1].onclick()
    send(data)
    fields.side.value='left'
    const vas=buttons.find(b=>b.textContent==='Ból · VAS 0–100 mm')
    vas.onclick()
    assert.equal(fields.metric.value,'VAS 100 mm')
    assert.equal(fields.unit.value,'mm')
    assert.equal(fields.value.value,'')
    assert.equal(fields.bodyRegion.value,'FJ1554M · test')
    assert.equal(fields.side.value,'left')
    const valid=new RegExp('^(?:'+fields.value.pattern+')$')
    for(const v of ['0','0,1','34.5','99,999999','100','100.0']) assert(valid.test(v))
    for(const v of ['','-1','101','100.1','01','5,1234567','NaN']) assert(!valid.test(v))
    fields.value.value='0'
    buttons[0].onclick()
    assert.equal(fields.metric.value,'VAS 100 mm')
    assert.equal(fields.value.value,'0')
})
test('VAS keeps manual draft intact',()=>{
    const {fields,buttons}=setup()
    fields.value.value='7'
    buttons.find(b=>b.textContent==='Ból · VAS 0–100 mm').onclick()
    assert.equal(fields.value.value,'7')
    assert.equal(fields.metric.value,'')
})
test('examination marker requires side and type after atlas choice and ignores stale windows',()=>{
    const inputs={},actions=[]
    let panel
    function node(tag){
        const el={value:'',dataset:{},setAttribute(){},addEventListener(key,fn){this[key]=fn},
            focus(){},setCustomValidity(v){this.error=v},appendChild(child){
                if(child.dataset.detail)inputs[child.dataset.detail]=child
                if(child.onclick)actions.push(child)
            }}
        if(tag==='fieldset')panel=el
        return el
    }
    const box=node('div')
    const child={}
    let receive
    const context={URL,location:{origin},document:{createElement:node,querySelector:()=>({href:origin+'/atlas'})},
        window:{addEventListener:(_,fn)=>receive=fn,open:()=>child}}
    vm.runInNewContext(read('nextcloud_patients/js/pain-map.js'),context)
    const api=context.PatientPainMap
    api.mount(box,'examination')
    actions[0].onclick()
    receive({origin,source:child,data})
    assert.equal(inputs.markerRegion.value,'FJ1554M · test')
    assert(inputs.markerSide.required && inputs.markerType.required)
    inputs.markerRegion.value=''
    panel.input()
    assert.equal(inputs.markerSide.required,false)
    inputs.markerType.value='Blizna'
    panel.change()
    assert(inputs.markerRegion.error)
    actions[0].onclick()
    api.reset()
    receive({origin,source:child,data})
    assert.equal(inputs.markerRegion.value,'')
})
