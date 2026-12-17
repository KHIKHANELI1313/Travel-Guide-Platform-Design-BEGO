import { useRef } from "react"
import { AnimatePresence, MotionConfig, motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { Landmark, MapPin, ShieldAlert } from "lucide-react"
import type { MonumentKind } from "@/data/monuments"
import AdFrame from "./AdFrame"
import DealsFrame from "./DealsFrame"
import Districts from "./Districts"
import { monumentsOf } from "./regionDirectory"
import { REGION_GUIDES, type RegionGuide as Guide } from "./regionGuides"
import { regionHash } from "./regionLink"
import { NATURE_PHOTOS, ROUTE_PHOTOS } from "./regionPhotos"
import { REGIONS, type RegionId } from "./regions"
import { MONUMENT_PHOTOS } from "./servicePhotos"

// "რეგიონის გზამკვლევი": a region's page — the other regions as photo links, a photo hero with the region's name, its
// districts or towns, the advertising and discounts frames, natural sights, monuments and routes. It follows the
// region picked on the regions map, and its photo links open a region's page.

export const GUIDE_ID = "guide"

const OPEN = REGIONS.filter((r) => !r.occupied)
/** regions whose page opens with the advertising frame instead of the photo hero */
const AD_FIRST: RegionId[] = ["adjara"]
const KIND: Record<MonumentKind, string> = { church: "ტაძარი · მონასტერი", fortress: "ციხე-სიმაგრე", bridge: "ხიდი" }
/** a Commons thumbnail at another width step (originals narrower than 960px pass unchanged) */
const sized = (url: string, width: number) => url.replace(/\/\d+px-/, `/${width}px-`)
/** Georgian capitals (Mtavruli), the script's own headline letters */
const mtavruli = (text: string) => text.replace(/[ა-ჺჽ-ჿ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x0bc0))

const HEADING = "text-2xl md:text-3xl font-bold text-forest-900"
const SHADE = "absolute inset-0 -z-10 bg-linear-to-t from-[#020617]/90 via-[#020617]/20 to-transparent"
const PHOTO = "absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"

type Region = (typeof REGIONS)[number]

export default function RegionGuide({ selected }: { selected: RegionId }) {
  const region = REGIONS.find((r) => r.id === selected) ?? OPEN[0]
  const guide = REGION_GUIDES[region.id]

  return (
    <section id={GUIDE_ID} data-fp-label="რეგიონის გზამკვლევი">
      <div className="mx-auto w-full max-w-[1280px] px-4 pt-24 pb-20">
        <RegionLinks current={region} />

        {region.occupied || !guide ? (
          <p className="mt-8 flex items-start gap-2 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 leading-relaxed">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            ოკუპირებული ტერიტორია: მოგზაურობა შეზღუდულია, გზამკვლევი ამ მხარეს არ მოიცავს.
          </p>
        ) : (
          // keyed by region: the old page fades out, the new one opens with its own hero
          <MotionConfig reducedMotion="user">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={region.id}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={{ duration: 0.3 }}
                className="mt-3 flex flex-col gap-12 sm:gap-16"
              >
                {AD_FIRST.includes(region.id) ? (
                  <>
                    <h2 className="sr-only">{region.name}</h2>
                    <AdFrame key={region.id} region={region} center={guide.center} large />
                    {guide.districts ? <Districts districts={guide.districts} /> : <Places guide={guide} />}
                    <DealsFrame region={region} center={guide.center} />
                  </>
                ) : (
                  <>
                    <Hero region={region} center={guide.center} />
                    {guide.districts ? <Districts districts={guide.districts} /> : <Places guide={guide} />}
                    <div className="grid gap-4 lg:grid-cols-12">
                      <div className="lg:col-span-7"><AdFrame key={region.id} region={region} center={guide.center} /></div>
                      <div className="lg:col-span-5"><DealsFrame region={region} center={guide.center} /></div>
                    </div>
                  </>
                )}
                <Nature guide={guide} />
                <Monuments region={region} />
                <Routes guide={guide} />
                <p className="text-[11px] text-ink-mute leading-relaxed">წყაროები: Wikipedia, Wikimedia Commons, Wikidata.</p>
              </motion.div>
            </AnimatePresence>
          </MotionConfig>
        )}
      </div>
    </section>
  )
}

function RegionLinks({ current }: { current: Region }) {
  return (
    <nav aria-label="რეგიონები" className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-wrap lg:justify-center">
      {OPEN.map((r) => (
        <a
          key={r.id}
          href={regionHash(r.id)}
          aria-current={r === current ? "page" : undefined}
          className={`flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-4 text-sm font-semibold transition-colors ${
            r === current ? "bg-forest-900 text-white" : "bg-cream text-ink ring-1 ring-sand-200 hover:ring-gold-400"
          }`}
        >
          <img src={sized(r.photo, 120)} alt="" loading="lazy" className="h-9 w-9 rounded-full object-cover" />
          {r.name}
        </a>
      ))}
    </nav>
  )
}

function Hero({ region, center }: { region: Region; center: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  // the photo trails the page a little while the hero scrolls away
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "20%"])
  return (
    <div ref={ref} data-no-reveal className="relative isolate flex h-[420px] sm:h-[540px] flex-col justify-end overflow-hidden rounded-3xl bg-forest-900 text-white">
      <motion.div style={still ? undefined : { y }} className="absolute inset-0 -z-10">
        <img src={region.photo} alt={region.alt} className="h-full w-full object-cover motion-safe:animate-[rg-settle_2.2s_cubic-bezier(0.22,1,0.36,1)_backwards]" />
      </motion.div>
      <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#020617]/85 via-[#020617]/20 to-transparent" />
      <div className="p-5 sm:p-10">
        <h2 aria-label={region.name} className="text-[clamp(2.5rem,9vw,7rem)] font-extrabold leading-[1.05]">
          <Letters text={mtavruli(region.name)} />
        </h2>
        <p className="mt-2 max-w-xl text-sm sm:text-lg text-white/90 leading-relaxed">{region.desc}</p>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur">
          <MapPin className="h-3.5 w-3.5" /> ადმინისტრაციული ცენტრი: {center}
        </p>
      </div>
    </div>
  )
}

// the name's letters rise one after another; a long name breaks only at a space or after a hyphen
function Letters({ text }: { text: string }) {
  let n = 0
  return text.split(/(?<=[\s-])/).map((word, w) => (
    <span key={w} aria-hidden="true" className="inline-block overflow-hidden whitespace-pre align-bottom">
      {[...word].map((letter, i) => (
        <span key={i} className="inline-block motion-safe:animate-[rg-letter_0.8s_cubic-bezier(0.22,1,0.36,1)_backwards]" style={{ animationDelay: `${150 + n++ * 55}ms` }}>
          {letter}
        </span>
      ))}
    </span>
  ))
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="inline-flex items-center gap-2 rounded-full bg-cream ring-1 ring-sand-200 px-4 py-2 text-sm text-ink">
          <span className="w-1.5 h-1.5 rounded-full bg-gold-400" /> {item}
        </li>
      ))}
    </ul>
  )
}

function Places({ guide }: { guide: Guide }) {
  return (
    <div>
      <h3 className={HEADING}>{guide.villages ? "ქალაქები და სოფლები" : "უბნები"}</h3>
      <Chips items={[...guide.towns, ...(guide.villages ?? [])]} />
    </div>
  )
}

// four photographed sights fill two rows: the first large, the second tall, the other two small
const TILE = ["col-span-2 row-span-2", "row-span-2"]

function Nature({ guide }: { guide: Guide }) {
  const photographed = guide.nature.every((name) => NATURE_PHOTOS[name])
  return (
    <div>
      <h3 className={HEADING}>ბუნება</h3>
      {photographed ? (
        <ul className="mt-5 grid grid-cols-2 auto-rows-[10rem] gap-3 lg:grid-cols-4 lg:auto-rows-[14rem]">
          {guide.nature.map((name, i) => {
            const picture = NATURE_PHOTOS[name]!
            return (
              <li key={name} className={TILE[i] ?? ""}>
                <figure className="group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-2xl bg-forest-900 text-white">
                  <img src={picture.photo} alt={name} loading="lazy" className={PHOTO} />
                  <span className={SHADE} />
                  <figcaption className="p-3 sm:p-4">
                    <span className={`block font-bold leading-snug ${i === 0 ? "text-lg sm:text-2xl" : "text-sm sm:text-base"}`}>{name}</span>
                    <span className="mt-1 block truncate text-[9px] text-white/60">ფოტო: {picture.credit}</span>
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ul>
      ) : (
        <Chips items={guide.nature} />
      )}
    </div>
  )
}

// a monument without a photo of its own gets a plain tile, not the region's photo under its name
function Monuments({ region }: { region: Region }) {
  const monuments = monumentsOf(region)
  return (
    <div>
      <h3 className={HEADING}>ისტორიული ძეგლები</h3>
      {monuments.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">ამ მხარის ძეგლები მონაცემებში ჯერ არ არის.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {monuments.map((m) => {
            const picture = MONUMENT_PHOTOS[m.en]
            return (
              <li key={m.en}>
                <figure className="group relative isolate flex h-64 sm:h-80 flex-col justify-end overflow-hidden rounded-2xl bg-forest-800 text-white">
                  {picture ? (
                    <img src={sized(picture.photo, 500)} alt={m.ka} loading="lazy" className={PHOTO} />
                  ) : (
                    <Landmark className="absolute inset-0 m-auto h-12 w-12 text-white/25" />
                  )}
                  <span className={SHADE} />
                  <figcaption className="p-4">
                    <span className="block font-bold leading-snug">{m.ka}</span>
                    <span className="mt-1 block text-xs text-white/75">{KIND[m.kind]}</span>
                    <span className="mt-1 block truncate text-[9px] text-white/60">{picture ? `ფოტო: ${picture.credit}` : "ფოტო ჯერ არ არის"}</span>
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Routes({ guide }: { guide: Guide }) {
  const still = useReducedMotion()
  return (
    <div id="guide-routes" data-no-reveal className="scroll-mt-40!">
      <h3 className={HEADING}>მარშრუტები</h3>
      <div className={`mt-5 grid gap-4 ${guide.routes.length > 1 ? "md:grid-cols-2" : "max-w-2xl"}`}>
        {guide.routes.map((route) => {
          const picture = ROUTE_PHOTOS[route.title]
          return (
            <article key={route.title} className="overflow-hidden rounded-3xl bg-cream ring-1 ring-sand-200">
              <div className="group relative isolate flex h-48 flex-col justify-end overflow-hidden bg-forest-800 p-5 text-white">
                {picture && <img src={picture.photo} alt="" loading="lazy" className={PHOTO} />}
                <span className={SHADE} />
                <span className="self-start rounded-full bg-white px-3 py-1 text-xs font-bold text-forest-900">{route.days}</span>
                <h4 className="mt-2 text-xl font-bold">{route.title}</h4>
                {picture && <span className="absolute right-3 top-2 text-[9px] text-white/70 drop-shadow">ფოტო: {picture.credit}</span>}
              </div>
              <ol className="relative px-5 py-4">
                {/* the road between the first and last stop draws downwards */}
                <motion.span
                  aria-hidden="true"
                  className="absolute bottom-[34px] left-[26px] top-[34px] w-0.5 origin-top bg-gold-300"
                  initial={still ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: route.stops.length * 0.22, ease: "linear" }}
                />
                {route.stops.map((stop, i) => (
                  <motion.li
                    key={stop}
                    className="relative flex items-center gap-4 py-2 text-sm font-medium text-ink"
                    initial={still ? false : { opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.22, duration: 0.35 }}
                  >
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full border-[3px] border-gold-500 bg-white" />
                    {stop}
                  </motion.li>
                ))}
              </ol>
            </article>
          )
        })}
      </div>
    </div>
  )
}
