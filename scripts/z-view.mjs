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
  function draw() { renderer.render(scene, camera) }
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
    model.traverse(mesh => {
      if (!mesh.isMesh) return
      mesh.visible = !hidden.has(mesh) && (!isolated || selected.has(mesh))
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
    status.textContent = 'Zaznaczono: ' + selected.size + ' · Ukryto: ' + hidden.size +
      (selected.size ? ' · ' + Array.from(selected, m => m.name || m.parent?.name || 'Siatka').slice(0,4).join(', ') : '')
    draw()
  }
  function reset() {
    for (const [mesh, source] of originals) {
      materials(mesh).forEach(m => m.dispose())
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
  action('Ukryj', () => {
    selected.forEach(mesh => hidden.add(mesh))
    selected.clear()
    isolated = false
    refresh()
  })
  action('Izoluj', () => { if (selected.size) isolated = true; refresh() })
  action('Pokaż wszystkie', () => { hidden.clear(); isolated = false; refresh() })
  action('Resetuj widok struktur', reset)
  opacity.oninput = () => {
    for (const mesh of selected) materials(mesh).forEach((m,i) => {
      const base = [].concat(originals.get(mesh))[i]
      m.opacity = base.opacity * Number(opacity.value) / 100
      m.transparent = base.transparent || m.opacity < 1
      m.depthWrite = base.depthWrite && m.opacity === 1
      m.needsUpdate = true
    })
    draw()
  }
  const ray = new T.Raycaster()
  canvas.addEventListener('pointerdown', e => { start = e.isPrimary ? e : null })
  canvas.addEventListener('pointerup', e => {
    if (!model || !start || start.pointerId !== e.pointerId ||
        Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>5) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
    const mesh = ray.intersectObject(model,true).find(hit => hit.object.isMesh && hit.object.visible)?.object
    if (!multi.checked && !e.shiftKey) selected.clear()
    if (mesh) {
      if (selected.has(mesh)) selected.delete(mesh)
      else selected.add(mesh)
    }
    if (!selected.size) isolated = false
    refresh()
    if (mesh) opacity.value = String(100*materials(mesh)[0].opacity/([].concat(originals.get(mesh))[0].opacity || 1))
  })
  function clear() {
    tools.hidden = true
    reset()
    if (!model) return
    scene.remove(model)
    const resources = new Set()
    model.traverse(o => {
      if (o.geometry) resources.add(o.geometry)
      for (const mat of [].concat(o.material || [])) {
        resources.add(mat)
        for (const v of Object.values(mat)) if (v?.isTexture) resources.add(v)
      }
    })
    resources.forEach(r => r.dispose())
    model = null
    draw()
  }
  const button = box.querySelector(':scope > button')
  button.onclick = async () => {
    button.disabled = true
    status.textContent = 'Wczytywanie modelu…'
    try {
      canvas.hidden = false
      if (!renderer) {
        renderer = new T.WebGLRenderer({canvas, antialias:true})
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
        renderer.setClearColor(0x192331)
        controls = new OrbitControls(camera, canvas)
        controls.addEventListener('change', draw)
        observer = new ResizeObserver(() => {
          camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
          camera.updateProjectionMatrix()
          renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
          draw()
        })
        observer.observe(canvas)
      }
      clear()
      decoder = new DRACOLoader().setDecoderPath(url('draco/')).setDecoderConfig({type:'js'}).setWorkerLimit(2)
      // Nextcloud 27 permits same-origin scripts but blocks blob workers.
      decoder._initDecoder = async () => {
        decoder.workerSourceURL = url('draco/worker.js')
      }
      const loader = new GLTFLoader().setDRACOLoader(decoder)
      const system = box.querySelector('select').value
      const result = await loader.loadAsync(url('z-anatomy/' + system + '.glb'))
      model = result.scene
      scene.add(model)
      const sphere = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere())
      const radius = sphere.radius
      if (!(radius > 0 && Number.isFinite(radius))) throw Error('Invalid bounds')
      controls.target.copy(sphere.center)
      camera.position.copy(sphere.center)
      camera.position.z += 3.2 * radius / Math.min(1, camera.aspect)
      camera.near = radius / 1000
      camera.far = radius * 100
      camera.updateProjectionMatrix()
      controls.update()
      draw()
      tools.hidden = false
      status.textContent = 'Obróć przeciągnięciem. Kliknij strukturę, aby ją zaznaczyć.'
    } catch (error) {
      clear()
      status.textContent = 'Nie udało się wyświetlić modelu. Sprawdź WebGL i dostęp do plików atlasu.'
      console.error(error)
    } finally {
      decoder?.dispose()
      button.disabled = false
    }
  }
  box.querySelector('[data-clear]').onclick = () => {
    if (button.disabled) return
    clear()
    observer?.disconnect()
    controls?.dispose()
    renderer?.dispose()
    renderer = null
    canvas.hidden = true
    status.textContent = ''
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
else init()
