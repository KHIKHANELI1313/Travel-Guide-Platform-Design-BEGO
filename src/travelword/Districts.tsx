import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight, ChevronDown, X } from "lucide-react"
import type { District } from "./adjaraDistricts"
import { DISTRICT_PHOTOS } from "./regionPhotos"

/** villages with a page of their own (public/villages/), opened in a new tab */
const VILLAGE_PAGES: Record<string, string> = {
  // ხიხაძირის საიტი: github.com/KHIKHANELI1313/khikhadziri
  "ხიხაძირი": "/villages/khikhadziri/future-school_2.html",
}

// The districts from the sea to the mountains: a profile through the elevations of the district centres, a photo
// card under each point, and the picked district's villages underneath.

const EASE = [0.22, 1, 0.36, 1] as const
/** metres at the top of the drawing */
const CEILING = 1000

/** height of a point in the drawing, in percent from its top */
const top = (metres: number) => 94 - (metres / CEILING) * 72

function profilePath(points: Array<[number, number]>) {
  const all: Array<[number, number]> = [[0, top(0)], ...points, [100, top(CEILING * 0.98)]]
  return all.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = all[i]
    const mid = (px + x) / 2
    return `${path} C ${mid} ${py} ${mid} ${y} ${x} ${y}`
  }, `M ${all[0][0]} ${all[0][1]}`)
}

export default function Districts({ districts }: { districts: District[] }) {
  const [name, setName] = useState<string | null>(null)
  const [showVillages, setShowVillages] = useState(false)
  const district = districts.find((d) => d.name === name)
  const still = useReducedMotion()
  const toggle = (next: string) => { setName(next === name ? null : next); setShowVillages(false) }

  // each point sits above the middle of its card
  const x = (i: number) => ((i + 0.5) / districts.length) * 100
  const line = profilePath(districts.map((d, i) => [x(i), top(d.elevation)]))

  return (
    <div data-no-reveal>
      <h3 className="text-2xl md:text-3xl font-bold text-forest-900">რაიონები ზღვიდან მთამდე</h3>
      <p className="mt-2 text-sm md:text-base text-ink-soft">აირჩიეთ რაიონი და ნახეთ მისი სოფლები.</p>

      {/* the profile and the cards scroll together, so on a narrow screen each point stays over its card */}
      <div className="mt-4 overflow-x-auto pb-3 [scrollbar-width:thin]">
        <div className="min-w-[640px]">
          <div className="relative h-40 sm:h-48" aria-hidden="true">
            <motion.svg
              viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full"
              initial={still ? false : { clipPath: "inset(0 100% 0 0)" }}
              whileInView={{ clipPath: "inset(0 0% 0 0)" }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.6, ease: "easeInOut" }}
            >
              <defs>
                <linearGradient id="adjara-sea-to-peak" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#1677FF" />
                  <stop offset="1" stopColor="#1F7A4D" />
                </linearGradient>
              </defs>
              <path d={`${line} L 100 100 L 0 100 Z`} fill="url(#adjara-sea-to-peak)" opacity="0.14" />
              <path d={line} fill="none" stroke="url(#adjara-sea-to-peak)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            </motion.svg>
            {districts.map((d, i) => (
              <motion.span
                key={d.name}
                className="absolute flex -translate-x-1/2 flex-col items-center"
                style={{ left: `${x(i)}%`, bottom: `${100 - top(d.elevation)}%` }}
                initial={still ? false : { opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: 0.25 + i * 0.28, duration: 0.4, ease: EASE }}
              >
                <span className={`mb-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold tabular-nums transition-colors ${d === district ? "bg-forest-900 text-white" : "text-forest-900"}`}>
                  {d.elevation} მ
                </span>
                <span className={`-mb-2 block h-4 w-4 rounded-full border-[3px] bg-white transition-transform ${d === district ? "scale-150 border-forest-900" : "border-gold-500"}`} />
              </motion.span>
            ))}
          </div>

          <ul className="grid gap-3 pt-3" style={{ gridTemplateColumns: `repeat(${districts.length}, minmax(0, 1fr))` }}>
            {districts.map((d) => {
              const picture = DISTRICT_PHOTOS[d.name]
              const on = d === district
              return (
                <li key={d.name}>
                  <button
                    type="button"
                    aria-expanded={on}
                    onClick={() => toggle(d.name)}
                    className={`group relative isolate block h-60 w-full cursor-pointer overflow-hidden rounded-2xl bg-forest-900 text-left text-white transition-all duration-300 ${
                      on ? "-translate-y-1 shadow-xl shadow-forest-900/30 ring-4 ring-gold-500" : district ? "opacity-60 hover:opacity-100" : "hover:-translate-y-1"
                    }`}
                  >
                    {picture && (
                      <img src={picture.photo} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    )}
                    <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#020617]/90 via-[#020617]/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 block p-3">
                      <span className="block text-base font-bold leading-tight">{d.name}</span>
                      <span className="mt-1 block text-xs text-white/80">{d.villages.length} სოფელი</span>
                      {picture && <span className="mt-1.5 block truncate text-[9px] text-white/60">ფოტო: {picture.credit}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <p className="text-[11px] text-ink-mute">რიცხვები რაიონული ცენტრების სიმაღლეა ზღვის დონიდან.</p>

      <div aria-live="polite">
        <AnimatePresence initial={false}>
          {district && (
            <motion.div
              key="villages"
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: still ? 0 : 0.45, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-4 rounded-2xl bg-cream p-5 sm:p-7 ring-1 ring-sand-200">
                <div className="flex items-center justify-between gap-4">
                  <h4 className="text-lg sm:text-xl font-bold text-forest-900">
                    {district.genitive} ქალაქები და დაბები <span className="ml-1 text-gold-600 tabular-nums">{district.towns.length}</span>
                  </h4>
                  <button type="button" onClick={() => setName(null)} aria-label="დახურვა" className="shrink-0 cursor-pointer rounded-full p-2 text-ink-soft hover:bg-sand-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <ul key={district.name} className="mt-4 flex flex-wrap gap-2 motion-safe:animate-[tw-rise_0.5s_ease-out_backwards]">
                  {district.towns.map((c) => (
                    <li key={c} className="rounded-full bg-forest-900 px-4 py-1.5 text-sm font-bold text-white">{c}</li>
                  ))}
                </ul>

                {/* the arrow opens the villages */}
                <button
                  type="button" aria-expanded={showVillages} onClick={() => setShowVillages((v) => !v)}
                  className="mx-auto mt-5 flex cursor-pointer flex-col items-center gap-1 text-sm font-semibold text-forest-900 hover:text-gold-600"
                >
                  {showVillages ? "სოფლების დამალვა" : `სოფლები (${district.villages.length})`}
                  <ChevronDown className={`h-7 w-7 transition-transform duration-300 ${showVillages ? "rotate-180" : "motion-safe:animate-bounce"}`} />
                </button>
                {showVillages && (
                  <ul key={district.name} className="mt-3 columns-2 gap-6 sm:columns-3 lg:columns-5 motion-safe:animate-[tw-rise_0.5s_ease-out_backwards]">
                    {district.villages.map((v) => (
                      <li key={v} className="break-inside-avoid border-b border-sand-100 py-1.5 text-sm text-ink">
                        {VILLAGE_PAGES[v] ? (
                          <a href={VILLAGE_PAGES[v]} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold text-gold-600 underline underline-offset-2 hover:text-gold-700">
                            {v} <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        ) : v}
                      </li>
                    ))}
                  </ul>
                  )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
