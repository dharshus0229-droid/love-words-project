import * as THREE from 'three'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'

// Every phrase floats in a cloud, then flies to its place and builds the portrait.
const W = 1200, LINE = 6.2, SIZE = 6.8

const vertex = `
attribute vec3 iFrom; attribute vec4 iBox, iUv; attribute vec2 iSeed;
uniform float uT; varying vec2 vUv, vPhoto; varying float vP, vSeed;
uniform vec2 uSize;
void main() {
  float start = 2.0 + iSeed.y * 9.0 + iSeed.x * 1.5;
  float p = smoothstep(0.0, 1.0, clamp((uT - start) / 4.0, 0.0, 1.0));
  vec3 to = vec3(iBox.xy - uSize * 0.5, 0.0);
  float a = uT * 0.12 * (0.5 + iSeed.x);
  vec3 from = iFrom;
  from.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * from.xz;
  vec3 c = mix(from, to, p);
  float swirl = sin(p * 3.14159);
  c.x += swirl * 220.0 * cos(iSeed.x * 6.283 + p * 5.0);
  c.z += swirl * 300.0 * sin(iSeed.x * 6.283 + p * 5.0);
  float grow = mix(2.2, 1.0, p);
  c.xy += position.xy * iBox.zw * grow;
  vUv = iUv.xy + uv * iUv.zw;
  vPhoto = (iBox.xy + position.xy * iBox.zw) / uSize;
  vP = p; vSeed = iSeed.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.0);
}`

const fragment = `
uniform sampler2D uAtlas, uPhoto; uniform float uZoom; varying vec2 vUv, vPhoto; varying float vP, vSeed;
void main() {
  float ink = texture2D(uAtlas, vUv).a;
  float lum = dot(texture2D(uPhoto, vPhoto).rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 fly = vSeed < 0.82 ? vec3(1.0, 0.45, 0.72) : vec3(0.55, 1.0, 0.8);
  vec3 done = vec3(0.41 + lum * 0.59);
  float doneA = clamp(pow(lum, 1.15) * 1.25, 0.035, 1.0);
  float k = smoothstep(0.75, 1.0, vP);
  float z = smoothstep(1.2, 5.0, uZoom) * k;
  doneA = mix(doneA, max(doneA, 0.45), z);
  float a = ink * mix(0.75, doneA, k);
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(fly, done, k), a);
}`

function makeAtlas(stacks) {
  const c = document.createElement('canvas')
  c.width = c.height = 4096
  const g = c.getContext('2d')
  g.fillStyle = '#fff'; g.textBaseline = 'middle'
  let x = 0, y = 0
  const H = 128
  const cells = languages.map((item) => {
    g.font = `600 72px ${stacks[item.font] || 'serif'}`
    const w = Math.min(Math.ceil(g.measureText(item.text).width) + 24, 2048)
    if (x + w > c.width) { x = 0; y += H }
    g.fillText(item.text, x + 12, y + H / 2, w - 24)
    const cell = { uv: [x / 4096, 1 - (y + H) / 4096, w / 4096, H / 4096], ratio: w / H }
    x += w
    return cell
  })
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 16
  return { t, cells }
}

export async function start(root) {
  const [stacks, photo] = await Promise.all([loadFonts(), new THREE.TextureLoader().loadAsync('/myphoto.webp')])
  const H = Math.round(W * photo.image.height / photo.image.width)
  const atlas = makeAtlas(stacks)

  const from = [], box = [], uvs = [], seed = []
  let n = 0
  for (let y = LINE / 2; y < H; y += LINE) {
    let x = -Math.random() * 20
    while (x < W) {
      const cell = atlas.cells[(n * 7 + Math.floor(n / 117)) % 117]
      const h = SIZE * 128 / 72, w = h * cell.ratio
      const cy = H - y
      box.push(x + w / 2, cy, w, h)
      uvs.push(...cell.uv)
      const r = 150 + Math.pow(Math.random(), 0.6) * 1500, a = Math.random() * Math.PI * 2
      from.push(Math.cos(a) * r, (Math.random() - 0.5) * 500, Math.sin(a) * r * 0.8)
      seed.push(Math.random(), cy / H)
      x += w - 1
      n++
    }
  }

  const geo = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(1, 1)
  geo.index = plane.index
  geo.setAttribute('position', plane.getAttribute('position'))
  geo.setAttribute('uv', plane.getAttribute('uv'))
  const add = (name, data, size) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(data), size))
  add('iFrom', from, 3); add('iBox', box, 4); add('iUv', uvs, 4); add('iSeed', seed, 2)
  geo.instanceCount = n

  const uniforms = { uT: { value: 0 }, uZoom: { value: 1 }, uAtlas: { value: atlas.t }, uPhoto: { value: photo }, uSize: { value: new THREE.Vector2(W, H) } }
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false }))
  mesh.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(mesh)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(0x000000)
  root.appendChild(renderer.domElement)
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 20000)

  const hud = document.createElement('div')
  hud.style.cssText = 'position:fixed;left:16px;top:16px;color:#fff;font:14px/1.5 sans-serif;pointer-events:none'
  const replay = document.createElement('button')
  replay.textContent = 'Replay'
  replay.style.cssText = 'position:fixed;right:16px;bottom:16px;padding:8px 16px;background:#000;color:#fff;border:1px solid #777;border-radius:6px'
  root.append(hud, replay)

  let fit = 1, t0 = performance.now()
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    fit = Math.max(H, W / camera.aspect) / 2 / Math.tan(19 * Math.PI / 180) * 1.04
  }
  addEventListener('resize', resize); resize()
  replay.onclick = () => { t0 = performance.now() }

  // wheel or pinch zooms toward the pointer, drag moves, double-click resets
  let zoom = 1, panX = 0, panY = 0
  const el2 = renderer.domElement
  el2.style.touchAction = 'none'
  const unit = () => (2 * fit * Math.tan(19 * Math.PI / 180)) / zoom / innerHeight
  const zoomAt = (px, py, factor) => {
    const before = unit()
    zoom = THREE.MathUtils.clamp(zoom * factor, 1, 14)
    const diff = before - unit()
    panX += (px - innerWidth / 2) * diff
    panY -= (py - innerHeight / 2) * diff
    if (zoom === 1) panX = panY = 0
  }
  el2.addEventListener('wheel', (e) => {
    e.preventDefault()
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015))
  }, { passive: false })
  const points = new Map()
  el2.addEventListener('pointerdown', (e) => { el2.setPointerCapture(e.pointerId); points.set(e.pointerId, e) })
  const release = (e) => points.delete(e.pointerId)
  el2.addEventListener('pointerup', release)
  el2.addEventListener('pointercancel', release)
  el2.addEventListener('pointermove', (e) => {
    const old = points.get(e.pointerId)
    if (!old) return
    const other = [...points.values()].find((q) => q.pointerId !== e.pointerId)
    points.set(e.pointerId, e)
    if (other) {
      const d0 = Math.hypot(old.clientX - other.clientX, old.clientY - other.clientY)
      const d1 = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY)
      if (d0 > 0) zoomAt((e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2, d1 / d0)
    } else {
      panX -= (e.clientX - old.clientX) * unit()
      panY += (e.clientY - old.clientY) * unit()
    }
  })
  el2.addEventListener('dblclick', () => { zoom = 1; panX = panY = 0 })

  renderer.setAnimationLoop(() => {
    const t = (performance.now() - t0) / 1000
    uniforms.uT.value = t
    const e = THREE.MathUtils.smoothstep(t, 2, 16)
    const az = (1 - e) * 0.7, el = (1 - e) * 0.45, d = fit * (1.25 - 0.25 * e) / zoom
    camera.position.set(panX + Math.sin(az) * Math.cos(el) * d, panY + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d)
    camera.lookAt(panX, panY, 0)
    uniforms.uZoom.value = zoom
    hud.textContent = `${Math.round(n * THREE.MathUtils.clamp((t - 2) / 13, 0, 1)).toLocaleString()} / ${n.toLocaleString()} sentences · 117 languages`
    renderer.render(scene, camera)
  })
}