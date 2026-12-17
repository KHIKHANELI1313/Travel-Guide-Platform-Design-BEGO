import { useEffect, useRef, useState } from "react"
import { Layers, LocateFixed, MapPin, Minus, Plus, X } from "lucide-react"
import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, MOUSE, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SphereGeometry,
  Spherical, SRGBColorSpace, TOUCH, Vector2, Vector3, WebGLRenderer,
} from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { INNER_BORDERS_D, OUTLINE_D } from "@/components/georgiaMapGeo"
import { MONUMENTS, type Monument, type MonumentKind } from "@/data/monuments"
import { REGIONS, type RegionId } from "@/travelword/regions"
import { MONUMENT_PHOTOS } from "@/travelword/servicePhotos"
import { model, type Parts } from "./HeritageMap3D"

// The Georgia page's map in the style of a satellite map: real imagery draped over real relief, roads and borders,
// Georgian names, the monuments as small 3D models and a strip of photos underneath. Built on three.js alone.

/* ---------- the area covered: a block of web-mercator tiles at zoom 8 ---------- */
const Z = 8
const X0 = 155
const Y0 = 93
const COLS = 7
const ROWS = 4
const WIDTH = 1400
const DEPTH = (WIDTH * ROWS) / COLS
/** scene units per metre, with the relief raised 3.5 times so it reads from above */
const RISE = (WIDTH / 815_000) * 3.5

/** lon/lat → 0…1 across the block */
function uv(lon: number, lat: number): [number, number] {
  const n = 2 ** Z
  const rad = (lat * Math.PI) / 180
  return [
    (((lon + 180) / 360) * n - X0) / COLS,
    (((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n - Y0) / ROWS,
  ]
}
const ground = (lon: number, lat: number) => {
  const [u, v] = uv(lon, lat)
  return new Vector3((u - 0.5) * WIDTH, 0, (v - 0.5) * DEPTH)
}

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services"
const imagery = (z: number, x: number, y: number) => `${ESRI}/World_Imagery/MapServer/tile/${z}/${y}/${x}`
const roads = (z: number, x: number, y: number) => `${ESRI}/Reference/World_Transportation/MapServer/tile/${z}/${y}/${x}`
const terrain = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`

/** loads every tile of the block at a zoom level and hands each one, with its place, to `draw` */
function loadTiles(z: number, url: (z: number, x: number, y: number) => string, draw: (img: HTMLImageElement, col: number, row: number) => void) {
  const k = 2 ** (z - Z)
  const jobs: Array<Promise<boolean>> = []
  for (let row = 0; row < ROWS * k; row++) {
    for (let col = 0; col < COLS * k; col++) {
      jobs.push(new Promise((done) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.onload = () => { draw(img, col, row); done(true) }
        img.onerror = () => done(false)
        img.src = url(z, X0 * k + col, Y0 * k + row)
      }))
    }
  }
  return Promise.all(jobs)
}

/* ---------- names on the map ---------- */
type Tone = "country" | "capital" | "city" | "town" | "abroad" | "state" | "sea" | "park" | "peak"
/** [name, lon, lat, tone] — in order of importance: a name that would cover an earlier one is left out */
const NAMES: Array<[string, number, number, Tone]> = [
  ["საქართველო", 43.45, 42.12, "country"],
  ["თბილისი", 44.79, 41.72, "capital"],
  ["ბათუმი", 41.64, 41.65, "city"], ["ქუთაისი", 42.7, 42.27, "city"], ["სოხუმი", 41.02, 43.0, "city"],
  ["რუსთავი", 45.0, 41.55, "city"], ["ზუგდიდი", 41.87, 42.51, "city"], ["გორი", 44.11, 41.98, "city"],
  ["თელავი", 45.47, 41.92, "city"], ["ახალციხე", 42.99, 41.64, "city"], ["ფოთი", 41.67, 42.15, "city"],
  ["რუსეთი", 44.0, 43.75, "state"], ["თურქეთი", 41.6, 40.45, "state"], ["სომხეთი", 44.6, 40.4, "state"],
  ["აზერბაიჯანი", 46.7, 40.5, "state"], ["შავი ზღვა", 39.5, 42.2, "sea"],
  ["მყინვარწვერი", 44.52, 42.7, "peak"], ["შხარა", 43.11, 43.0, "peak"],
  ["ვლადიკავკაზი", 44.68, 43.02, "abroad"], ["ნალჩიკი", 43.62, 43.49, "abroad"], ["გროზნო", 45.69, 43.32, "abroad"],
  ["მახაჩყალა", 47.5, 42.98, "abroad"], ["სოჭი", 39.73, 43.59, "abroad"], ["ტრაპიზონი", 39.72, 41.0, "abroad"],
  ["რიზე", 40.52, 41.02, "abroad"], ["გიუმრი", 43.85, 40.79, "abroad"], ["განჯა", 46.36, 40.68, "abroad"],
  ["მესტია", 42.73, 43.05, "town"], ["სტეფანწმინდა", 44.64, 42.66, "town"], ["ბორჯომი", 43.38, 41.84, "town"],
  ["მცხეთა", 44.72, 41.84, "town"], ["სიღნაღი", 45.92, 41.62, "town"], ["ოზურგეთი", 42.0, 41.92, "town"],
  ["ამბროლაური", 43.16, 42.52, "town"], ["გაგრა", 40.26, 43.28, "town"], ["ცხინვალი", 43.97, 42.22, "town"],
  ["ქობულეთი", 41.78, 41.82, "town"], ["გუდაური", 44.48, 42.48, "town"], ["ახალქალაქი", 43.49, 41.41, "town"],
  ["ზესტაფონი", 43.05, 42.11, "town"], ["ხაშური", 43.6, 41.99, "town"], ["სენაკი", 42.07, 42.27, "town"],
  ["მარნეული", 44.81, 41.48, "town"], ["გურჯაანი", 45.8, 41.74, "town"], ["ყვარელი", 45.81, 41.95, "town"],
  ["ახმეტა", 45.21, 42.03, "town"], ["დუშეთი", 44.7, 42.08, "town"], ["ჭიათურა", 43.28, 42.29, "town"],
  ["ონი", 43.44, 42.58, "town"], ["მარტვილი", 42.38, 42.41, "town"], ["ოჩამჩირე", 41.47, 42.71, "town"],
  ["გალი", 41.74, 42.63, "town"], ["ახალი ათონი", 40.82, 43.09, "town"], ["ნინოწმინდა", 43.59, 41.26, "town"],
  ["წალკა", 44.09, 41.59, "town"], ["ომალო", 45.63, 42.37, "town"],
  ["თუშეთის ეროვნული პარკი", 45.55, 42.45, "park"], ["ბორჯომ-ხარაგაულის ეროვნული პარკი", 43.2, 41.93, "park"],
  ["ზაქათალა", 46.64, 41.63, "abroad"], ["შაქი", 47.17, 41.19, "abroad"], ["ართვინი", 41.82, 41.18, "abroad"],
  ["ვანაძორი", 44.49, 40.81, "abroad"],
]

const TONE: Record<Tone, string> = {
  country: "text-lg font-bold sm:text-2xl",
  capital: "text-[15px] font-bold sm:text-lg",
  city: "text-xs font-bold sm:text-sm",
  town: "text-[11px] font-medium sm:text-xs",
  abroad: "text-[11px] font-medium text-white/85 sm:text-xs",
  state: "text-sm font-semibold tracking-[0.2em] text-white/70",
  sea: "text-sm italic tracking-[0.2em] text-[#B9CDF5]",
  park: "text-[11px] font-semibold text-[#A8E6A1] sm:text-xs",
  peak: "text-[11px] font-medium sm:text-xs",
}
const DOTTED: Tone[] = ["capital", "city", "town", "abroad"]
/** the camera distance within which a tone is shown at all */
const SEEN_WITHIN: Partial<Record<Tone, number>> = { town: 1000, park: 1400 }

const KIND: Record<MonumentKind, string> = { church: "ტაძარი · მონასტერი", fortress: "ციხე-სიმაგრე", bridge: "ხიდი" }
const KIND_FILTERS: Array<[MonumentKind, string]> = [["church", "ტაძრები"], ["fortress", "ციხეები"], ["bridge", "ხიდები"]]
const STRIP = MONUMENTS.filter((m) => MONUMENT_PHOTOS[m.en])

const sized = (url: string, width: number) => url.replace(/\/\d+px-/, `/${width}px-`)
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (t: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, t))

/** the region borders and the outline (georgiaMapGeo's 1200×720 units back to lon/lat) */
function drawBorders(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const trace = (d: string) => {
    ctx.beginPath()
    for (const [, cmd, x, y] of d.matchAll(/([MLZ])\s*(-?[\d.]+)?[\s,]*(-?[\d.]+)?/g)) {
      if (cmd === "Z") { ctx.closePath(); continue }
      const [u, v] = uv((Number(x) - 60) / 150 + 39.75, 43.75 - (Number(y) - 110) / 205)
      if (cmd === "M") ctx.moveTo(u * w, v * h)
      else ctx.lineTo(u * w, v * h)
    }
    ctx.stroke()
  }
  const k = w / 3584
  ctx.lineJoin = "round"
  ctx.setLineDash([10 * k, 8 * k])
  ctx.strokeStyle = "rgba(255,255,255,0.55)"
  ctx.lineWidth = 2 * k
  trace(INNER_BORDERS_D)
  ctx.setLineDash([])
  ctx.strokeStyle = "rgba(0,0,0,0.35)"
  ctx.lineWidth = 9 * k
  trace(OUTLINE_D)
  ctx.strokeStyle = "rgba(255,255,255,0.95)"
  ctx.lineWidth = 3.5 * k
  trace(OUTLINE_D)
}

type View = { theta: number; phi: number; r: number; target: Vector3 }
interface Api {
  zoom: (k: number) => void
  home: () => void
  tilt: () => void
  focus: (m: Monument) => void
  filter: (k: Set<MonumentKind>) => void
  layers: (on: boolean) => void
}

export default function SatelliteMap({ onOpenRegion }: { onOpenRegion: (id: RegionId) => void }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const nameRefs = useRef<Array<HTMLSpanElement | null>>([])
  const tipRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLUListElement>(null)
  const api = useRef<Api | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "offline" | "nowebgl">("loading")
  const [hovered, setHovered] = useState<Monument | null>(null)
  const [selected, setSelected] = useState<Monument | null>(null)
  const [layers, setLayers] = useState(true)
  const [tilted, setTilted] = useState(true)
  const [kinds, setKinds] = useState<Set<MonumentKind>>(() => new Set(["church", "fortress", "bridge"]))
  const selectedRef = useRef<Monument | null>(null)
  selectedRef.current = selected
  const layersRef = useRef(true)
  layersRef.current = layers

  useEffect(() => api.current?.filter(kinds), [kinds])
  useEffect(() => api.current?.layers(layers), [layers])

  // the strip follows the monument picked on the map (scrolls the strip only, never the page)
  useEffect(() => {
    const list = stripRef.current
    const item = selected && list?.querySelector<HTMLElement>(`[data-m="${CSS.escape(selected.en)}"]`)
    if (list && item) list.scrollTo({ left: item.offsetLeft - list.clientWidth / 2 + item.clientWidth / 2, behavior: "smooth" })
  }, [selected])

  useEffect(() => {
    const box = boxRef.current!
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true })
    } catch {
      setStatus("nowebgl")
      return
    }
    let dead = false
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.domElement.className = "block h-full w-full"
    box.prepend(renderer.domElement)

    const scene = new Scene()
    scene.background = new Color("#1d2a48")
    const camera = new PerspectiveCamera(34, 1, 1, 9000)
    scene.add(new AmbientLight("#ffffff", 2))
    const sun = new DirectionalLight("#fff4df", 1.7)
    sun.position.set(-500, 600, 250)
    scene.add(sun)

    /* ---------- the ground: imagery, then roads and borders as a second skin over the same relief ---------- */
    // phones get coarser imagery and relief: a quarter of the download, the texture memory and the triangles
    const small = window.matchMedia("(max-width: 767px)").matches || renderer.capabilities.maxTextureSize < 4096
    const zoom = small ? Z : Z + 1
    const tile = 256
    const sheet = () => {
      const canvas = document.createElement("canvas")
      canvas.width = COLS * tile * 2 ** (zoom - Z)
      canvas.height = ROWS * tile * 2 ** (zoom - Z)
      const ctx = canvas.getContext("2d")!
      const texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
      return { canvas, ctx, texture }
    }
    const photo = sheet()
    photo.ctx.fillStyle = "#33452f"
    photo.ctx.fillRect(0, 0, photo.canvas.width, photo.canvas.height)
    const over = sheet()

    const geometry = new PlaneGeometry(WIDTH, DEPTH, COLS * (small ? 40 : 80), ROWS * (small ? 40 : 80))
    geometry.rotateX(-Math.PI / 2)
    const land = new Mesh(geometry, new MeshLambertMaterial({ map: photo.texture }))
    const skin = new Mesh(geometry, new MeshBasicMaterial({
      map: over.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }))
    scene.add(land, skin)

    // tiles arrive one by one; the texture is re-uploaded a few times a second, not once per tile
    const stale = new Set<CanvasTexture>()
    const flush = () => { stale.forEach((t) => { t.needsUpdate = true }); stale.clear() }
    const flusher = window.setInterval(flush, 250)

    /* ---------- relief ---------- */
    const dem = document.createElement("canvas")
    dem.width = COLS * tile
    dem.height = ROWS * tile
    const demCtx = dem.getContext("2d", { willReadFrequently: true })!
    let heights: Uint8ClampedArray | null = null
    const heightAt = (x: number, z: number) => {
      if (!heights) return 0
      const px = clamp(Math.round((x / WIDTH + 0.5) * (dem.width - 1)), 0, dem.width - 1)
      const py = clamp(Math.round((z / DEPTH + 0.5) * (dem.height - 1)), 0, dem.height - 1)
      const i = (py * dem.width + px) * 4
      return Math.max(0, heights[i] * 256 + heights[i + 1] + heights[i + 2] / 256 - 32768) * RISE
    }

    /* ---------- the monuments ---------- */
    const parts: Parts = {
      stone: new MeshStandardMaterial({ color: "#FBF4E2", roughness: 0.85, emissive: "#3a3426" }),
      roof: new MeshStandardMaterial({ color: "#C0552F", roughness: 0.7, emissive: "#2a0f05" }),
      edge: new LineBasicMaterial({ color: "#2b1d0e" }),
    }
    const hitShape = new SphereGeometry(14, 8, 6)
    const hitSkin = new MeshBasicMaterial({ visible: false })
    const placed = MONUMENTS.map((m) => {
      const group: Group = model(m.kind, parts)
      const hit = new Mesh(hitShape, hitSkin)
      hit.position.y = 8
      hit.userData.monument = m
      group.add(hit)
      group.position.copy(ground(m.lon, m.lat))
      scene.add(group)
      return { m, group, hit, grow: 1 }
    })

    const names = NAMES.map(([, lon, lat, tone]) => ({ at: ground(lon, lat), tone }))

    /* ---------- camera ---------- */
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.screenSpacePanning = false
    controls.zoomToCursor = true
    controls.minDistance = 90
    controls.maxDistance = 3200
    controls.maxPolarAngle = 1.15
    controls.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
    controls.touches = { ONE: null, TWO: TOUCH.DOLLY_PAN } // one finger scrolls the page
    renderer.domElement.style.touchAction = "pan-y"

    const view = (): View => {
      const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      return { theta: s.theta, phi: s.phi, r: s.radius, target: controls.target.clone() }
    }
    const place = (v: View) => {
      controls.target.copy(v.target)
      camera.position.copy(v.target).add(new Vector3().setFromSpherical(new Spherical(v.r, v.phi, v.theta)))
      camera.lookAt(v.target)
    }
    /** wide screens see the whole block; narrow ones are fitted to Georgia's width */
    const home = (): View => ({
      theta: 0,
      phi: 0.36,
      r: camera.aspect >= 1.2 ? Math.min(DEPTH / 0.7, WIDTH / (0.68 * camera.aspect)) : 900 / (0.61 * camera.aspect),
      target: ground(camera.aspect >= 1.2 ? 43.15 : 43.4, 42.0),
    })
    let fly: { from: View; to: View; t0: number; dur: number } | null = null
    const flyTo = (to: View, dur = 1500) => {
      if (still) { fly = null; place(to); return }
      fly = { from: view(), to, t0: performance.now(), dur }
    }
    let orbit = false // circles the picked monument until the visitor takes over
    controls.addEventListener("start", () => { fly = null; orbit = false })

    const resize = () => {
      const { width, height } = box.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    resize()
    place({ ...home(), phi: 0.02 }) // starts flat, like a paper map; the intro tilts it into relief
    const ro = new ResizeObserver(resize)
    ro.observe(box)

    /* ---------- pointer ---------- */
    const raycaster = new Raycaster()
    const pointer = new Vector2(9, 9)
    let pointerMoved = false
    let hover: Monument | null = null
    let down: { x: number; y: number } | null = null
    const onMove = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect()
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      pointerMoved = true
    }
    const pick = () => {
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(placed.filter((p) => p.group.visible).map((p) => p.hit), false)[0]
      const m = (hit?.object.userData.monument as Monument | undefined) ?? null
      if (m !== hover) {
        hover = m
        setHovered(m)
        renderer.domElement.style.cursor = m ? "pointer" : "grab"
      }
    }
    const focus = (m: Monument) => {
      const p = placed.find((q) => q.m === m)!
      setSelected(m)
      setTilted(true)
      orbit = !still
      flyTo({ theta: view().theta, phi: 0.95, r: 190, target: p.group.position.clone().setY(0) })
    }
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; onMove(e) }
    const onUp = (e: PointerEvent) => {
      const click = down && e.button === 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 6
      down = null
      if (!click) return
      onMove(e)
      pick()
      if (hover) focus(hover)
      else setSelected(null)
    }
    const onLeave = () => { pointer.set(9, 9); pointerMoved = true }
    renderer.domElement.addEventListener("pointermove", onMove)
    renderer.domElement.addEventListener("pointerdown", onDown)
    renderer.domElement.addEventListener("pointerup", onUp)
    renderer.domElement.addEventListener("pointerleave", onLeave)
    // the mouse wheel keeps scrolling the page; Ctrl + wheel zooms the map
    const onWheel = (e: WheelEvent) => { if (!e.ctrlKey) e.stopPropagation() }
    box.addEventListener("wheel", onWheel, { capture: true })

    api.current = {
      zoom: (k) => { const v = view(); orbit = false; flyTo({ ...v, r: clamp(v.r * k, controls.minDistance, controls.maxDistance) }, 450) },
      home: () => { orbit = false; setSelected(null); setTilted(true); flyTo(home()) },
      tilt: () => {
        const v = view()
        const next = v.phi < 0.3
        orbit = false
        setTilted(next)
        flyTo({ ...v, phi: next ? 0.9 : 0.02, theta: next ? v.theta : 0 }, 900)
      },
      focus,
      filter: (k) => { for (const p of placed) p.group.visible = k.has(p.m.kind) },
      layers: (on) => { skin.visible = on },
    }

    /* ---------- names: placed over the canvas each frame, the less important giving way ---------- */
    const at = new Vector3()
    const placeNames = (width: number, height: number, r: number) => {
      const taken: Array<[number, number, number, number]> = []
      names.forEach((n, i) => {
        const el = nameRefs.current[i]
        if (!el) return
        const dot = DOTTED.includes(n.tone)
        at.copy(n.at).setY(heightAt(n.at.x, n.at.z) + 2).project(camera)
        const x = ((at.x + 1) / 2) * width
        const y = ((1 - at.y) / 2) * height
        const w = el.offsetWidth
        const h = el.offsetHeight
        const left = dot ? x - 4 : x - w / 2
        const top = y - h / 2
        const shown = layersRef.current && at.z < 1 && r <= (SEEN_WITHIN[n.tone] ?? Infinity)
          && left > -w / 2 && left < width - w / 2 && top > 0 && top < height - h
          && !taken.some(([a, b, c, d]) => left < c && left + w > a && top < d && top + h > b)
        el.style.visibility = shown ? "visible" : "hidden"
        if (!shown) return
        taken.push([left - 3, top - 1, left + w + 3, top + h + 1])
        el.style.transform = `translate(${left}px, ${top}px)`
      })
    }

    /* the loop runs only while the map is on screen */
    let raf = 0
    let running = false
    let introduced = false
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (fly) {
        const k = ease(clamp((now - fly.t0) / fly.dur, 0, 1))
        const { from, to } = fly
        place({
          theta: from.theta + (to.theta - from.theta) * k,
          phi: from.phi + (to.phi - from.phi) * k,
          r: from.r + (to.r - from.r) * k,
          target: from.target.clone().lerp(to.target, k),
        })
        if (k >= 1) fly = null
      } else if (orbit && selectedRef.current) {
        const v = view()
        place({ ...v, theta: v.theta + 0.0025 })
      }
      controls.update()

      // panning stays over the map
      const dx = clamp(controls.target.x, -WIDTH / 2, WIDTH / 2) - controls.target.x
      const dz = clamp(controls.target.z, -DEPTH / 2, DEPTH / 2) - controls.target.z
      controls.target.x += dx; camera.position.x += dx
      controls.target.z += dz; camera.position.z += dz
      camera.updateMatrixWorld()

      if (pointerMoved) { pointerMoved = false; pick() }
      const chosen = selectedRef.current
      for (const p of placed) {
        p.grow += ((p.m === chosen ? 2 : p.m === hover ? 1.5 : 1) - p.grow) * 0.15
        p.group.position.y = heightAt(p.group.position.x, p.group.position.z)
        // models keep about the same size on screen, growing a little as the camera comes near
        const s = 0.95 * (camera.position.distanceTo(p.group.position) / 1100) ** 0.8 * p.grow
        p.group.scale.setScalar(s)
        p.group.rotation.y = p.m === chosen && !still ? now / 1400 : 0.35
      }

      const { width, height } = renderer.domElement.getBoundingClientRect()
      placeNames(width, height, view().r)
      const tip = tipRef.current
      const tipFor = hover && placed.find((p) => p.m === hover)
      if (tip && tipFor) {
        at.copy(tipFor.group.position)
        at.y += 30 * tipFor.group.scale.y
        at.project(camera)
        tip.style.transform = `translate(${((at.x + 1) / 2) * width}px, ${((1 - at.y) / 2) * height}px) translate(-50%, -100%)`
      }
      renderer.render(scene, camera)
    }

    // nothing is downloaded until the map is nearly on screen
    let requested = false
    const load = () => {
      requested = true
      void loadTiles(Z, terrain, (img, col, row) => demCtx.drawImage(img, col * tile, row * tile)).then(() => {
        if (dead) return
        heights = demCtx.getImageData(0, 0, dem.width, dem.height).data
        const position = geometry.attributes.position
        for (let i = 0; i < position.count; i++) position.setY(i, heightAt(position.getX(i), position.getZ(i)))
        position.needsUpdate = true
        geometry.computeVertexNormals()
        geometry.computeBoundingSphere()
      })
      void loadTiles(zoom, imagery, (img, col, row) => {
        photo.ctx.drawImage(img, col * tile, row * tile)
        stale.add(photo.texture)
      }).then((results) => {
        if (dead) return
        flush()
        setStatus(results.some(Boolean) ? "ready" : "offline")
      })
      // roads first, then the borders over them
      void loadTiles(zoom, roads, (img, col, row) => {
        over.ctx.drawImage(img, col * tile, row * tile)
        stale.add(over.texture)
      }).then(() => {
        if (dead) return
        drawBorders(over.ctx, over.canvas.width, over.canvas.height)
        over.texture.needsUpdate = true
      })
    }

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !requested) load()
      const visible = entry.intersectionRatio >= 0.15
      if (visible && !running) {
        running = true
        if (!introduced) { introduced = true; flyTo(home(), 2600) }
        raf = requestAnimationFrame(frame)
      } else if (!visible && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }, { threshold: [0, 0.15] })
    io.observe(box)

    return () => {
      dead = true
      window.clearInterval(flusher)
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
      box.removeEventListener("wheel", onWheel, { capture: true })
      controls.dispose()
      scene.traverse((o) => {
        if (o instanceof Mesh || o instanceof LineSegments) {
          o.geometry.dispose()
          for (const mat of [o.material].flat()) mat.dispose()
        }
      })
      photo.texture.dispose()
      over.texture.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // the map comes and goes with the sections; browsers allow only a few contexts
      renderer.domElement.remove()
      api.current = null
    }
  }, [])

  const toggle = (k: MonumentKind) => setKinds((prev) => {
    const next = new Set(prev)
    if (next.has(k)) { if (next.size > 1) next.delete(k) } else next.add(k)
    return next
  })
  const region = selected && REGIONS.find((r) => r.areas.includes(selected.area))
  const picture = selected && MONUMENT_PHOTOS[selected.en]
  const button = "flex h-9 w-9 cursor-pointer items-center justify-center text-white transition-colors hover:bg-white/15"

  return (
    <section data-no-reveal aria-label="საქართველოს სატელიტური 3D რუკა" className="bg-[#2B2C2F] text-white">
      <div ref={boxRef} className="relative h-[62svh] min-h-[400px] cursor-grab select-none overflow-hidden bg-[#1d2a48] sm:h-[78svh]">
        {/* names */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {NAMES.map(([name, , , tone], i) => (
            <span
              key={name} ref={(el) => { nameRefs.current[i] = el }} style={{ visibility: "hidden" }}
              className={`absolute left-0 top-0 flex items-center gap-1 whitespace-nowrap leading-tight [text-shadow:0_0_3px_rgba(0,0,0,0.95),0_1px_2px_rgba(0,0,0,0.9)] ${TONE[tone]}`}
            >
              {DOTTED.includes(tone) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white ring-1 ring-black/60" />}
              {tone === "peak" && "▲"}
              {name}
            </span>
          ))}
        </div>

        {status !== "ready" && (
          <p role="status" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 px-4 py-2 text-center text-sm">
            {status === "loading" && "რუკა იტვირთება…"}
            {status === "offline" && "სატელიტური სურათები ვერ ჩაიტვირთა — შეამოწმეთ ინტერნეტი."}
            {status === "nowebgl" && "ამ ბრაუზერში 3D რუკა ვერ ჩაირთო (WebGL მიუწვდომელია)."}
          </p>
        )}

        {/* the hovered monument's name */}
        <div ref={tipRef} className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#202124] shadow-lg transition-opacity ${hovered ? "opacity-100" : "opacity-0"}`}>
          {hovered?.ka}
        </div>

        {/* which monuments stand on the map */}
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5">
          {KIND_FILTERS.map(([k, label]) => (
            <button
              key={k} type="button" aria-pressed={kinds.has(k)} onClick={() => toggle(k)}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold shadow-md transition-colors ${
                kinds.has(k) ? "bg-white text-[#202124]" : "bg-black/65 text-white/80 hover:bg-black/80"
              }`}
            >
              {label} ({MONUMENTS.filter((m) => m.kind === k).length})
            </button>
          ))}
        </div>

        {/* view controls */}
        <div className="absolute bottom-7 right-3 flex flex-col items-center gap-1.5">
          <button type="button" onClick={() => api.current?.home()} aria-label="საწყისი ხედი" className={`${button} rounded-lg bg-black/80`}>
            <LocateFixed className="h-5 w-5" />
          </button>
          <div className="overflow-hidden rounded-lg bg-black/80">
            <button type="button" onClick={() => api.current?.zoom(0.65)} aria-label="მიახლოება" className={button}><Plus className="h-5 w-5" /></button>
            <span className="mx-2 block h-px bg-white/25" />
            <button type="button" onClick={() => api.current?.zoom(1.5)} aria-label="დაშორება" className={button}><Minus className="h-5 w-5" /></button>
          </div>
          <button type="button" onClick={() => api.current?.tilt()} aria-pressed={tilted} className={`${button} rounded-lg bg-black/80 text-xs font-bold`}>
            {tilted ? "2D" : "3D"}
          </button>
        </div>

        <p className="pointer-events-none absolute bottom-1 left-2 right-14 truncate text-[9px] text-white/75 drop-shadow">
          <span className="hidden sm:inline">გადააადგილე მარცხენა ღილაკით, მოატრიალე მარჯვენათი, Ctrl + ბორბალი — მასშტაბი · </span>
          Imagery © Esri, Maxar, Earthstar Geographics · Elevation: AWS Terrain Tiles · Borders: geoBoundaries CC BY 4.0
        </p>

        {/* the picked monument */}
        {selected && (
          <article className="absolute inset-x-2 bottom-6 mr-12 flex cursor-auto overflow-hidden rounded-xl bg-white text-[#202124] shadow-2xl motion-safe:animate-[tw-rise_0.4s_ease-out_backwards] sm:inset-x-auto sm:bottom-auto sm:left-3 sm:top-14 sm:mr-0 sm:block sm:w-72">
            {picture && <img src={sized(picture.photo, 500)} alt={selected.ka} className="w-24 shrink-0 object-cover sm:h-36 sm:w-full" />}
            <button type="button" onClick={() => setSelected(null)} aria-label="დახურვა" className="absolute right-1.5 top-1.5 cursor-pointer rounded-full bg-white/90 p-1 shadow hover:bg-white">
              <X className="h-4 w-4" />
            </button>
            <div className="min-w-0 p-2.5 pr-8 sm:p-3.5">
              <h3 className="text-sm font-bold leading-snug sm:text-base">{selected.ka}</h3>
              <p className="mt-0.5 text-xs text-[#5f6368]">{KIND[selected.kind]} · {region?.name}</p>
              {picture && <p className="mt-1 truncate text-[9px] text-[#5f6368]">ფოტო: {picture.credit}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {region && !region.occupied ? (
                  <button type="button" onClick={() => onOpenRegion(region.id)} className="cursor-pointer rounded-full bg-[#1677FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-600">
                    {region.name}: ძეგლები
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-rose-700">ოკუპირებული ტერიტორია</span>
                )}
                <a
                  href={`https://www.openstreetmap.org/?mlat=${selected.lat}&mlon=${selected.lon}#map=15/${selected.lat}/${selected.lon}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-bold hover:bg-gray-50"
                >
                  <MapPin className="h-3.5 w-3.5" /> რუკაზე
                </a>
              </div>
            </div>
          </article>
        )}
      </div>

      {/* the photo strip */}
      <div className="flex gap-3 px-3 py-3">
        <button
          type="button" onClick={() => setLayers((v) => !v)} aria-pressed={layers}
          className={`flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 text-xs font-semibold transition-colors sm:h-[104px] sm:w-[104px] ${
            layers ? "border-white bg-white/15" : "border-transparent bg-white/5 text-white/60"
          }`}
        >
          <Layers className="h-6 w-6" /> შრეები
        </button>
        <ul ref={stripRef} className="relative flex min-w-0 flex-1 gap-3 overflow-x-auto [scrollbar-width:thin]">
          {STRIP.map((m) => (
            <li key={m.en} data-m={m.en} className="shrink-0">
              <button
                type="button" onClick={() => api.current?.focus(m)} aria-pressed={selected === m}
                className={`group relative block h-24 w-40 cursor-pointer overflow-hidden rounded-xl sm:h-[104px] sm:w-52 ${selected === m ? "ring-2 ring-inset ring-white" : ""}`}
              >
                <img src={sized(MONUMENT_PHOTOS[m.en].photo, 330)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/85 to-transparent px-2 pb-1 pt-4 text-left text-[11px] font-semibold">{m.ka}</span>
                {selected === m && <span className="pointer-events-none absolute inset-0 rounded-xl border-[3px] border-white" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
