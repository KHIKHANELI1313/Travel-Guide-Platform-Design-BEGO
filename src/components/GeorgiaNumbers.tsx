// "Georgia in numbers" bento, brought back from the old heritage page (commit fce7dd4) in the Georgia page's
// colours: the map tile draws Georgia, region names drift, tradition icons pop in, and the KA · EN switch
// changes this section's language.
import { useEffect, useRef, useState, type MouseEvent } from "react"
import { INNER_BORDERS_D, OUTLINE_D } from "./georgiaMapGeo"
import "./georgia-numbers.css"

const REGIONS = [
  { ka: "სვანეთი", en: "Svaneti", lon: 42.7, lat: 43 },
  { ka: "კახეთი", en: "Kakheti", lon: 45.62, lat: 41.93 },
  { ka: "თბილისი", en: "Tbilisi", lon: 44.86, lat: 41.66 },
  { ka: "აჭარა", en: "Adjara", lon: 42.02, lat: 41.73 },
  { ka: "სამეგრელო", en: "Samegrelo", lon: 42.15, lat: 42.4 },
  { ka: "იმერეთი", en: "Imereti", lon: 42.72, lat: 42.22 },
  { ka: "თუშეთი", en: "Tusheti", lon: 45.63, lat: 42.37 },
  { ka: "ხევსურეთი", en: "Khevsureti", lon: 45.13, lat: 42.48 },
  { ka: "ხევი", en: "Khevi", lon: 44.66, lat: 42.58 },
  { ka: "სამცხე-ჯავახეთი", en: "Samtskhe-Javakheti", lon: 43.2, lat: 41.52 },
  { ka: "რაჭა-ლეჩხუმი", en: "Racha-Lechkhumi", lon: 43.2, lat: 42.55 },
  { ka: "აფხაზეთი", en: "Abkhazia", lon: 41.3, lat: 43.1 },
]

const CUSTOMS = [
  { icon: "🍷", ka: "სუფრა და თამადა", en: "Supra and tamada" },
  { icon: "🏺", ka: "ქვევრის ღვინო", en: "Qvevri wine" },
  { icon: "🎶", ka: "მრავალხმიანი სიმღერა", en: "Polyphonic singing" },
  { icon: "🧥", ka: "ჩოხა და ტრადიციული სამოსი", en: "Chokha and traditional dress" },
  { icon: "💃", ka: "ქართული ცეკვა", en: "Georgian dance" },
  { icon: "🔥", ka: "ლამპრობა", en: "Lamproba" },
  { icon: "✍️", ka: "ქართული ანბანი", en: "Georgian alphabet" },
  { icon: "🤼", ka: "ჭიდაობა", en: "Georgian wrestling" },
]

const TEXT = {
  ka: {
    eyebrow: "ციფრებში", title: "საქართველო —", accent: "ერთი ატლასი",
    sides: "ისტორიულ-ეთნოგრაფიული მხარე",
    note: "შავი ზღვიდან კავკასიონის უღელტეხილებამდე — თითოეულს თავისი დიალექტი, სამზარეულო და ხუროთმოძღვრება.",
    regions: "კუთხე ატლასში", customs: "ცოცხალი ტრადიცია", lang: "ორენოვანი ინტერფეისი",
  },
  en: {
    eyebrow: "In numbers", title: "Georgia —", accent: "one atlas",
    sides: "historical and ethnographic regions",
    note: "From the Black Sea to the passes of the Caucasus — each with its own dialect, cuisine and architecture.",
    regions: "regions in the atlas", customs: "living traditions", lang: "bilingual interface",
  },
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

function CountUp({ to, run, suffix = "" }: { to: number; run: boolean; suffix?: string }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!run) return
    if (reduced()) { setValue(to); return }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - start) / 1600, 1)
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, run])
  return <b>{value}{suffix}</b>
}

export default function GeorgiaNumbers() {
  const ref = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  const [lang, setLang] = useState<"ka" | "en">("ka")
  const t = TEXT[lang]

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // glow follows the cursor inside whichever tile it is over
  const glow = (e: MouseEvent) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>(".gn-tile")
    if (!tile) return
    const r = tile.getBoundingClientRect()
    tile.style.setProperty("--gx", `${e.clientX - r.left}px`)
    tile.style.setProperty("--gy", `${e.clientY - r.top}px`)
  }

  return (
    <section id="gp-about" ref={ref} className={`gn gp-section${seen ? " in" : ""}`} lang={lang} data-no-reveal>
      <div className="gp-wrap">
        <div className="mb-8">
          <p className="gp-script !text-white/85">{t.eyebrow}</p>
          <h2 className="text-3xl md:text-5xl font-semibold !text-white">{t.title} <span className="text-[#e3f6dc]">{t.accent}</span></h2>
        </div>

        <div className="gn-grid" onMouseMove={glow}>
          <div className="gn-tile t-map">
            <svg className="gn-map" viewBox="80 120 1050 560" aria-hidden="true">
              <path d={INNER_BORDERS_D} className="gn-inner" pathLength={1} />
              <path d={OUTLINE_D} className="gn-outline" pathLength={1} />
              {REGIONS.map((r, i) => (
                <circle key={r.en} cx={60 + (r.lon - 39.75) * 150} cy={110 + (43.75 - r.lat) * 205} r="7" className="gn-dot" style={{ animationDelay: `${1.2 + i * 0.12}s` }} />
              ))}
            </svg>
            <div className="gn-num"><CountUp to={20} suffix="+" run={seen} /></div>
            <div className="gn-label">{t.sides}</div>
            <p className="gn-note">{t.note}</p>
          </div>

          <div className="gn-tile t-regions">
            <div className="gn-marquee" aria-hidden="true">
              {[0, 1].map((row) => (
                <div key={row} className={`gn-row${row ? " rev" : ""}`}>
                  {[...REGIONS, ...REGIONS].map((r, i) => <span key={i}>{r[lang]}</span>)}
                </div>
              ))}
            </div>
            <div className="gn-num"><CountUp to={REGIONS.length} run={seen} /></div>
            <div className="gn-label">{t.regions}</div>
          </div>

          <div className="gn-tile t-customs">
            <div className="gn-icons">
              {CUSTOMS.map((c, i) => (
                <span key={c.icon} title={c[lang]} style={{ animationDelay: `${0.6 + i * 0.09}s` }}>{c.icon}</span>
              ))}
            </div>
            <div className="gn-num"><CountUp to={CUSTOMS.length} run={seen} /></div>
            <div className="gn-label">{t.customs}</div>
          </div>

          <div className="gn-tile t-lang">
            <div className="gn-num"><b>KA · EN</b></div>
            <div className="gn-label">{t.lang}</div>
            <button className={`gn-switch${lang === "en" ? " en" : ""}`} onClick={() => setLang(lang === "ka" ? "en" : "ka")} aria-label="KA / EN">
              <span className="knob" />
              <b>ქართ</b><b>ENG</b>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
