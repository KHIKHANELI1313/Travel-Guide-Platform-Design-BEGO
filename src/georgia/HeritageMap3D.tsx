import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Bridge, Castle, Church, ChevronUp, Landmark, Layers, LoaderCircle, LocateFixed, MapPin, Minus, Plus, Route, Search, X } from "lucide-react"
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry, Fog,
  Group, HemisphereLight, LineBasicMaterial, LineSegments, Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial,
  MirroredRepeatWrapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RingGeometry, Scene, Spherical, SRGBColorSpace, TextureLoader, TorusGeometry,
  TOUCH, Vector2, Vector3, WebGLRenderer, type Texture,
} from "three"
import { MapControls } from "three/examples/jsm/controls/MapControls.js"
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js"
import { Line2 } from "three/examples/jsm/lines/Line2.js"
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { AREAS, INNER_BORDERS_D, OUTLINE_D } from "@/components/georgiaMapGeo"
import { MONUMENTS, type Monument, type MonumentKind } from "@/data/monuments"
import { REGIONS, type Region, type RegionId } from "@/travelword/regions"
import { REGION_GUIDES } from "@/travelword/regionGuides"
import { MONUMENT_PHOTOS } from "@/travelword/servicePhotos"
import { AREA_STYLE, H, LABELS, W, px, py, type LabelKind } from "./heritageMapData"
import { REGION_STORIES } from "./regionStories"
import { drawSheet } from "./vintageSheet"

// The Georgia page's 3D map, in the manner of a satellite web map: the real relief of the Caucasus
// (Mapzen terrain tiles) under a cloudless Sentinel-2 picture (EOxCloudless 2017), the borders, the place names,
// and every monument standing on its place as a small model. Drag moves it, the right button (or Ctrl + drag) turns it,
// a click opens the monument's card, and the strip of photos underneath flies to each monument.
// The data files and their licences are in public/georgia3d/ (SOURCES.txt).

const ASSETS = `${import.meta.env.BASE_URL}georgia3d/`
/** the height grid's samples, one every 2 map units (height.bin) */
const GX = 601
const GY = 361
/** metres per map unit across the ground, and the relief's exaggeration */
const M_PER_UNIT = 551
const VERT = 3.2 / M_PER_UNIT
const MODEL_SCALE = 0.85
const HAZE = "#dbe6f1"

type Layer = "satellite" | "vintage"
const KIND: Record<MonumentKind, string> = { church: "ტაძარი · მონასტერი", fortress: "ციხე-სიმაგრე", bridge: "ხიდი" }
const KIND_FILTERS = [["church", "ტაძრები", Church], ["fortress", "ციხეები", Castle], ["bridge", "ხიდები", Bridge]] as const

// label looks: white with a dark halo on the satellite picture, ink on the old map
const LABEL_TEXT: Record<LabelKind, string> = {
  country: "text-lg font-bold tracking-[0.12em] sm:text-2xl",
  capital: "text-sm font-bold sm:text-[15px]",
  sea: "text-sm italic tracking-[0.35em] sm:text-base",
  nation: "text-xs font-semibold uppercase tracking-[0.25em] sm:text-sm",
  city: "text-[12px] font-semibold sm:text-[13px]",
  town: "text-[11px] font-medium sm:text-xs",
  peak: "text-[10px] font-medium sm:text-[11px]",
  foreign: "text-[11px] font-medium opacity-80",
  park: "text-[10px] font-semibold sm:text-[11px]",
}
const CENTRED: LabelKind[] = ["country", "sea", "nation", "peak", "park"]
const OLD_MAP_HIDES: LabelKind[] = ["country", "sea", "nation", "park"] // the old map has its own

const sized = (url: string, width: number) => url.replace(/\/\d+px-/, `/${width}px-`)
const regionOf = (m: Monument) => REGIONS.find((r) => r.areas.includes(m.area))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/* ---------- monument places: close neighbours (Tbilisi's, Mtskheta's) are eased apart so every model stays clickable ---------- */
function places(): Array<{ m: Monument; x: number; y: number }> {
  const pts = MONUMENTS.map((m) => ({ m, x: px(m.lon), y: py(m.lat) }))
  const MIN = 16
  for (let pass = 0; pass < 60; pass++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j].x - pts[i].x
        let dy = pts[j].y - pts[i].y
        let d = Math.hypot(dx, dy)
        if (d >= MIN) continue
        if (d < 0.01) { dx = Math.cos(j); dy = Math.sin(j); d = 1 }
        const push = (MIN - d) / 2
        pts[i].x -= (dx / d) * push; pts[i].y -= (dy / d) * push
        pts[j].x += (dx / d) * push; pts[j].y += (dy / d) * push
      }
    }
  }
  return pts
}

/* ---------- the small models ---------- */
/** the models' materials (SatelliteMap.tsx builds the same models with its own) */
export interface Parts { stone: Material; roof: Material; edge: LineBasicMaterial; water?: Material }

function withEdges(group: Group, geometry: BufferGeometry, material: Material, parts: Parts, at: [number, number, number]) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.castShadow = true
  group.add(mesh)
  const edges = new LineSegments(new EdgesGeometry(geometry, 30), parts.edge)
  edges.position.copy(mesh.position)
  edges.rotation.copy(mesh.rotation)
  group.add(edges)
  return mesh
}

/** a pitched roof along z: a triangle w × h, len long, its base on y = 0 */
function gable(len: number, w: number, h: number) {
  const g = new CylinderGeometry(1, 1, len, 3)
  g.rotateX(Math.PI / 2)
  g.scale(w / 1.732, h / 1.5, 1)
  g.translate(0, h / 3, 0)
  return g
}

export function model(kind: MonumentKind, parts: Parts): Group {
  const g = new Group()
  if (kind === "church") {
    // a Georgian cross-domed church: cross plan with gabled arms, an apse, a tall drum and its conical roof
    withEdges(g, new BoxGeometry(7, 8, 16), parts.stone, parts, [0, 4, 0])
    withEdges(g, new BoxGeometry(14, 7, 6.5), parts.stone, parts, [0, 3.5, 0])
    withEdges(g, gable(16.4, 7.6, 3.4), parts.roof, parts, [0, 8, 0])
    withEdges(g, gable(14.4, 7, 3.2), parts.roof, parts, [0, 7, 0]).rotation.y = Math.PI / 2
    withEdges(g, new CylinderGeometry(3.2, 3.2, 8, 8, 1, false, 0, Math.PI), parts.stone, parts, [0, 4, -8])
    withEdges(g, new CylinderGeometry(3.1, 3.4, 7, 12), parts.stone, parts, [0, 13, 0])
    withEdges(g, new ConeGeometry(3.9, 5.2, 12), parts.roof, parts, [0, 19.1, 0])
    withEdges(g, new BoxGeometry(0.35, 2.4, 0.35), parts.roof, parts, [0, 22.8, 0])
    withEdges(g, new BoxGeometry(1.4, 0.35, 0.35), parts.roof, parts, [0, 23.2, 0])
  } else if (kind === "fortress") {
    // curtain walls with battlements, round corner towers and a square keep
    const wall = (w: number, d: number, x: number, z: number) => {
      withEdges(g, new BoxGeometry(w, 6, d), parts.stone, parts, [x, 3, z])
      const n = Math.round(Math.max(w, d) / 2.4)
      for (let i = 0; i < n; i += 2) {
        const f = (i + 0.5) / n - 0.5
        const along = w > d
        withEdges(g, new BoxGeometry(along ? 1.1 : d + 0.2, 1.2, along ? d + 0.2 : 1.1), parts.stone, parts, [x + (along ? f * w : 0), 6.6, z + (along ? 0 : f * d)])
      }
    }
    wall(18, 1.6, 0, -7); wall(18, 1.6, 0, 7); wall(1.6, 14, -9, 0); wall(1.6, 14, 9, 0)
    for (const [x, z] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) {
      withEdges(g, new CylinderGeometry(2.4, 2.7, 10, 10), parts.stone, parts, [x, 5, z])
      withEdges(g, new ConeGeometry(3, 3.4, 10), parts.roof, parts, [x, 11.7, z])
    }
    withEdges(g, new BoxGeometry(6.5, 18, 6.5), parts.stone, parts, [-2, 9, -1])
    withEdges(g, new ConeGeometry(5, 4.4, 4), parts.roof, parts, [-2, 20.2, -1]).rotation.y = Math.PI / 4
  } else {
    // a stone arch with its piers over a strip of river
    withEdges(g, new TorusGeometry(7.5, 1.8, 8, 28, Math.PI), parts.stone, parts, [0, 0, 0])
    withEdges(g, new BoxGeometry(4.5, 1.6, 5), parts.stone, parts, [-9.5, 0.8, 0])
    withEdges(g, new BoxGeometry(4.5, 1.6, 5), parts.stone, parts, [9.5, 0.8, 0])
    const water = new Mesh(new BoxGeometry(4, 0.2, 12), parts.water ?? parts.stone)
    water.position.set(0, 0.1, 0)
    g.add(water)
  }
  return g
}

/* ---------- the component ---------- */
interface Placed { m: Monument; group: Group; at: Vector3; delay: number; hover: number }
interface Api {
  zoom: (k: number) => void
  home: () => void
  north: () => void
  tilt: (on: boolean) => void
  focus: (m: Monument) => void
  flyRegion: (r: Region) => void
  highlight: (r: Region | null) => void
  filter: (k: Set<MonumentKind>) => void
  layer: (l: Layer) => void
}

export default function HeritageMap3D({ onOpenRegion, onOpenGuide }: { onOpenRegion: (id: RegionId) => void; onOpenGuide: (id: RegionId) => void }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const needleRef = useRef<SVGSVGElement>(null)
  const stripRef = useRef<HTMLUListElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  const creditRef = useRef<HTMLParagraphElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const labelEls = useRef<Array<HTMLDivElement | null>>([])
  const api = useRef<Api | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
  const [hovered, setHovered] = useState<Monument | null>(null)
  const [selected, setSelected] = useState<Monument | null>(null)
  const [regionSel, setRegionSel] = useState<Region | null>(null)
  const [kinds, setKinds] = useState<Set<MonumentKind>>(() => new Set(["church", "fortress", "bridge"]))
  const [layer, setLayer] = useState<Layer>("satellite")
  const [is3D, setIs3D] = useState(true)
  const [query, setQuery] = useState("")
  const [hint, setHint] = useState<string | null>(null)
  const [oldMapThumb, setOldMapThumb] = useState("")
  // the scene reads these on every frame or once it has loaded
  const selectedRef = useRef<Monument | null>(null)
  selectedRef.current = selected
  const kindsRef = useRef(kinds)
  kindsRef.current = kinds
  const layerRef = useRef(layer)
  layerRef.current = layer

  useEffect(() => api.current?.filter(kinds), [kinds])
  useEffect(() => api.current?.layer(layer), [layer])
  useEffect(() => api.current?.highlight(regionSel), [regionSel])

  // the layer button's picture of the old map
  useEffect(() => {
    let alive = true
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => {
      const c = document.createElement("canvas")
      c.width = 240
      c.height = 144
      const ctx = c.getContext("2d")
      if (!ctx || !alive) return
      drawSheet(ctx, 0.2)
      setOldMapThumb(c.toDataURL("image/jpeg", 0.8))
    })
    return () => { alive = false }
  }, [])

  // keep the picked region, or the region of the picked monument, in sight in the strip
  useEffect(() => {
    const ul = stripRef.current
    const id = regionSel?.id ?? (selected && regionOf(selected)?.id)
    const li = id && ul?.querySelector<HTMLElement>(`[data-region="${id}"]`)
    if (ul && li) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.offsetWidth / 2, behavior: "smooth" })
  }, [selected, regionSel])

  useEffect(() => {
    const box = boxRef.current!
    let disposed = false
    let teardown = () => {}
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setStatus("failed")
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    renderer.domElement.className = "block h-full w-full"
    box.prepend(renderer.domElement)

    // phones get the lighter picture and a coarser mesh
    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    Promise.all([
      fetch(`${ASSETS}height.bin`).then((r) => { if (!r.ok) throw new Error("height.bin"); return r.arrayBuffer() }),
      new TextureLoader().loadAsync(`${ASSETS}satellite-${small ? 2048 : 3072}.webp`),
      document.fonts?.ready,
    ]).then(([buffer, satTex]) => {
      if (disposed) { satTex.dispose(); return }
      teardown = build(new Int16Array(buffer), satTex)
      setStatus("ready")
    }).catch(() => { if (!disposed) setStatus("failed") })

    function build(grid: Int16Array, satTex: Texture): () => void {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      /* ---------- the ground: heights in scene units, the relief tapered to sea level at the sheet's edges ---------- */
      const taper = (x: number, y: number) => {
        const t = clamp(Math.min(x, W - x, y, H - y) / 30, 0, 1)
        return t * t * (3 - 2 * t)
      }
      const ground = (x: number, y: number) => {
        const gx = clamp((x / W) * (GX - 1), 0, GX - 1.001)
        const gy = clamp((y / H) * (GY - 1), 0, GY - 1.001)
        const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, i = y0 * GX + x0
        const metres = (grid[i] * (1 - fx) + grid[i + 1] * fx) * (1 - fy) + (grid[i + GX] * (1 - fx) + grid[i + GX + 1] * fx) * fy
        return Math.max(0, metres) * VERT * taper(x, y)
      }
      const world = (x: number, y: number, lift = 0) => new Vector3(x - W / 2, ground(x, y) + lift, y - H / 2)

      const scene = new Scene()
      const fog = new Fog(HAZE, 900, 2600)
      scene.fog = fog
      const camera = new PerspectiveCamera(34, 1, 1, 9000)

      satTex.colorSpace = SRGBColorSpace
      satTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      satTex.wrapS = satTex.wrapT = MirroredRepeatWrapping // the apron below repeats the picture mirrored
      const step = small ? 2 : 1
      const nx = (GX - 1) / step
      const ny = (GY - 1) / step
      const terrainGeo = new PlaneGeometry(W, H, nx, ny)
      terrainGeo.rotateX(-Math.PI / 2) // rows run north to south, as in the grid
      const pos = terrainGeo.getAttribute("position")
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          const metres = grid[j * step * GX + i * step]
          pos.setY(j * (nx + 1) + i, Math.max(0, metres) * VERT * taper((i / nx) * W, (j / ny) * H))
        }
      }
      terrainGeo.computeVertexNormals()
      const satMat = new MeshLambertMaterial({ map: satTex })
      const terrain = new Mesh(terrainGeo, satMat)
      terrain.receiveShadow = true
      scene.add(terrain)

      // the sheet ends 60–100 km past Georgia; beyond it a flat apron carries the picture mirrored, fading into the haze,
      // so no hard edge shows (the relief is already tapered flat at the sheet's rim)
      const apronGeo = new PlaneGeometry(W * 7, H * 7)
      apronGeo.rotateX(-Math.PI / 2)
      const apronPos = apronGeo.getAttribute("position")
      const apronUv = apronGeo.getAttribute("uv")
      for (let k = 0; k < apronPos.count; k++) apronUv.setXY(k, (apronPos.getX(k) + W / 2) / W, 1 - (apronPos.getZ(k) + H / 2) / H)
      const apron = new Mesh(apronGeo, satMat)
      apron.position.y = -0.6
      scene.add(apron)

      // the old map, drawn when it is first asked for
      let oldMat: MeshLambertMaterial | null = null
      const oldMapMaterial = () => {
        if (!oldMat) {
          const c = document.createElement("canvas")
          c.width = W * 2.5
          c.height = H * 2.5
          drawSheet(c.getContext("2d")!, 2.5)
          const t = new CanvasTexture(c)
          t.colorSpace = SRGBColorSpace
          t.anisotropy = satTex.anisotropy
          t.wrapS = t.wrapT = MirroredRepeatWrapping
          oldMat = new MeshLambertMaterial({ map: t })
        }
        return oldMat
      }

      // light from the south-east, the side the imagery's own shadows fall from
      scene.add(new HemisphereLight("#ffffff", "#5d6b7d", 2.0))
      const sun = new DirectionalLight("#fff2da", 1.9)
      sun.position.set(420, 700, 560)
      sun.castShadow = true
      sun.shadow.mapSize.set(2048, 2048)
      Object.assign(sun.shadow.camera, { left: -760, right: 760, top: 520, bottom: -520, near: 100, far: 2800 })
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.bias = -0.0005
      scene.add(sun)

      /* ---------- borders draped over the relief: the country in white, the regions dashed ---------- */
      const svgRings = (d: string) =>
        new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap((p) => p.subPaths.map((sp) => sp.getPoints()))
      const outlineRings = svgRings(OUTLINE_D)
      const draped = (pts: Vector2[], lift: number) => {
        const out: number[] = []
        pts.forEach((p, k) => {
          if (k > 0) {
            const a = pts[k - 1]
            const n = Math.ceil(a.distanceTo(p) / 2)
            for (let s = 1; s < n; s++) {
              const x = a.x + ((p.x - a.x) * s) / n
              const y = a.y + ((p.y - a.y) * s) / n
              out.push(x - W / 2, ground(x, y) + lift, y - H / 2)
            }
          }
          out.push(p.x - W / 2, ground(p.x, p.y) + lift, p.y - H / 2)
        })
        return out
      }
      const borders = new Group()
      const line = (pts: Vector2[], color: string, width: number, opacity: number, lift: number, order: number, dashed = false) => {
        const g = new LineGeometry()
        g.setPositions(draped(pts, lift))
        const m = new LineMaterial({ color: new Color(color), linewidth: width, transparent: true, opacity, depthWrite: false, dashed, dashSize: 4, gapSize: 3 })
        const l = new Line2(g, m)
        l.renderOrder = order
        if (dashed) l.computeLineDistances()
        borders.add(l)
      }
      // a stretch of outline next to the Black Sea is coastline, not a border
      const coastal = (x: number, y: number) => {
        if (x > px(42.3)) return false
        const gx = Math.round((x / W) * (GX - 1)), gy = Math.round((y / H) * (GY - 1))
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (grid[clamp(gy + dy, 0, GY - 1) * GX + clamp(gx + dx, 0, GX - 1)] < 0) return true
          }
        }
        return false
      }
      const landRuns = (pts: Vector2[]) => {
        const runs: Vector2[][] = []
        let run: Vector2[] = []
        for (let k = 1; k < pts.length; k++) {
          const a = pts[k - 1], b = pts[k]
          if (coastal((a.x + b.x) / 2, (a.y + b.y) / 2)) {
            if (run.length > 1) runs.push(run)
            run = []
          } else {
            if (!run.length) run.push(a)
            run.push(b)
          }
        }
        if (run.length > 1) runs.push(run)
        return runs
      }
      for (const ring of svgRings(INNER_BORDERS_D)) line(ring, "#ffffff", 1, 0.5, 1.1, 1, true)
      for (const run of outlineRings.flatMap(landRuns)) {
        line(run, "#000000", 4.5, 0.3, 1.0, 2)
        line(run, "#ffffff", 2, 0.92, 1.3, 3)
      }
      scene.add(borders)

      /* ---------- the picked region: its outline in blue over the relief ---------- */
      const regionLines = new Group()
      scene.add(regionLines)
      const regionRings = (r: Region) => r.areas.flatMap((id) => svgRings(AREAS.find((a) => a.id === id)!.d))
      const highlight = (r: Region | null) => {
        for (const l of [...regionLines.children] as Line2[]) {
          regionLines.remove(l)
          l.geometry.dispose()
          ;(l.material as LineMaterial).dispose()
        }
        if (!r) return
        for (const ring of regionRings(r)) {
          for (const [color, width, opacity, lift, order] of [["#1a73e8", 9, 0.4, 1.5, 4], ["#8ab4f8", 3, 1, 1.7, 5]] as const) {
            const g = new LineGeometry()
            g.setPositions(draped(ring, lift))
            const l = new Line2(g, new LineMaterial({ color: new Color(color), linewidth: width, transparent: true, opacity, depthWrite: false }))
            l.renderOrder = order
            regionLines.add(l)
          }
        }
      }

      /* ---------- the monuments, west to east so they rise like a wave ---------- */
      const parts: Parts = {
        stone: new MeshStandardMaterial({ color: "#F1E8D2", roughness: 0.85 }),
        roof: new MeshStandardMaterial({ color: "#8C6A44", roughness: 0.8 }),
        edge: new LineBasicMaterial({ color: "#3b2a1a" }),
        water: new MeshStandardMaterial({ color: "#7FA3A8", roughness: 0.3 }),
      }
      const placed: Placed[] = places()
        .sort((a, b) => a.x - b.x)
        .map(({ m, x, y }, i) => {
          const group = model(m.kind, parts)
          const at = world(x, y)
          group.position.copy(at)
          group.rotation.y = ((x * 7 + y * 3) % 60) / 60 - 0.5 // a little variety
          group.traverse((o) => { o.userData.monument = m })
          scene.add(group)
          return { m, group, at, delay: i * 45, hover: 1 }
        })
      const hitList = placed.flatMap((p) => p.group.children.filter((c): c is Mesh => c instanceof Mesh))

      const marker = new Mesh(
        new RingGeometry(10, 13, 40),
        new MeshBasicMaterial({ color: "#1a73e8", transparent: true, opacity: 0.95, side: DoubleSide, depthTest: false }),
      )
      marker.rotation.x = -Math.PI / 2
      marker.renderOrder = 10
      marker.visible = false
      scene.add(marker)

      /* ---------- the place names ---------- */
      const labelAt = LABELS.map((l) => world(px(l.lon), py(l.lat), 2))
      const labelSize = LABELS.map((_, i) => {
        const el = labelEls.current[i]?.firstElementChild as HTMLElement | null | undefined
        return el ? [el.offsetWidth, el.offsetHeight] : [0, 0]
      })
      const labelShown = LABELS.map(() => false)
      let labelsOn = false

      /* ---------- the camera: a home view fitted to the country, flights between views ---------- */
      const controls = new MapControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.08
      controls.screenSpacePanning = false
      controls.zoomToCursor = true
      controls.minDistance = 150
      controls.maxDistance = 2600
      controls.maxPolarAngle = 1.3
      controls.touches = { ONE: null, TWO: TOUCH.DOLLY_PAN } // one finger scrolls the page, two move and zoom the map
      renderer.domElement.style.touchAction = "pan-y"
      renderer.domElement.style.cursor = "grab"

      const fitPoints = [
        ...outlineRings.flat().map((p) => world(p.x, p.y)),
        ...placed.map((q) => q.at.clone().setY(q.at.y + 22 * MODEL_SCALE)),
      ]
      const homePhi = () => (camera.aspect < 1 ? 0.62 : 0.82)
      type View = { theta: number; phi: number; r: number; target: Vector3 }
      /** the radius and target that frame the whole country, below the search box */
      const home = (): View => {
        const probe = camera.clone()
        const narrow = camera.aspect < 1
        // on phones the country sits above the buttons at the bottom right
        const top = narrow ? 0.42 : 0.66
        const bottom = narrow ? -0.3 : -0.86
        const side = narrow ? 0.98 : 0.9
        const phi = homePhi()
        const theta = 0
        let r = 1400
        const target = new Vector3(0, 0, 40)
        const tanHalf = Math.tan(((probe.fov / 2) * Math.PI) / 180)
        const v = new Vector3()
        for (let i = 0; i < 8; i++) {
          probe.position.copy(target).add(new Vector3().setFromSpherical(new Spherical(r, phi, theta)))
          probe.lookAt(target)
          probe.updateMatrixWorld()
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
          for (const q of fitPoints) {
            v.copy(q).project(probe)
            x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
          }
          const right = new Vector3().setFromMatrixColumn(probe.matrixWorld, 0).setY(0).normalize()
          const forward = new Vector3().setFromMatrixColumn(probe.matrixWorld, 1).setY(0).normalize()
          target.addScaledVector(right, ((x0 + x1) / 2) * r * tanHalf * probe.aspect)
          target.addScaledVector(forward, (((y0 + y1) / 2 - (top + bottom) / 2) * r * tanHalf) / Math.cos(phi))
          r *= Math.max((x1 - x0) / (2 * side), (y1 - y0) / (top - bottom))
        }
        return { theta, phi, r, target }
      }
      const view = (): View => {
        const s = new Spherical().setFromVector3(camera.position.clone().sub(controls.target))
        return { theta: s.theta, phi: s.phi, r: s.radius, target: controls.target.clone() }
      }
      const place = (v: View) => {
        controls.target.copy(v.target)
        camera.position.copy(v.target).add(new Vector3().setFromSpherical(new Spherical(v.r, v.phi, v.theta)))
        camera.lookAt(v.target)
      }
      let fly: { from: View; to: View; t0: number; dur: number } | null = null
      const flyTo = (to: View, dur = 1400) => {
        if (still) { place(to); controls.update(); return }
        const from = view()
        // turn the short way round
        while (to.theta - from.theta > Math.PI) to.theta -= Math.PI * 2
        while (to.theta - from.theta < -Math.PI) to.theta += Math.PI * 2
        fly = { from, to, t0: performance.now(), dur }
      }

      let dragging = false
      controls.addEventListener("start", () => { fly = null; dragging = true; renderer.domElement.style.cursor = "grabbing" })
      controls.addEventListener("end", () => { dragging = false; renderer.domElement.style.cursor = hover ? "pointer" : "grab" })

      const resize = () => {
        const { width, height } = box.getBoundingClientRect()
        if (!width || !height) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      resize()
      const ro = new ResizeObserver(resize)
      ro.observe(box)
      {
        const h = home()
        controls.maxDistance = h.r * 1.8
        place({ ...h, phi: 0.05, r: h.r * 1.3 }) // starts from straight above; the intro tilts it
      }

      /* ---------- pointer: hover shows the name, a click (not a drag) picks the monument ---------- */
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
      const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; onMove(e) }
      const onUp = (e: PointerEvent) => {
        if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return }
        down = null
        onMove(e)
        pick()
        if (hover) { setRegionSel(null); setSelected(hover); focus(hover) } else setSelected(null)
      }
      const onLeave = () => { pointer.set(9, 9); pointerMoved = true }
      renderer.domElement.addEventListener("pointermove", onMove)
      renderer.domElement.addEventListener("pointerdown", onDown)
      renderer.domElement.addEventListener("pointerup", onUp)
      renderer.domElement.addEventListener("pointerleave", onLeave)

      // like an embedded web map: the wheel keeps scrolling the page, Ctrl + wheel zooms; one finger scrolls, two move
      let hintTimer = 0
      const showHint = (text: string) => {
        setHint(text)
        window.clearTimeout(hintTimer)
        hintTimer = window.setTimeout(() => setHint(null), 1400)
      }
      const onWheel = (e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) return
        e.stopPropagation()
        showHint("მასშტაბისთვის გამოიყენე Ctrl + თაგვის ბორბალი")
      }
      let touchStart: { x: number; y: number } | null = null
      const onTouchStart = (e: TouchEvent) => { touchStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null }
      const onTouchMove = (e: TouchEvent) => {
        if (touchStart && e.touches.length === 1 && Math.hypot(e.touches[0].clientX - touchStart.x, e.touches[0].clientY - touchStart.y) > 14) {
          touchStart = null
          showHint("რუკის გადასაადგილებლად გამოიყენე ორი თითი")
        }
      }
      box.addEventListener("wheel", onWheel, { capture: true })
      renderer.domElement.addEventListener("touchstart", onTouchStart, { passive: true })
      renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: true })

      const pick = () => {
        raycaster.setFromCamera(pointer, camera)
        const hit = raycaster.intersectObjects(hitList.filter((h) => h.parent!.visible), false)[0]
        const m = (hit?.object.userData.monument as Monument | undefined) ?? null
        if (m !== hover) {
          hover = m
          setHovered(m)
          if (!dragging) renderer.domElement.style.cursor = m ? "pointer" : "grab"
        }
      }
      const focus = (m: Monument) => {
        const p = placed.find((q) => q.m === m)!
        const v = view()
        flyTo({ theta: v.theta, phi: Math.max(0.35, Math.min(v.phi, 0.9)), r: Math.min(v.r, 340), target: p.at.clone() })
        setIs3D(true)
      }

      /** flies to the region and frames it whole */
      const flyRegion = (r: Region) => {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
        for (const ring of regionRings(r)) {
          for (const p of ring) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
        }
        const v = view()
        const dist = clamp(Math.max((x1 - x0) / (0.55 * camera.aspect), (y1 - y0) / 0.7) * 1.1, controls.minDistance * 1.4, controls.maxDistance)
        const target = world((x0 + x1) / 2, (y0 + y1) / 2)
        flyTo({ theta: v.theta, phi: Math.max(0.35, Math.min(v.phi, 0.8)), r: dist, target })
        setIs3D(true)
      }

      let theLayer: Layer = "satellite"
      const setLayerNow = (l: Layer) => {
        theLayer = l
        terrain.material = apron.material = l === "vintage" ? oldMapMaterial() : satMat
        borders.visible = l === "satellite"
        fog.color.set(l === "vintage" ? "#efe4c6" : HAZE)
      }
      api.current = {
        zoom: (k) => { const v = view(); flyTo({ ...v, r: clamp(v.r * k, controls.minDistance, controls.maxDistance) }, 450) },
        home: () => { setIs3D(true); flyTo(home()) },
        north: () => flyTo({ ...view(), theta: 0 }, 700),
        tilt: (on) => { const v = view(); flyTo({ ...v, phi: on ? homePhi() : 0.03, theta: on ? v.theta : 0 }, 900) },
        focus: (m) => { setSelected(m); setRegionSel(null); focus(m) },
        flyRegion,
        highlight,
        filter: (k) => { for (const p of placed) p.group.visible = k.has(p.m.kind) },
        layer: setLayerNow,
      }
      api.current.filter(kindsRef.current)
      setLayerNow(layerRef.current)

      /* ---------- the loop, only while the map is on screen ---------- */
      let raf = 0
      let running = false
      let introAt = 0
      const v3 = new Vector3()
      const boxes: number[] = []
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
          if (k >= 1) { fly = null; controls.update(); pointerMoved = true } // whatever is under the pointer now
        } else {
          controls.update()
          // keep the view over the sheet
          const t = controls.target
          const cx = clamp(t.x, -W / 2 + 40, W / 2 - 40)
          const cz = clamp(t.z, -H / 2 + 40, H / 2 - 40)
          if (cx !== t.x || cz !== t.z) {
            camera.position.x += cx - t.x
            camera.position.z += cz - t.z
            t.x = cx
            t.z = cz
          }
        }
        const dist = camera.position.distanceTo(controls.target)
        fog.near = dist * 1.05
        fog.far = dist * 2.5

        if (pointerMoved) { pointerMoved = false; pick() }
        const chosen = selectedRef.current
        for (const p of placed) {
          const rise = still ? 1 : clamp((now - introAt - 1200 - p.delay) / 650, 0, 1)
          const lift = rise === 1 ? 1 : 1 - (1 - rise) ** 3
          p.hover += ((p.m === hover || p.m === chosen ? 1.35 : 1) - p.hover) * 0.18
          const s = MODEL_SCALE * p.hover
          p.group.scale.set(s, s * Math.max(0.001, lift), s)
        }
        const sel = chosen && placed.find((p) => p.m === chosen)
        marker.visible = !!sel && sel.group.visible
        const r = renderer.domElement.getBoundingClientRect()
        const toScreen = (q: Vector3) => [((q.x + 1) / 2) * r.width, ((1 - q.y) / 2) * r.height]
        if (sel) {
          marker.position.set(sel.at.x, sel.at.y + 0.6, sel.at.z)
          marker.scale.setScalar(1 + Math.sin(now / 260) * 0.08)
        }
        // the red pin over the picked monument, the name over the hovered one
        const pin = pinRef.current
        if (pin) {
          const show = !!sel && sel.group.visible && v3.copy(sel.at).setY(sel.at.y + 30 * MODEL_SCALE * sel.hover).project(camera).z < 1
          pin.style.opacity = show ? "1" : "0"
          if (show) { const [sx, sy] = toScreen(v3); pin.style.transform = `translate(${sx}px, ${sy}px)` }
        }
        const tipEl = tipRef.current
        const tipFor = hover && placed.find((p) => p.m === hover)
        if (tipEl && tipFor) {
          const [sx, sy] = toScreen(v3.copy(tipFor.at).setY(tipFor.at.y + 30 * MODEL_SCALE * tipFor.hover).project(camera))
          tipEl.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`
        }
        // names: the more important first; one that would overlap a shown name, or the controls, stays hidden
        boxes.length = 0
        for (const ui of [searchBoxRef.current, controlsRef.current, creditRef.current, cardRef.current]) {
          if (!ui || !ui.offsetParent) continue
          const u = ui.getBoundingClientRect()
          boxes.push(u.left - r.left, u.top - r.top, u.right - r.left, u.bottom - r.top)
        }
        LABELS.forEach((l, i) => {
          const el = labelEls.current[i]
          if (!el) return
          let show = labelsOn && !(theLayer === "vintage" && OLD_MAP_HIDES.includes(l.kind))
          let sx = 0
          let sy = 0
          if (show) {
            v3.copy(labelAt[i]).project(camera)
            ;[sx, sy] = toScreen(v3)
            show = v3.z < 1
          }
          if (show) {
            if (!labelSize[i][0]) { const c = el.firstElementChild as HTMLElement; labelSize[i] = [c.offsetWidth, c.offsetHeight] }
            const [w, h] = labelSize[i]
            const x0 = CENTRED.includes(l.kind) ? sx - w / 2 : sx - 5
            const y0 = sy - h / 2
            show = x0 > 2 && y0 > 2 && x0 + w < r.width - 2 && y0 + h < r.height - 2
            for (let b = 0; b < boxes.length && show; b += 4) {
              if (x0 < boxes[b + 2] + 4 && x0 + w + 4 > boxes[b] && y0 < boxes[b + 3] + 2 && y0 + h + 2 > boxes[b + 1]) show = false
            }
            if (show) {
              boxes.push(x0, y0, x0 + w, y0 + h)
              el.style.transform = `translate(${sx}px, ${sy}px)`
            }
          }
          if (show !== labelShown[i]) { labelShown[i] = show; el.style.opacity = show ? "1" : "0" }
        })
        const needle = needleRef.current
        if (needle) needle.style.transform = `rotate(${view().theta}rad)`
        renderer.render(scene, camera)
      }
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !running) {
          running = true
          if (!introAt) {
            introAt = performance.now()
            flyTo(home(), 2800)
            window.setTimeout(() => { labelsOn = true }, still ? 0 : 2200)
          }
          raf = requestAnimationFrame(frame)
        } else if (!entry.isIntersecting && running) {
          running = false
          cancelAnimationFrame(raf)
        }
      }, { threshold: 0.2 })
      io.observe(box)

      return () => {
        io.disconnect()
        ro.disconnect()
        cancelAnimationFrame(raf)
        window.clearTimeout(hintTimer)
        box.removeEventListener("wheel", onWheel, { capture: true })
        controls.dispose()
        scene.traverse((o) => {
          if (o instanceof Mesh || o instanceof LineSegments || o instanceof Line2) {
            o.geometry.dispose()
            for (const mat of [o.material].flat()) mat.dispose()
          }
        })
        satMat.dispose()
        satTex.dispose()
        highlight(null)
        if (oldMat) { oldMat.map?.dispose(); oldMat.dispose() }
        api.current = null
      }
    }

    return () => {
      disposed = true
      teardown()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  const toggle = (k: MonumentKind) => setKinds((prev) => {
    const next = new Set(prev)
    if (next.has(k)) { if (next.size > 1) next.delete(k) } else next.add(k)
    return next
  })
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return MONUMENTS.filter((m) => m.ka.toLowerCase().includes(q) || m.en.toLowerCase().includes(q)).slice(0, 6)
  }, [query])
  const choose = (m: Monument) => {
    if (!kinds.has(m.kind)) setKinds((prev) => new Set(prev).add(m.kind))
    api.current?.focus(m)
    setQuery("")
    searchRef.current?.blur()
  }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && results[0]) choose(results[0])
    if (e.key === "Escape") setQuery("")
  }

  // a region opens its panel under the strip (a second click folds it); the map shrinks to make room, so the camera
  // flies once the panel is open, framing the region in the map's new size
  const still = useReducedMotion()
  const pendingFly = useRef<Region | null>(null)
  const pickRegion = (r: Region) => {
    if (regionSel === r) { setRegionSel(null); return }
    setSelected(null)
    if (regionSel || still) api.current?.flyRegion(r)
    else pendingFly.current = r
    setRegionSel(r)
  }
  const flyPending = () => {
    const r = pendingFly.current
    pendingFly.current = null
    if (r) api.current?.flyRegion(r)
  }
  const guide = regionSel && REGION_GUIDES[regionSel.id]
  const story = regionSel && REGION_STORIES[regionSel.id]
  const regionMonuments = regionSel ? MONUMENTS.filter((m) => regionSel.areas.includes(m.area)).length : 0
  const region = selected && regionOf(selected)
  const occupied = !!selected && (!region || region.occupied)
  const photo = selected && MONUMENT_PHOTOS[selected.en]
  const vintage = layer === "vintage"
  const halo = vintage
    ? "text-[#2d2013] [text-shadow:0_0_3px_#f3e8cc,0_0_6px_#f3e8cc]"
    : "text-white [text-shadow:0_0_3px_rgba(0,0,0,0.95),0_1px_5px_rgba(0,0,0,0.75)]"
  const dark = "flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-[#202124]/90 text-white shadow-lg transition-colors hover:bg-[#3c4043]"

  return (
    // the map is the whole page: full width, and the screen's height under the fixed header
    <section aria-label="საქართველოს ძეგლების 3D რუკა" data-no-reveal className="flex h-svh min-h-[560px] flex-col bg-[#202124] pt-16 sm:pt-20">
      <div className="sr-only">
        <h2>ძეგლების 3D რუკა</h2>
        <p>
          საქართველოს რელიეფი სატელიტიდან და {MONUMENTS.length} ძეგლი თავის ადგილზე. გადაათრიე რუკა, შეატრიალე მარჯვენა ღილაკით
          (ან Ctrl + გადათრევით), მასშტაბი — Ctrl + ბორბალი ან ღილაკები. დააჭირე ძეგლს ან მის ფოტოს ქვემოთ.
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <div
          ref={boxRef}
          className={`relative min-h-0 flex-1 select-none overflow-hidden ${
            vintage ? "bg-[#efe4c6]" : "bg-[linear-gradient(180deg,#5f93cc_0%,#9fc0e3_40%,#dbe6f1_66%)]"
          }`}
        >
          {/* place names, moved over the map on every frame */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {LABELS.map((l, i) => (
              <div key={l.text} ref={(el) => { labelEls.current[i] = el }} className="absolute left-0 top-0 opacity-0 transition-opacity duration-300">
                <div className={CENTRED.includes(l.kind) ? "-translate-x-1/2 -translate-y-1/2" : "flex -translate-x-[5px] -translate-y-1/2 items-center gap-1.5"}>
                  {l.kind === "capital" && <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-white bg-[#202124] shadow" />}
                  {(l.kind === "city" || l.kind === "town" || l.kind === "foreign") && (
                    <span className={`shrink-0 rounded-full shadow ${l.kind === "city" ? "h-2 w-2" : "h-1.5 w-1.5"} ${vintage ? "bg-[#3b2a1a]" : "bg-white ring-1 ring-black/50"}`} />
                  )}
                  <span
                    className={`block whitespace-nowrap ${LABEL_TEXT[l.kind]} ${
                      l.kind === "park" && !vintage
                        ? "text-[#a8e6a0] [text-shadow:0_0_3px_rgba(0,0,0,0.95),0_1px_5px_rgba(0,0,0,0.75)]"
                        : l.kind === "sea" && !vintage
                          ? "text-[#d9e9ff] [text-shadow:0_0_4px_rgba(10,40,90,0.9)]"
                          : halo
                    }`}
                  >
                    {l.kind === "peak" && "▲ "}{l.text}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* the picked monument's pin and the hovered one's name */}
          <div ref={pinRef} className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity" aria-hidden="true">
            <svg viewBox="0 0 24 34" className="h-9 w-7 -translate-x-1/2 -translate-y-full drop-shadow-md motion-safe:animate-bounce">
              <path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 34 12 34s12-13.5 12-22.3C24 5.2 18.6 0 12 0z" fill="#EA4335" />
              <circle cx="12" cy="11.5" r="4.3" fill="#7d1a12" />
            </svg>
          </div>
          <div
            ref={tipRef}
            className={`pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#202124] shadow-lg transition-opacity ${hovered ? "opacity-100" : "opacity-0"}`}
          >
            {hovered?.ka}
          </div>

          {/* search and the kind filters */}
          <div ref={searchBoxRef} className="absolute left-2 right-2 top-2 z-30 sm:left-3 sm:right-auto sm:top-3 sm:w-[22rem]">
            <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-lg ring-1 ring-black/5">
              <Search className="h-4 w-4 shrink-0 text-[#5f6368]" />
              <input
                ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onSearchKey}
                placeholder="ძეგლის ძებნა" aria-label="ძეგლის ძებნა"
                className="min-w-0 flex-1 bg-transparent text-sm text-[#202124] outline-none placeholder:text-[#5f6368]"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="ძებნის გასუფთავება" className="cursor-pointer rounded-full p-0.5 text-[#5f6368] hover:bg-black/5">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {query.trim() && (
              <ul className="mt-1.5 overflow-hidden rounded-2xl bg-white py-1 shadow-xl ring-1 ring-black/5">
                {results.length === 0 && <li className="px-4 py-2 text-xs text-[#5f6368]">ვერაფერი მოიძებნა</li>}
                {results.map((m) => {
                  const p = MONUMENT_PHOTOS[m.en]
                  return (
                    <li key={m.en}>
                      <button type="button" onClick={() => choose(m)} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left hover:bg-[#f1f3f4]">
                        {p ? <img src={sized(p.photo, 120)} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-md bg-[#e8eaed]" />}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-[#202124]">{m.ka}</span>
                          <span className="block text-[11px] text-[#5f6368]">{KIND[m.kind]} · {AREA_STYLE[m.area].name}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {KIND_FILTERS.map(([k, label, Icon]) => {
                const on = kinds.has(k)
                return (
                  <button
                    key={k} type="button" aria-pressed={on} onClick={() => toggle(k)}
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-md ring-1 ring-black/5 transition-colors ${
                      on ? "bg-[#c2e7ff] text-[#001d35]" : "bg-white text-[#3c4043] hover:bg-[#f1f3f4]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label} <span className="opacity-60">{MONUMENTS.filter((m) => m.kind === k).length}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* compass, 2D/3D, home and zoom */}
          <div ref={controlsRef} className={`absolute bottom-7 right-2 z-10 flex flex-col items-end gap-2 sm:right-3 ${selected ? "max-sm:hidden" : ""}`}>
            <button type="button" onClick={() => api.current?.north()} aria-label="ჩრდილოეთი ზემოთ" title="ჩრდილოეთი ზემოთ" className={dark}>
              <svg ref={needleRef} viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                <path d="M12 2l4 10h-8z" fill="#EA4335" />
                <path d="M12 22l-4-10h8z" fill="#e8eaed" />
              </svg>
            </button>
            <button
              type="button" onClick={() => { const next = !is3D; setIs3D(next); api.current?.tilt(next) }}
              aria-label={is3D ? "ზემოდან ხედი (2D)" : "დახრილი ხედი (3D)"} className={`${dark} text-xs font-bold`}
            >
              {is3D ? "2D" : "3D"}
            </button>
            <button type="button" onClick={() => { setSelected(null); api.current?.home() }} aria-label="საწყისი ხედი" title="საწყისი ხედი" className={dark}>
              <LocateFixed className="h-5 w-5" />
            </button>
            {/* phones zoom with two fingers, like Google Maps on a phone */}
            <div className="flex flex-col overflow-hidden rounded-lg bg-[#202124]/90 text-white shadow-lg max-sm:hidden">
              <button type="button" onClick={() => api.current?.zoom(0.7)} aria-label="მიახლოება" className="flex h-10 w-10 cursor-pointer items-center justify-center hover:bg-[#3c4043]">
                <Plus className="h-5 w-5" />
              </button>
              <span className="mx-2 h-px bg-white/20" />
              <button type="button" onClick={() => api.current?.zoom(1.4)} aria-label="დაშორება" className="flex h-10 w-10 cursor-pointer items-center justify-center hover:bg-[#3c4043]">
                <Minus className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* the picked monument: a card at the left, a strip along the bottom on phones */}
          {selected && (
            <article ref={cardRef} className="absolute inset-x-2 bottom-7 z-20 flex overflow-hidden rounded-xl bg-white text-[#202124] shadow-2xl motion-safe:animate-[tw-rise_0.35s_ease-out_backwards] sm:inset-x-auto sm:bottom-auto sm:left-3 sm:top-[7.5rem] sm:block sm:w-80">
              {photo && <img src={sized(photo.photo, 500)} alt={selected.ka} className="w-24 shrink-0 object-cover sm:h-40 sm:w-full" />}
              <button type="button" onClick={() => setSelected(null)} aria-label="დახურვა" className="absolute right-2 top-2 cursor-pointer rounded-full bg-white/90 p-1 text-[#3c4043] shadow hover:bg-white">
                <X className="h-4 w-4" />
              </button>
              <div className="min-w-0 p-3 pr-9 sm:p-4">
                <h3 className="text-base font-bold leading-snug sm:text-lg">{selected.ka}</h3>
                <p className="mt-0.5 text-xs text-[#5f6368]">{KIND[selected.kind]} · {AREA_STYLE[selected.area].name}</p>
                {occupied ? (
                  <p className="mt-2 text-xs font-semibold text-rose-700">ოკუპირებული ტერიტორია</p>
                ) : (
                  <div className="mt-3 flex gap-5">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lon}`} target="_blank" rel="noopener noreferrer"
                      className="flex flex-col items-center gap-1 text-[11px] font-semibold text-[#0b57d0]"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0b57d0] text-white"><Route className="h-4 w-4" /></span>
                      მარშრუტი
                    </a>
                    {region && (
                      <button type="button" onClick={() => onOpenRegion(region.id)} title={region.name} className="flex cursor-pointer flex-col items-center gap-1 text-[11px] font-semibold text-[#0b57d0]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d3e3fd]"><Landmark className="h-4 w-4" /></span>
                        რეგიონის ძეგლები
                      </button>
                    )}
                  </div>
                )}
                {photo && <p className="mt-2 truncate text-[9px] text-[#80868b]">ფოტო: {photo.credit}</p>}
              </div>
            </article>
          )}

          {/* hints, loading, failure */}
          <div className={`pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/40 p-6 text-center text-sm font-semibold text-white transition-opacity duration-300 sm:text-base ${hint ? "opacity-100" : "opacity-0"}`}>
            {hint}
          </div>
          {status !== "ready" && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#0e1726] p-6 text-center text-sm text-white/80">
              {status === "loading" ? (
                <><LoaderCircle className="h-7 w-7 animate-spin" /> რუკა იტვირთება…</>
              ) : (
                <>3D რუკა ამ ბრაუზერში ვერ ჩაიტვირთა.</>
              )}
            </div>
          )}

          <p ref={creditRef} className="pointer-events-none absolute bottom-0 right-0 z-10 max-w-full truncate rounded-tl-md bg-black/45 px-2 py-0.5 text-[9px] text-white/80">
            სურათი: EOxCloudless 2017 — EOX, Copernicus Sentinel (CC BY 4.0) · რელიეფი: Mapzen / AWS Terrain Tiles
          </p>
        </div>

        {/* layers and the photo strip */}
        <div className="flex gap-2 p-2 sm:gap-3 sm:p-3">
          <button
            type="button" onClick={() => setLayer(vintage ? "satellite" : "vintage")}
            title={vintage ? "სატელიტი" : "ძველი რუკა"} aria-label={`ფენები: ${vintage ? "სატელიტი" : "ძველი რუკა"}`}
            className="relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-[#efe4c6] ring-2 ring-white/80 transition hover:ring-white sm:h-24 sm:w-24"
          >
            {(vintage || oldMapThumb) && <img src={vintage ? `${ASSETS}satellite-256.webp` : oldMapThumb} alt="" className="h-full w-full object-cover" />}
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/60 py-1 text-[11px] font-semibold text-white">
              <Layers className="h-3.5 w-3.5" /> ფენები
            </span>
          </button>
          <ul ref={stripRef} className="relative flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-color:#5f6368_transparent] [scrollbar-width:thin] sm:gap-3">
            {REGIONS.map((r) => {
              const on = regionSel ? regionSel === r : region === r
              return (
                <li key={r.id} data-region={r.id} className="shrink-0">
                  <button
                    type="button" onClick={() => pickRegion(r)} aria-label={r.name} aria-expanded={regionSel === r} aria-controls="region-panel"
                    className={`group relative block h-20 w-32 cursor-pointer overflow-hidden rounded-lg bg-[#3c4043] sm:h-24 sm:w-44 ${on ? "ring-2 ring-white" : "ring-1 ring-white/10"}`}
                  >
                    {r.photo && <img src={sized(r.photo, 330)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />}
                    <span className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
                    {r.occupied && <span className="absolute left-1.5 top-1.5 rounded bg-rose-700/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">ოკუპირებული</span>}
                    <span className="absolute inset-x-2 bottom-1.5 truncate text-left text-[11px] font-semibold text-white">{r.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        {/* the picked region's short information, dropping down under the strip */}
        <AnimatePresence initial={false}>
          {regionSel && (
            <motion.div
              id="region-panel" role="region" aria-label={regionSel.name}
              initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
              transition={{ duration: still ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={flyPending}
              className="shrink-0 overflow-hidden border-t border-white/10 bg-[#2a2b2e] text-white"
            >
              <div key={regionSel.id} className="max-h-[42svh] overflow-y-auto px-3 pt-3 motion-safe:animate-[tw-rise_0.35s_ease-out_backwards] sm:px-5 sm:pt-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold leading-tight sm:text-xl">{regionSel.name}</h3>
                    <p className={`mt-1 text-sm leading-snug ${regionSel.occupied ? "font-semibold text-rose-300" : "text-white/80"}`}>{regionSel.desc}</p>
                  </div>
                  <button type="button" onClick={() => setRegionSel(null)} aria-label="დაკეცვა" className="shrink-0 cursor-pointer rounded-full bg-white/10 p-1.5 hover:bg-white/20">
                    <ChevronUp className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-3 grid gap-4 pb-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  {story && <p className="line-clamp-4 leading-relaxed text-white/75">{story.history}</p>}
                  {guide && (
                    <div className="space-y-2.5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8ab4f8]">ქალაქები</p>
                        <ul className="mt-1.5 flex flex-wrap gap-1.5">{guide.towns.map((t) => <li key={t} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{t}</li>)}</ul>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8ab4f8]">ბუნება</p>
                        <ul className="mt-1.5 flex flex-wrap gap-1.5">{guide.nature.slice(0, 4).map((t) => <li key={t} className="rounded-full bg-[#1e3a2b] text-[#a8e6a0] px-2.5 py-0.5 text-xs">{t}</li>)}</ul>
                      </div>
                    </div>
                  )}
                  {(story || guide?.routes[0]) && (
                    <div className="space-y-2.5">
                      {story && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8ab4f8]">ცნობილია</p>
                          <ul className="mt-1.5 flex flex-wrap gap-1.5">{story.tags.map((t) => <li key={t} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{t}</li>)}</ul>
                        </div>
                      )}
                      {guide?.routes[0] && (
                        <p className="flex items-start gap-1.5 text-white/80">
                          <Route className="mt-0.5 h-4 w-4 shrink-0 text-[#8ab4f8]" />
                          <span><b className="text-white">{guide.routes[0].title}</b> · {guide.routes[0].days}</span>
                        </p>
                      )}
                    </div>
                  )}
                  {!story && !guide && <p className="text-white/70">{regionSel.places}</p>}
                </div>

                {/* the buttons stay at the panel's foot while its text scrolls */}
                {!regionSel.occupied && (
                  <div className="sticky bottom-0 -mx-3 flex flex-wrap gap-2 bg-[#2a2b2e] px-3 py-3 sm:-mx-5 sm:px-5">
                    <button type="button" onClick={() => onOpenGuide(regionSel.id)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 py-2 text-sm font-semibold hover:bg-[#1765cc]">
                      <MapPin className="h-4 w-4" /> რეგიონის გვერდი
                    </button>
                    {regionMonuments > 0 && (
                      <button type="button" onClick={() => onOpenRegion(regionSel.id)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
                        <Landmark className="h-4 w-4" /> ძეგლები ({regionMonuments})
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
