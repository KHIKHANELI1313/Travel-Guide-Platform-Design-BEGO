import { AREAS, COAST_XY, INNER_BORDERS_D, MOUNTAIN_XY, OUTLINE_D } from "@/components/georgiaMapGeo"
import { AREA_STYLE, H, W, px, py } from "./heritageMapData"

// The heritage map's second layer ("ძველი რუკა"): the engraved wall map — paper, hatched sea, washed regions,
// mountains and names — drawn once on a canvas over the same 1200 × 720 sheet as the satellite picture.

const INK = "#3b2a1a"
const PAPER = "#EADCB8"

export function drawSheet(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.save()
  ctx.scale(scale, scale)
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  // age: a darker rim and fine specks
  const rim = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 780)
  rim.addColorStop(0, "rgba(0,0,0,0)")
  rim.addColorStop(1, "rgba(110,78,30,0.32)")
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, W, H)
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 7000; i++) {
    ctx.fillStyle = `rgba(90,60,20,${0.03 + rnd() * 0.06})`
    ctx.fillRect(rnd() * W, rnd() * H, 0.6 + rnd() * 1.2, 0.6 + rnd() * 1.2)
  }

  // graticule with its degrees
  ctx.strokeStyle = "rgba(80,60,30,0.18)"
  ctx.lineWidth = 0.6
  ctx.fillStyle = "rgba(60,40,20,0.55)"
  ctx.font = "italic 11px Georgia, serif"
  for (let lon = 40; lon <= 47; lon++) {
    ctx.beginPath(); ctx.moveTo(px(lon), 22); ctx.lineTo(px(lon), H - 22); ctx.stroke()
    ctx.fillText(`${lon}°`, px(lon) + 3, 36)
  }
  for (let lat = 41; lat <= 44; lat++) {
    ctx.beginPath(); ctx.moveTo(22, py(lat)); ctx.lineTo(W - 22, py(lat)); ctx.stroke()
    ctx.fillText(`${lat}°`, W - 50, py(lat) - 4)
  }

  // the Black Sea: a faint wash and engraved wave lines up to the coast
  const sea = new Path2D()
  const seaPts: Array<[number, number]> = [
    [px(38.4), py(44.4)], [px(39.3), py(43.95)], [px(39.7), py(43.6)],
    ...COAST_XY.slice().reverse(),
    [px(41.2), py(41.35)], [px(40.6), py(41.12)], [px(39.6), py(41.05)], [px(38.4), py(41.0)],
  ]
  seaPts.forEach(([x, y], i) => (i ? sea.lineTo(x, y) : sea.moveTo(x, y)))
  sea.closePath()
  ctx.fillStyle = "rgba(96,122,120,0.16)"
  ctx.fill(sea)
  ctx.save()
  ctx.clip(sea)
  ctx.strokeStyle = "rgba(60,75,72,0.32)"
  ctx.lineWidth = 0.7
  for (let y = 0; y < H; y += 8) {
    ctx.beginPath()
    for (let x = 0; x <= 460; x += 6) ctx.lineTo(x, y + Math.sin((x + y * 1.7) / 14) * 1.6)
    ctx.stroke()
  }
  ctx.restore()

  // regions: washes, dashed borders, the inked outline
  for (const a of AREAS) {
    ctx.globalAlpha = 0.75
    ctx.fillStyle = AREA_STYLE[a.id].tint
    ctx.fill(new Path2D(a.d))
  }
  ctx.globalAlpha = 1
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = "rgba(70,45,20,0.55)"
  ctx.lineWidth = 1
  ctx.stroke(new Path2D(INNER_BORDERS_D))
  ctx.setLineDash([])
  const outline = new Path2D(OUTLINE_D)
  ctx.strokeStyle = "rgba(120,80,30,0.25)"
  ctx.lineWidth = 7
  ctx.stroke(outline)
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.8
  ctx.stroke(outline)

  // mountains: small hatched peaks along the ridges
  ctx.strokeStyle = "rgba(59,42,26,0.75)"
  ctx.lineWidth = 0.9
  for (const [x, y] of MOUNTAIN_XY) {
    for (const [dx, s] of [[-9, 0.75], [0, 1], [9, 0.8]] as const) {
      const h = 11 * s
      const w = 8 * s
      ctx.beginPath(); ctx.moveTo(x + dx - w, y); ctx.lineTo(x + dx, y - h); ctx.lineTo(x + dx + w, y); ctx.stroke()
      for (let k = 1; k < 4; k++) { // shade on the eastern slope
        ctx.beginPath(); ctx.moveTo(x + dx + (w * k) / 4, y - h + (h * k) / 4); ctx.lineTo(x + dx + (w * k) / 4 - 2, y); ctx.stroke()
      }
    }
  }

  // names: regions on the land, neighbours and the sea on the paper
  const serif = "'Noto Serif Georgian', Georgia, serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const label = (text: string, x: number, y: number, size: number, color: string, angle = 0) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.font = `600 ${size}px ${serif}`
    ctx.lineWidth = 3
    ctx.strokeStyle = "rgba(234,220,184,0.85)"
    ctx.strokeText(text, 0, 0)
    ctx.fillStyle = color
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  for (const a of AREAS) if (a.id !== "tbilisi") label(AREA_STYLE[a.id].name, a.cx, a.cy + 16, 13, "rgba(59,42,26,0.85)")
  label("რუსეთი", px(44.2), py(43.92), 18, "rgba(59,42,26,0.6)")
  label("თურქეთი", px(42.1), py(40.98), 18, "rgba(59,42,26,0.6)")
  label("სომხეთი", px(44.6), py(40.92), 18, "rgba(59,42,26,0.6)")
  label("აზერბაიჯანი", px(46.3), py(40.95), 18, "rgba(59,42,26,0.6)")
  const coastAt = COAST_XY.reduce((best, p) => (Math.abs(p[1] - 380) < Math.abs(best[1] - 380) ? p : best))
  label("შ ა ვ ი   ზ ღ ვ ა", coastAt[0] - 80, 380, 22, "rgba(40,60,60,0.7)", -Math.PI / 2)

  // a compass rose in the sea
  ctx.save()
  ctx.translate(px(39.9), py(41.6))
  ctx.strokeStyle = INK
  ctx.fillStyle = INK
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke()
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke()
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 52 : 30
    ctx.save()
    ctx.rotate((i * Math.PI) / 4)
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(5, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(-5, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.stroke()
    ctx.restore()
  }
  ctx.font = `700 13px ${serif}`
  ctx.fillText("ჩ", 0, -62)
  ctx.restore()

  // the double ruled border
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.strokeRect(10, 10, W - 20, H - 20)
  ctx.lineWidth = 0.8
  ctx.strokeRect(16, 16, W - 32, H - 32)
  ctx.restore()
}
