import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'

function init() {
  const box = document.getElementById('z-view')
  if (!box) return
  const canvas = box.querySelector('canvas'), status = box.querySelector('output')
  const url = path => OC.filePath('nextcloud_anatomy_atlas', 'third_party', path)
  let renderer, controls, model, decoder, observer
  const camera = new T.PerspectiveCamera(42, 1, 0.01, 1000)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff, 0x8899bb, 2))
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(3,5,4)
  scene.add(sun)
  const limited = (navigator.deviceMemory ?? 8) <= 4 ||
    (navigator.hardwareConcurrency ?? 8) <= 4
  let economy = limited, frame = null
  const pickable = []
  function draw() {
    if (!renderer || frame !== null) return
    frame = requestAnimationFrame(() => {
      frame = null
      if (renderer) renderer.render(scene, camera)
    })
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!renderer || !w || !h) return
    const budget = economy ? 750000 : 2500000
    const scale = Math.min(devicePixelRatio, economy ? 1 : 1.5, Math.sqrt(budget / (w*h)))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w, h, scale)
    draw()
  }
  const selected = new Set(), originals = new Map(), hidden = new Set()
  const tools = document.createElement('div')
  tools.hidden = true
  canvas.before(tools)
  const multi = document.createElement('input')
  multi.type = 'checkbox'
  const opacity = document.createElement('input')
  opacity.type = 'range'
  opacity.min = '5'
  opacity.max = '100'
  opacity.value = '100'
  for (const [label, input] of [['Wybór wielu struktur ',multi],['Krycie ',opacity]]) {
    const field = document.createElement('label')
    field.append(label,input)
    tools.append(field)
  }
  let isolated = false, start
  const materials = mesh => [].concat(mesh.material)
  function refresh() {
    pickable.length = 0
    model.traverse(mesh => {
      if (!mesh.isMesh) return
      mesh.visible = !hidden.has(mesh) && (!isolated || selected.has(mesh))
      if (mesh.visible) pickable.push(mesh)
      if (selected.has(mesh) && !originals.has(mesh)) {
        originals.set(mesh,mesh.material)
        const copies = materials(mesh).map(m => m.clone())
        mesh.material = Array.isArray(mesh.material) ? copies : copies[0]
      }
      if (originals.has(mesh)) materials(mesh).forEach((m,i) => {
        const base = [].concat(originals.get(mesh))[i]
        if (m.emissive) {
          m.emissive.copy(base.emissive)
          if (selected.has(mesh)) m.emissive.setHex(0x005578)
        }
      })
    })
    syncResults()
    syncHidden()
    syncOpacityRows()
    status.textContent = 'Zaznaczono: ' + selected.size + ' · Ukryto: ' + hidden.size +
      (selected.size ? ' · ' + Array.from(selected, m => m.name || m.parent?.name || 'Siatka').slice(0,4).join(', ') : '')
    if (selected.size) {
      let triangles = 0
      for (const {geometry} of selected) {
        triangles += Math.floor((geometry.index?.count ?? geometry.attributes.position.count) / 3)
      }
      status.textContent += ' · Z-Anatomy · Trójkąty: ' + triangles
    }
    draw()
  }
  function reset() {
    for (const [mesh, source] of originals) {
      materials(mesh).forEach(m => m.dispose())
      coverage.delete(mesh)
      mesh.material = source
    }
    originals.clear()
    selected.clear()
    hidden.clear()
    isolated = false
    opacity.value = '100'
    if (model) refresh()
  }
  function action(label, fn) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = () => { if (model) fn() }
    tools.append(b)
    return b
  }
  const quality = action('Tryb oszczędny', () => {
    economy = !economy
    quality.setAttribute('aria-pressed',String(economy))
    resize()
  })
  quality.setAttribute('aria-pressed',String(economy))
  quality.title = 'Ogranicz rozdzielczość i liczbę procesów dekodowania kolejnych warstw'
  action('Ukryj', () => {
    selected.forEach(mesh => hidden.add(mesh))
    selected.clear()
    isolated = false
    refresh()
  })
  action('Izoluj', () => { if (selected.size) isolated = true; refresh() })
  const concealed = document.createElement('details')
  concealed.dataset.hiddenStructures = ''
  const hiddenSummary = document.createElement('summary')
  const restoreList = document.createElement('div')
  concealed.append(hiddenSummary, restoreList)
  concealed.hidden = true
  tools.append(concealed)
  concealed.ontoggle = syncHidden
  function syncHidden() {
    concealed.hidden = hidden.size === 0
    hiddenSummary.textContent = 'Ukryte struktury (' + hidden.size + ')'
    restoreList.replaceChildren()
    if (!hidden.size) concealed.open = false
    if (!concealed.open) return
    const fragment = document.createDocumentFragment()
    for (const {mesh, title} of index) {
      if (!hidden.has(mesh)) continue
      const restore = document.createElement('button')
      restore.type = 'button'
      restore.textContent = 'Przywróć · ' + title
      restore.onclick = () => {
        if (!model || !hidden.delete(mesh)) return
        // Isolation only displays selected meshes. Keep the existing selection.
        if (isolated) selected.add(mesh)
        refresh()
        if (hidden.size) hiddenSummary.focus()
        else showAll.focus()
      }
      fragment.append(restore)
    }
    restoreList.append(fragment)
  }
  const showAll = action('Pokaż wszystkie', () => { hidden.clear(); isolated = false; refresh() })
  action('Resetuj widok struktur', reset)
  const coverage = new WeakMap()
  function setCoverage(mesh, value) {
    coverage.set(mesh, value)
    materials(mesh).forEach((m,i) => {
      const base = [].concat(originals.get(mesh))[i]
      m.opacity = base.opacity * value / 100
      m.transparent = base.transparent || m.opacity < 1
      m.depthWrite = base.depthWrite && m.opacity === 1
      m.needsUpdate = true
    })
  }
  const individual = document.createElement('details')
  individual.dataset.partOpacity = ''
  individual.hidden = true
  const heading = document.createElement('summary')
  heading.textContent = 'Krycie poszczególnych struktur'
  const rowsByMesh = new Map()
  individual.append(heading)
  tools.append(individual)
  individual.ontoggle = syncOpacityRows
  function syncOpacityRows() {
    individual.hidden = !selected.size
    if (!selected.size) individual.open = false
    rowsByMesh.clear()
    individual.replaceChildren(heading)
    if (!individual.open) return
    const fragment = document.createDocumentFragment()
    for (const {mesh, title} of index) {
      if (!selected.has(mesh)) continue
      const label = document.createElement('label')
      const control = opacity.cloneNode(false)
      const percent = document.createElement('span')
      const update = value => {
        control.value = String(value)
        percent.textContent = value + '%'
        control.setAttribute('aria-valuetext', percent.textContent)
      }
      update(coverage.get(mesh) ?? 100)
      rowsByMesh.set(mesh, update)
      control.oninput = () => {
        if (!selected.has(mesh)) return
        const value = Number(control.value)
        setCoverage(mesh, value)
        update(value)
        if (selected.size === 1) opacity.value = control.value
        draw()
      }
      label.append(title + ' ', control, percent)
      fragment.append(label)
    }
    individual.append(fragment)
  }
  opacity.oninput = () => {
    for (const mesh of selected) {
      setCoverage(mesh, Number(opacity.value))
      rowsByMesh.get(mesh)?.(Number(opacity.value))
    }
    draw()
  }
  const layers = new Map()
  const list = document.createElement('div')
  list.dataset.layers = ''
  const slice = document.createElement('input')
  slice.type = 'range'
  slice.setAttribute('aria-label', 'Pozycja przekroju')
  slice.value = '50'
  slice.disabled = true
  const plane = new T.Plane()
  const bounds = new T.Box3()
  let axis = '', side = 1
  function section(next) {
    axis = next
    slice.disabled = !axis
    if (axis) {
      const position = T.MathUtils.lerp(bounds.min[axis], bounds.max[axis], Number(slice.value)/100)
      plane.normal.set(0,0,0)
      plane.normal[axis] = side
      plane.constant = -position * side
    }
    renderer.clippingPlanes = axis ? [plane] : []
    for (const b of sections) b.setAttribute('aria-pressed',String(b.dataset.axis === axis))
    draw()
  }
  const sections = [['Strzałkowy','x'],['Czołowy','z'],['Poprzeczny','y'],['Bez przekroju','']].map(([label,key]) => {
    const b = action(label, () => section(key))
    b.dataset.axis = key
    return b
  })
  action('Odwróć przekrój', () => { side *= -1; section(axis) })
  slice.oninput = () => section(axis)
  tools.append(slice,list)
  const search = document.createElement('input')
  search.type = 'search'
  search.placeholder = 'Szukaj w załadowanych warstwach'
  search.setAttribute('aria-label', search.placeholder)
  const count = document.createElement('span')
  count.setAttribute('aria-live','polite')
  const results = document.createElement('div')
  results.dataset.meshResults = ''
  const panel = document.createElement('div')
  tools.append(panel)
  let index = [], offset = 0
  const pageSize = 8
  const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  const back = action('Poprzednie wyniki', () => { offset -= pageSize; renderResults() })
  const more = action('Następne wyniki', () => { offset += pageSize; renderResults() })
  panel.append(search,count,back,more,results)
  function renderResults() {
    const terms = fold(search.value).split(' ').filter(Boolean)
    const matches = terms.length ? index.filter(row => terms.every(t => row.key.includes(t))) : index
    if (offset >= matches.length || offset < 0) offset = 0
    count.textContent = ' Wyniki: ' + matches.length
    back.disabled = !offset
    more.disabled = offset + pageSize >= matches.length
    results.replaceChildren()
    for (const {mesh,title} of matches.slice(offset,offset+pageSize)) {
      const item = document.createElement('button')
      item.type = 'button'
      item.textContent = title
      item.onclick = event => {
        hidden.delete(mesh)
        choose(mesh,event.shiftKey)
      }
      item.mesh = mesh
      results.append(item)
    }
    syncResults()
  }
  function syncResults() {
    for (const item of results.children) {
      item.setAttribute('aria-pressed',String(selected.has(item.mesh)))
      item.title = hidden.has(item.mesh) ? 'Przywróć i zaznacz' : 'Zaznacz strukturę'
    }
  }
  search.oninput = () => { offset = 0; renderResults() }
  search.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      results.firstElementChild?.click()
    }
  }
  function prepareLayer(key, label, root, json) {
    // Reused glTF meshes may share loader associations. Map each scene occurrence
    // in preorder, including one renderable per primitive on multi-part nodes.
    const nodes = []
    function visit(id) {
      const node = json.nodes[id]
      if (node.mesh !== undefined) {
        for (const primitive of json.meshes[node.mesh].primitives) {
          if (primitive.mode === undefined || primitive.mode >= 4) nodes.push(id)
        }
      }
      for (const child of node.children || []) visit(child)
    }
    for (const id of json.scenes[json.scene ?? 0].nodes) visit(id)
    let actual = 0
    root.traverse(o => { if (o.isMesh) actual++ })
    if (actual !== nodes.length) {
      release(root)
      throw Error('Scene node count mismatch '+actual+' / '+nodes.length)
    }
    const incoming = new T.Box3().setFromObject(root).getBoundingSphere(new T.Sphere())
    if (!(incoming.radius > 0) || ![...incoming.center.toArray(),incoming.radius].every(Number.isFinite)) {
      release(root)
      throw Error('Invalid layer bounds')
    }
    return {key,label,root,nodes}
  }
  function addLayer({key,label,root,nodes}, append) {
    // Keep the current scene until the replacement has been decoded and validated.
    if (!append) clear()
    isolated = false
    if (!model) {
      model = new T.Group()
      scene.add(model)
    }
    model.add(root)
    layers.set(key, root)
    let serial = 0
    root.traverse(mesh => {
      if (!mesh.isMesh) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const name = mesh.userData.name || mesh.name || mesh.parent?.name || 'Siatka'
      const title = label + ' · ' + name.replaceAll('_',' ') + ' · ' + (++serial)
      const node = nodes[serial-1]
      index.push({mesh, node, layer:key, title, key:fold(title + ' ' + key + ' ' + mesh.name + ' ' + (mesh.parent?.name || ''))})
    })
    renderResults()
    bounds.setFromObject(model)
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Usuń warstwę · ' + label
    remove.onclick = () => {
      if (button.disabled) return
      if (layers.size === 1) return box.querySelector('[data-clear]').click()
      root.traverse(mesh => {
        selected.delete(mesh)
        hidden.delete(mesh)
        if (originals.has(mesh)) {
          materials(mesh).forEach(m => m.dispose())
          mesh.material = originals.get(mesh)
          originals.delete(mesh)
        }
      })
      if (!selected.size) isolated = false
      index = index.filter(row => row.layer !== key)
      renderResults()
      model.remove(root)
      release(root)
      layers.delete(key)
      remove.remove()
      refresh()
      bounds.setFromObject(model)
      section(axis)
    }
    list.append(remove)
    section(axis)
  }
  const ray = new T.Raycaster()
  // Cache world bounds per occurrence, since several nodes can share a geometry.
  const pickBounds = new WeakMap()
  function nearestVisible() {
    const candidates = []
    for (const mesh of pickable) {
      if (!mesh.visible) continue
      const local = mesh.geometry.boundingBox
      if (local && !mesh.isSkinnedMesh && !mesh.isInstancedMesh && !mesh.morphTargetInfluences) {
        let entry = pickBounds.get(mesh)
        if (!entry || !entry.matrix.equals(mesh.matrixWorld) || entry.local !== local) {
          entry = {matrix: mesh.matrixWorld.clone(), local, box: local.clone().applyMatrix4(mesh.matrixWorld)}
          pickBounds.set(mesh, entry)
        }
        if (!ray.ray.intersectsBox(entry.box)) continue
      }
      candidates.push(mesh)
    }
    return ray.intersectObjects(candidates,false).find(hit =>
      hit.object.isMesh && hit.object.visible && (!axis || plane.distanceToPoint(hit.point) >= 0)
    )?.object
  }
  canvas.addEventListener('pointerdown', e => { start = e.isPrimary ? e : null })
  canvas.addEventListener('pointercancel', e => {
    if (start?.pointerId === e.pointerId) start = null
  })
  canvas.addEventListener('pointerup', e => {
    if (!model || !start || start.pointerId !== e.pointerId ||
        Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>5) return
    start = null
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    camera.updateMatrixWorld()
    model.updateMatrixWorld()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
    const mesh = nearestVisible()
    choose(mesh,e.shiftKey)
  })
  function choose(mesh,extend) {
    if (!multi.checked && !extend) selected.clear()
    if (mesh) {
      if (selected.has(mesh)) selected.delete(mesh)
      else selected.add(mesh)
    }
    if (!selected.size) isolated = false
    refresh()
    if (mesh) opacity.value = String(coverage.get(mesh) ?? 100)
  }
  function clear() {
    tools.hidden = true
    reset()
    if (!model) return
    scene.remove(model)
    index = []
    results.replaceChildren()
    search.value = ''
    offset = 0
    pickable.length = 0
    layers.clear()
    list.replaceChildren()
    release(model)
    model = null
    side = 1
    slice.value = "50"
    section("")
  }
  function release(root) {
    const resources = new Set()
    root.traverse(o => {
      if (o.geometry) resources.add(o.geometry)
      for (const mat of [].concat(o.material || [])) {
        resources.add(mat)
        for (const v of Object.values(mat)) if (v?.isTexture) resources.add(v)
      }
    })
    resources.forEach(r => r.dispose())
  }
  const button = box.querySelector(':scope > button')
  const overlay = document.createElement('button')
  overlay.type = 'button'
  overlay.textContent = 'Dodaj warstwę'
  button.after(overlay)
  button.onclick = () => load(false)
  overlay.onclick = () => load(true)
  async function load(append, staged = null) {
    const select = box.querySelector('select')
    const system = select.value
    if (append && layers.has(system)) {
      status.textContent = 'Warstwa jest już wczytana.'
      return
    }
    overlay.disabled = select.disabled = true
    button.disabled = true
    status.textContent = 'Wczytywanie modelu…'
    try {
      canvas.hidden = false
      if (!renderer) {
        renderer = new T.WebGLRenderer({canvas, antialias:!limited})
        resize()
        renderer.setClearColor(0x192331)
        controls = new OrbitControls(camera, canvas)
        controls.addEventListener('change', draw)
        observer = new ResizeObserver(resize)
        observer.observe(canvas)
      }
      decoder = new DRACOLoader().setDecoderPath(url('draco/')).setDecoderConfig({type:'js'}).setWorkerLimit(economy ? 1 : 2)
      // Nextcloud 27 permits same-origin scripts but blocks blob workers.
      decoder._initDecoder = async () => {
        decoder.workerSourceURL = url('draco/worker.js')
      }
      const loader = new GLTFLoader().setDRACOLoader(decoder)
      const result = await loader.loadAsync(url('z-anatomy/' + system + '.glb'))
      const layer = prepareLayer(system, select.selectedOptions[0].textContent, result.scene, result.parser.json)
      if (staged) {
        staged.push(layer)
        return true
      }
      const keepCamera = append && layers.size > 0
      addLayer(layer, append)
      refresh()
      const sphere = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere())
      const radius = sphere.radius
      if (!(radius > 0 && Number.isFinite(radius))) throw Error('Invalid bounds')
      if (!keepCamera) {
        controls.target.copy(sphere.center)
        camera.position.copy(sphere.center)
        camera.position.z += 3.2 * radius / Math.min(1, camera.aspect)
      }
      camera.near = radius / 1000
      camera.far = radius * 100
      camera.updateProjectionMatrix()
      controls.update()
      draw()
      tools.hidden = false
      status.textContent = 'Obróć przeciągnięciem. Kliknij strukturę, aby ją zaznaczyć.'
      return true
    } catch (error) {
      if (!model) canvas.hidden = true
      status.textContent = 'Nie udało się wyświetlić modelu. Sprawdź WebGL i dostęp do plików atlasu.'
      console.error(error)
      return false
    } finally {
      decoder?.dispose()
      overlay.disabled = select.disabled = button.disabled = false
    }
  }
  // Only metadata is fetched while searching. Load geometry on explicit selection.
  const globalPanel = document.createElement('div')
  const query = document.createElement('input')
  query.placeholder = 'Szukaj we wszystkich układach Z-Anatomy'
  query.setAttribute('aria-label',query.placeholder)
  const summary = document.createElement('span')
  summary.setAttribute('aria-live','polite')
  const matches = document.createElement('div')
  matches.dataset.globalResults = ''
  const previous = document.createElement('button')
  const next = document.createElement('button')
  previous.type = next.type = 'button'
  previous.textContent = 'Wstecz'
  next.textContent = 'Dalej'
  globalPanel.append(query,summary,previous,next,matches)
  tools.before(globalPanel)
  const systemMenu = box.querySelector('select')
  const labels = new Map(Array.from(systemMenu.options,o => [o.value,o.textContent]))
  let catalog, pending, page = 0
  async function lookup() {
    const terms = fold(query.value).split(' ').filter(Boolean)
    matches.replaceChildren()
    previous.hidden = next.hidden = true
    summary.textContent = ''
    if (!terms.length) return
    if (!catalog) {
      if (pending) return
      pending = true
      try {
        const response = await fetch(url('z-anatomy/structures.json'))
        if (!response.ok) throw Error()
        catalog = (await response.json()).map(([layer,node,name,alias]) => {
          if (!labels.has(layer) || !Number.isInteger(node)) throw Error()
          const title = labels.get(layer)+' · '+name.replaceAll('_',' ')+' · #'+node
          return {layer,node,title,key:fold(title+' '+alias+' '+layer)}
        })
      } catch {
        summary.textContent = 'Nie udało się pobrać indeksu. Spróbuj ponownie.'
        return
      } finally { pending = false }
      return lookup()
    }
    const rows = catalog.filter(row => terms.every(t => row.key.includes(t)))
    summary.textContent = ' Wyniki: '+rows.length
    previous.hidden = page === 0
    next.hidden = (page+1)*pageSize >= rows.length
    for (const row of rows.slice(page*pageSize,(page+1)*pageSize)) {
      const item = document.createElement('button')
      item.type = 'button'
      item.textContent = row.title
      item.onclick = async event => {
        if (button.disabled) return
        if (!layers.has(row.layer)) {
          systemMenu.value = row.layer
          await load(true)
          if (!layers.has(row.layer)) return
        }
        const group = index.filter(x => x.layer === row.layer && x.node === row.node)
        if (!group.length) {
          status.textContent = 'Nie znaleziono struktury w tej wersji modelu.'
          return
        }
        if (!multi.checked && !event.shiftKey) selected.clear()
        for (const {mesh} of group) {
          hidden.delete(mesh)
          selected.add(mesh)
        }
        opacity.value = String(coverage.get(group[0].mesh) ?? 100)
        refresh()
      }
      matches.append(item)
    }
  }
  previous.onclick = () => { page--; lookup() }
  next.onclick = () => { page++; lookup() }
  query.oninput = () => { page = 0; lookup() }
  query.onkeydown = event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      matches.firstElementChild?.click()
    }
  }
  lookup()
  // Three local slots per Nextcloud account. Never persist patient data or free text.
  const owner = OC.getCurrentUser?.()?.uid
  if (owner) {
    const shelf = document.createElement('details')
    const heading = document.createElement('summary')
    heading.textContent = 'Moje widoki na tym urządzeniu'
    shelf.append(heading)
    tools.before(shelf)
    const select = box.querySelector('select')
    const systems = Array.from(select.options, o => o.value)
    const meshes = () => {
      const result = []
      model.traverse(o => { if (o.isMesh) result.push(o) })
      return result
    }
    function capture() {
      return {
        layers: [...layers.keys()], axis, side, slice: Number(slice.value),
        camera: camera.position.toArray(), target: controls.target.toArray(),
        isolated, multi: multi.checked, opacity: Number(opacity.value),
        states: meshes().map(m => [m.name, selected.has(m), hidden.has(m), coverage.get(m) ?? 100])
      }
    }
    function validateView(v) {
      const vector = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)
      if (!Array.isArray(v.layers) || !v.layers.length || !v.layers.every(k => systems.includes(k)) ||
          new Set(v.layers).size !== v.layers.length || !vector(v.camera) || !vector(v.target) ||
          !['','x','y','z'].includes(v.axis) || ![1,-1].includes(v.side) ||
          !Number.isFinite(v.slice) || !Array.isArray(v.states)) throw Error()
      if (![v.multi,v.isolated].every(x => typeof x === 'boolean') ||
          !Number.isFinite(v.opacity) || v.opacity < 5 || v.opacity > 100 ||
          v.slice < 0 || v.slice > 100 || !v.states.every(row =>
            Array.isArray(row) && typeof row[0] === 'string' &&
            typeof row[1] === 'boolean' && typeof row[2] === 'boolean' &&
            Number.isFinite(row[3]) && row[3] >= 5 && row[3] <= 100)) throw Error()
    }
    async function restore(v) {
      validateView(v)
      const prefix = layers.size <= v.layers.length && [...layers.keys()].every((k,i) => k === v.layers[i])
      const all = prefix && model ? meshes() : []
      const staged = []
      const previous = select.value
      try {
        for (const key of v.layers.slice(prefix ? layers.size : 0)) {
          select.value = key
          if (!await load(false, staged)) throw Error()
          staged.at(-1).root.traverse(m => { if (m.isMesh) all.push(m) })
        }
        if (all.length !== v.states.length || all.some((m,i) => m.name !== v.states[i][0])) throw Error()
      } catch (error) {
        select.value = previous
        for (const layer of staged) release(layer.root)
        if (!model) canvas.hidden = true
        throw error
      }
      if (prefix && model) reset()
      staged.forEach((layer,i) => addLayer(layer,prefix || i > 0))
      if (staged.length) {
        const radius = bounds.getBoundingSphere(new T.Sphere()).radius
        camera.near = radius / 1000
        camera.far = radius * 100
        camera.updateProjectionMatrix()
        tools.hidden = false
      }
      // Clone only materials that need per-mesh changes before applying saved values.
      all.forEach((m,i) => { if (v.states[i][3] !== 100) selected.add(m) })
      refresh()
      selected.clear()
      all.forEach((m,i) => {
        const [,picked,invisible,value] = v.states[i]
        if (value !== 100) setCoverage(m,value)
        if (picked) selected.add(m)
        if (invisible) hidden.add(m)
      })
      multi.checked = v.multi
      opacity.value = v.opacity
      isolated = Boolean(v.isolated)
      camera.position.fromArray(v.camera)
      controls.target.fromArray(v.target)
      controls.update()
      side = v.side
      slice.value = v.slice
      section(v.axis)
      refresh()
    }
    for (let slot = 1; slot <= 3; slot++) {
      const key = JSON.stringify(['z-atlas-v1',location.pathname,owner,slot])
      const row = document.createElement('div')
      shelf.append(row)
      const preview = document.createElement('p')
      preview.dataset.viewPreview = String(slot)
      preview.setAttribute('aria-live', 'polite')
      row.append(preview)
      function describeView() {
        const title = 'Widok ' + slot + ' · '
        try {
          const raw = localStorage.getItem(key)
          if (raw === null) {
            preview.textContent = title + 'Puste miejsce'
            return
          }
          const v = JSON.parse(raw)
          validateView(v)
          const parts = [v.layers.map(k => labels.get(k) || k).join(', '),
            'Zaznaczono: ' + v.states.filter(r => r[1]).length,
            'Ukryto: ' + v.states.filter(r => r[2]).length,
            'Zmienione krycie: ' + v.states.filter(r => r[3] < 100).length]
          if (v.isolated) parts.push('Izolacja')
          parts.push({x:'Strzałkowy', y:'Poprzeczny', z:'Czołowy', '':'Bez przekroju'}[v.axis])
          preview.textContent = title + parts.join(' · ')
        } catch {
          preview.textContent = title + 'Nie można odczytać widoku'
        }
      }
      describeView()
      window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) describeView()
      })
      for (const label of ['Zapisz','Odtwórz','Usuń']) {
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = label + ' widok ' + slot
        row.append(b)
        b.onclick = async () => {
          if (button.disabled) return
          try {
            if (label === 'Zapisz') {
              if (!model) { status.textContent = 'Najpierw wczytaj model.'; return }
              localStorage.setItem(key,JSON.stringify(capture()))
              describeView()
              status.textContent = 'Zapisano widok ' + slot
            } else if (label === 'Usuń') {
              localStorage.removeItem(key)
              describeView()
              status.textContent = 'Usunięto widok ' + slot
            } else {
              const data = localStorage.getItem(key)
              if (!data) { status.textContent = 'Brak zapisanego widoku.'; return }
              await restore(JSON.parse(data))
            }
          } catch {
            status.textContent = 'Nie udało się wykonać operacji. Sprawdź pamięć przeglądarki i wersję modeli.'
          }
        }
      }
    }
  }
  box.querySelector('[data-clear]').onclick = () => {
    if (button.disabled) return
    clear()
    observer?.disconnect()
    controls?.dispose()
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
    renderer?.dispose()
    renderer = null
    canvas.hidden = true
    status.textContent = ''
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
else init()
