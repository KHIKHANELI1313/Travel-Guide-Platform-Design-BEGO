// Georgia page hero: one slide per region. Photo, travel information and indicative prices change together,
// automatically. Texts and prices are read from the travelword data.
import { useMemo, useState } from "react"
import { priceText, regionDirectory } from "@/travelword/regionDirectory"
import { REGION_GUIDES } from "@/travelword/regionGuides"
import { REGIONS, type RegionId } from "@/travelword/regions"

const DELAY = 7000
const PRICE_ROWS = [
  ["taxi", "ტრანსპორტი"],
  ["stay", "განთავსება"],
  ["food", "კვება"],
] as const

type Photo = { region: RegionId; src: string }

export default function GeorgiaSlider({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)

  const slides = useMemo(
    () =>
      photos.map((p) => {
        const region = REGIONS.find((r) => r.id === p.region)!
        const directory = regionDirectory(region)
        const prices = PRICE_ROWS.flatMap(([id, label]) => {
          const c = directory.find((x) => x.id === id)
          const cheapest = c?.priced.find((s) => s.price === c.from)
          return cheapest ? [{ label, name: cheapest.name, photo: cheapest.photo, credit: cheapest.credit, price: `${priceText(cheapest.price)} / ${cheapest.unit}` }] : []
        })
        return { ...p, region, route: REGION_GUIDES[p.region]?.routes[0], prices }
      }),
    [photos],
  )

  const slide = slides[index]
  const next = () => setIndex((i) => (i + 1) % slides.length)
  const num = (n: number) => String(n).padStart(2, "0")

  return (
    <section
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#040e26] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      data-no-reveal
    >
      {slides.map((s, i) => (
        <img key={s.src} src={s.src} alt={i === index ? s.region.name : ""} className={`gp-slide ${i === index ? "on" : ""}`} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-[#040e26]/90 via-[#040e26]/45 to-[#040e26]/10" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#040e26] to-transparent" />

      <div key={index} className="relative grid w-full flex-1 px-4 sm:px-8 lg:px-16 items-center pt-28 pb-10">
        {/* region */}
        <div className="max-w-4xl">
          <p className="gp-in flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.35em] text-white/80">
            <span className="gp-line block h-px w-12 bg-[#f15d30]" />
            მოგზაურობის ინფორმაცია
            <span className="font-normal tracking-[0.2em] text-white/50">{num(index + 1)} / {num(slides.length)}</span>
          </p>

          <h1 className="gp-serif mt-5 text-4xl sm:text-6xl md:text-8xl font-bold leading-[1.05] !text-white" aria-label={slide.region.name}>
            {Array.from(slide.region.name).map((ch, i) => (
              <span key={i} className="gp-char" aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.045}s` }}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </h1>

          <p className="gp-in mt-6 max-w-2xl text-xl md:text-2xl font-light leading-relaxed text-white/90" style={{ animationDelay: ".45s" }}>
            {slide.region.desc}
          </p>
          <p className="gp-in mt-2 text-sm italic text-white/60" style={{ animationDelay: ".55s" }}>{slide.region.places}</p>

          {slide.route && (
            <div className="gp-in mt-8" style={{ animationDelay: ".7s" }}>
              <p className="mb-3 text-sm">
                <b className="text-[#ff8a66]">{slide.route.title}</b>
                <span className="ml-2 rounded-full bg-[#f15d30] px-2.5 py-0.5 text-xs font-semibold">{slide.route.days}</span>
              </p>
              <ol className="flex flex-wrap items-center gap-y-2 text-sm">
                {slide.route.stops.map((stop, i) => (
                  <li key={stop} className="flex items-center">
                    {i > 0 && <span className="mx-1.5 h-px w-4 bg-white/40" aria-hidden="true" />}
                    <span className="gp-glass rounded-full px-3 py-1">{stop}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <ul className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
            {slide.prices.map((p, i) => (
              <li key={p.label} className="gp-in gp-glass rounded-xl px-4 py-3" style={{ animationDelay: `${0.85 + i * 0.12}s` }}>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ff8a66]">{p.label}</span>
                <span className="block truncate text-sm text-white/80">{p.name}</span>
                <b className="block text-xl">{p.price}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* region tabs with a timer line; the line finishing moves to the next slide */}
      <div className="relative w-full px-4 pb-6 sm:px-8 lg:px-16">
        <p className="mb-2 text-xs text-white/60">ფასები მიახლოებითია.</p>
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {slides.map((s, i) => (
            <button
              key={s.src}
              onClick={() => setIndex(i)}
              aria-label={s.region.name}
              aria-current={i === index}
              className={`relative flex min-w-[150px] flex-1 items-center gap-3 border-t-2 pt-3 text-left text-sm cursor-pointer transition-colors ${i === index ? "border-transparent text-white" : "border-white/25 text-white/55 hover:text-white"}`}
            >
              <img src={s.src} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
              <span className="flex-1">{s.region.name}</span>
                {i === index && (
                  <span
                    key={index}
                    className="gp-timer absolute -top-0.5 inset-x-0 h-0.5 bg-[#f15d30]"
                    style={{ animationDuration: `${DELAY}ms`, animationPlayState: paused || still ? "paused" : "running" }}
                    onAnimationEnd={next}
                  />
                )}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
