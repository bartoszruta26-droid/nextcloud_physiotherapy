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
  function clear() {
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
  const button = box.querySelector('button')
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
      status.textContent = 'Obróć przeciągnięciem. Przybliż gestem lub kółkiem myszy.'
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
