import { Fragment, lazy, Suspense, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react"
import {
  ArrowLeft, BedDouble, Calculator, Car, Castle, Compass, Landmark, MapPin, Music, ScrollText, Search, Utensils,
  type LucideIcon,
} from "lucide-react"
import { MONUMENTS, type Monument, type MonumentKind } from "@/data/monuments"
import { ADJARA_DIRECTORY } from "@/travelword/adjaraServices"
import { monumentsOf, regionDirectory, type PricedService } from "@/travelword/regionDirectory"
import RegionGuide from "@/travelword/RegionGuide"
import { dropRegionHash, regionFromHash, regionHash } from "@/travelword/regionLink"
import { REGION_GUIDES } from "@/travelword/regionGuides"
import { REGIONS, type Region, type RegionId } from "@/travelword/regions"
import { MONUMENT_PHOTOS } from "@/travelword/servicePhotos"
import "@/travelword/travelword.css"
import BudgetCalculator from "./BudgetCalculator"
import { CULTURE, ERAS } from "./content"
import { REGION_STORIES } from "./regionStories"

// the 3D map pulls in three.js; it loads with the hero's screen, not with the page.
// HeritageMap3D carries its own satellite picture and relief (public/georgia3d/); SatelliteMap.tsx is the version that
// streams Esri tiles instead — swap the import here to try it.
const HeritageMap3D = lazy(() => import("./HeritageMap3D"))

// The Georgia page: a hero with search, then the sections as cards. Whatever is picked (a section, a region, a search)
// opens as a page of its own in place of the hero and the cards. The region picked stays across the sections —
// history, culture, monuments and the services all show it — until another region is picked.

type SectionId = "history" | "culture" | "regions" | "monuments" | "stay" | "food" | "transport" | "tours" | "budget"
type ServiceSection = "stay" | "food" | "transport" | "tours"

const commons = (path: string, file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1920px-${file}`
const sized = (url: string, width: number) => url.replace(/\/\d+px-/, `/${width}px-`)
const monumentPhoto = (key: string) => MONUMENT_PHOTOS[key]?.photo ?? ""
const categoryPhoto = (id: string) => ADJARA_DIRECTORY.find((c) => c.id === id)?.photo ?? ""

const SECTIONS: Array<{ id: SectionId; title: string; note: string; icon: LucideIcon; photo: string }> = [
  { id: "history", title: "ისტორია", note: "ეპოქების ქრონიკა", icon: ScrollText, photo: monumentPhoto("Gelati Monastery") },
  { id: "culture", title: "კულტურა", note: "სუფრა, ღვინო, ცეკვა", icon: Music, photo: monumentPhoto("Alaverdi Cathedral") },
  { id: "regions", title: "რეგიონები", note: "ქალაქები, ბუნება, მარშრუტები", icon: MapPin, photo: monumentPhoto("Lamaria Church, Ushguli") },
  { id: "monuments", title: "ძეგლები და ციხეები", note: `${MONUMENTS.length} ადგილი რუკით`, icon: Castle, photo: monumentPhoto("Narikala Fortress") },
  { id: "stay", title: "სასტუმროები", note: "განთავსების სახეობები", icon: BedDouble, photo: categoryPhoto("stay") },
  { id: "food", title: "კვება", note: "რესტორნები და კაფეები", icon: Utensils, photo: categoryPhoto("food") },
  { id: "transport", title: "ტრანსპორტი", note: "ტაქსი და გაქირავება", icon: Car, photo: categoryPhoto("taxi") },
  { id: "tours", title: "ტურები და აქტივობები", note: "გიდები და თავგადასავალი", icon: Compass, photo: monumentPhoto("Gergeti Trinity Church") },
  { id: "budget", title: "ბიუჯეტის კალკულატორი", note: "დათვალე მოგზაურობა", icon: Calculator, photo: monumentPhoto("Rabati Castle") },
]

/** which categories of the service directory each section shows */
const SERVICE_CATEGORIES: Record<ServiceSection, string[]> = {
  stay: ["stay"], food: ["food"], transport: ["taxi", "car-rental"], tours: ["tourism"],
}
const isServiceSection = (id: SectionId): id is ServiceSection => id in SERVICE_CATEGORIES

const HERO_PHOTOS = [
  { src: commons("4/4c", "Gergeti_Trinity_Church_09.23.jpg"), place: "გერგეტის სამება", credit: "Supanut Arunoprayote / CC BY 4.0" },
  { src: commons("f/f9", "Ushguli_Svaneti_Georgia.JPG"), place: "უშგული", credit: "Florian Pinel / CC BY-SA 3.0" },
  { src: commons("d/db", "Old_Town_and_Narikala%2C_Tbilisi.jpg"), place: "ძველი თბილისი", credit: "Saskia Heijltjes / CC BY-SA 2.0" },
  { src: commons("2/20", "2025-05-25_Vardzia_9.jpg"), place: "ვარძია", credit: "Alexkom000 / CC BY 4.0" },
  { src: commons("b/bc", "Alaverdi_Monastery%2C_Kakheti%2C_Georgia.jpg"), place: "ალავერდი", credit: "Max Benidze / CC BY-SA 2.0" },
  { src: commons("4/41", "Khikhani_Fortress%2C_Ajaria%2C_Georgia.jpg"), place: "ხიხანის ციხე", credit: "Boris Kuznetsov / CC BY 2.0" },
]

const OPEN_REGIONS = REGIONS.filter((r) => !r.occupied)
const KIND: Record<MonumentKind, string> = { church: "ტაძარი · მონასტერი", fortress: "ციხე-სიმაგრე", bridge: "ხიდი" }
const KIND_FILTERS: Array<[MonumentKind | "all", string]> = [
  ["all", "ყველა"], ["church", "ტაძრები"], ["fortress", "ციხეები"], ["bridge", "ხიდები"],
]

const chip = (on: boolean) =>
  `shrink-0 cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
    on ? "border-[#1677FF] bg-[#1677FF] text-white" : "border-gray-200 bg-white text-gray-700 hover:border-[#1677FF] hover:text-[#1677FF]"
  }`

function Heading({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-bold text-[#111827] sm:text-3xl">{title}</h2>
      {note && <p className="mt-2 max-w-2xl text-sm text-[#64748B] sm:text-base">{note}</p>}
    </div>
  )
}

/** the region buttons at the top of a section; picking one changes the region for every section */
function RegionChips({ region, onRegion }: { region: Region; onRegion: (id: RegionId) => void }) {
  return (
    <div className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" aria-label="რეგიონი">
      {OPEN_REGIONS.map((r) => (
        <button key={r.id} type="button" aria-pressed={r === region} onClick={() => onRegion(r.id)} className={chip(r === region)}>{r.name}</button>
      ))}
    </div>
  )
}

type RegionProps = { region: Region; onRegion: (id: RegionId) => void }

// a long grid opens a screenful at a time
function More<T>({ items, step = 12, children }: { items: T[]; step?: number; children: (shown: T[]) => ReactNode }) {
  const [count, setCount] = useState(step)
  return (
    <>
      {children(items.slice(0, count))}
      {items.length > count && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setCount(count + step)} className={chip(false)}>
            მეტის ნახვა ({items.length - count})
          </button>
        </div>
      )}
    </>
  )
}

/** rises out of a blur once, after its animationDelay (keyframes tw-rise, index.css) */
const RISE = "motion-safe:animate-[tw-rise_0.9s_cubic-bezier(0.2,0.7,0.2,1)_backwards]"

// the words rise one after another
function Words({ text, from, step }: { text: string; from: number; step: number }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      <span className={`inline-block ${RISE}`} style={{ animationDelay: `${from + i * step}ms` }}>{word}</span>{" "}
    </Fragment>
  ))
}

function Hero({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % HERO_PHOTOS.length), 9000)
    return () => clearInterval(timer)
  }, [])
  const photo = HERO_PHOTOS[index]

  return (
    <section data-no-reveal className="relative isolate flex min-h-svh flex-col overflow-hidden bg-[#020617] text-white">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {HERO_PHOTOS.map((p, i) => (
          // only the photo on screen and the next one are fetched
          <img
            key={p.src} src={i === index || i === (index + 1) % HERO_PHOTOS.length || i < index ? p.src : undefined} alt=""
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[2000ms] ${i === index ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-linear-to-b from-[#020617]/70 via-[#020617]/40 to-[#020617]/80" />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pt-24 pb-8 text-center">
        <div className="max-w-4xl">
          <p className={`mb-4 text-sm font-semibold uppercase tracking-wider text-[#7CB3FF] ${RISE}`}>ისტორია • კულტურა • ტურიზმი</p>
          <h1 className="mb-4 text-3xl font-bold leading-tight sm:text-5xl">
            <Words text="აღმოაჩინე" from={200} step={0} />
            <span className={`inline-block ${RISE}`} style={{ animationDelay: "420ms" }}>
              <span className="text-shine inline-block pb-1 text-[#7CB3FF]">საქართველო</span>
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-white/80 sm:text-lg">
            <Words text="8000 წლიანი ღვინის, თოვლიანი მთებისა და უძველესი კულტურის ქვეყანა" from={650} step={90} />
          </p>
        </div>
      </div>
      <div className={`px-4 pb-6 sm:px-6 sm:pb-10 lg:px-10 ${RISE}`} style={{ animationDelay: "700ms" }}>{children}</div>
      <span className="absolute right-4 top-18 text-[10px] text-white/50 sm:top-22">{photo.place} · {photo.credit}</span>
    </section>
  )
}

/** the picked region's own history or culture, with its photo */
function RegionStoryCard({ region, text, tags }: { region: Region; text: string; tags?: string[] }) {
  return (
    <article key={region.id} className="mb-12 grid overflow-hidden rounded-2xl bg-white shadow-sm motion-safe:animate-[tw-rise_0.5s_ease-out_backwards] md:grid-cols-2">
      <figure className="relative min-h-56 bg-gray-200">
        <img src={sized(region.photo, 960)} alt={region.alt} className="absolute inset-0 h-full w-full object-cover" />
      </figure>
      <div className="p-6 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-[#1677FF]">{region.name}</p>
        <p className="mt-3 leading-relaxed text-slate-600">{text}</p>
        {tags && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {tags.map((tag) => <li key={tag} className="rounded-full bg-[#E8F1FF] px-3 py-1 text-xs font-semibold text-[#0B5ED7]">{tag}</li>)}
          </ul>
        )}
      </div>
    </article>
  )
}

function History({ region, onRegion }: RegionProps) {
  const [i, setI] = useState(0)
  const era = ERAS[i]
  const photo = MONUMENT_PHOTOS[era.photo]
  const story = REGION_STORIES[region.id]
  return (
    <>
      <Heading title={`ისტორია — ${region.name}`} />
      <RegionChips region={region} onRegion={onRegion} />
      {story && <RegionStoryCard region={region} text={story.history} />}
      <h3 className="mb-4 text-xl font-bold text-[#111827] sm:text-2xl">საქართველოს ისტორია</h3>
      <p className="-mt-2 mb-4 text-sm text-[#64748B]">აირჩიე ეპოქა.</p>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {ERAS.map((e, n) => (
          <button key={e.title} type="button" aria-pressed={n === i} onClick={() => setI(n)} className={chip(n === i)}>{e.years}</button>
        ))}
      </div>
      <article key={era.title} className="grid overflow-hidden rounded-2xl bg-white shadow-sm md:grid-cols-2">
        <figure className="relative min-h-64 bg-gray-200">
          {photo && <img key={era.photo} src={sized(photo.photo, 960)} alt={era.place} className="absolute inset-0 h-full w-full object-cover" />}
          <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-3 text-[11px] text-white/85">
            {era.place}{photo && ` · ${photo.credit}`}
          </figcaption>
        </figure>
        <div className="p-6 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#1677FF]">{era.years}</p>
          <h3 className="mt-2 text-2xl font-bold text-[#111827]">{era.title}</h3>
          <p className="mt-4 leading-relaxed text-slate-600">{era.text}</p>
        </div>
      </article>
    </>
  )
}

function Culture({ region, onRegion }: RegionProps) {
  const [id, setId] = useState(CULTURE[0].id)
  const topic = CULTURE.find((t) => t.id === id) ?? CULTURE[0]
  const story = REGION_STORIES[region.id]
  return (
    <>
      <Heading title={`კულტურა და ტრადიციები — ${region.name}`} />
      <RegionChips region={region} onRegion={onRegion} />
      {story && <RegionStoryCard region={region} text={story.culture} tags={story.tags} />}
      <h3 className="mb-4 text-xl font-bold text-[#111827] sm:text-2xl">საქართველოს კულტურა</h3>
      <p className="-mt-2 mb-4 text-sm text-[#64748B]">აირჩიე თემა.</p>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {CULTURE.map((t) => (
          <button key={t.id} type="button" aria-pressed={t === topic} onClick={() => setId(t.id)} className={chip(t === topic)}>{t.title}</button>
        ))}
      </div>
      <article key={topic.id} className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
        <h3 className="text-2xl font-bold text-[#111827]">{topic.title}</h3>
        <p className="mt-4 max-w-3xl leading-relaxed text-slate-600">{topic.text}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {topic.tags.map((tag) => <li key={tag} className="rounded-full bg-[#E8F1FF] px-3 py-1 text-xs font-semibold text-[#0B5ED7]">{tag}</li>)}
        </ul>
      </article>
    </>
  )
}

function MonumentGrid({ items }: { items: Monument[] }) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((m) => {
        const photo = MONUMENT_PHOTOS[m.en]
        return (
          <li key={m.en} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
            <div className="relative h-44 overflow-hidden bg-gray-100">
              {photo ? (
                <>
                  <img src={sized(photo.photo, 500)} alt={m.ka} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute bottom-1 left-2 right-2 truncate text-[9px] text-white/85 drop-shadow">{photo.credit}</span>
                </>
              ) : (
                <span className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                  <Landmark className="h-7 w-7" /><span className="text-xs">ფოტო ჯერ არ არის</span>
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="font-bold leading-snug text-[#111827]">{m.ka}</h3>
              <p className="mt-1 text-xs text-[#64748B]">{KIND[m.kind]}</p>
              {m.area === "abkhazia" && <p className="mt-1 text-xs font-semibold text-rose-600">ოკუპირებული ტერიტორია</p>}
              <a
                href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=15/${m.lat}/${m.lon}`}
                target="_blank" rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-[#1677FF] hover:underline"
              >
                <MapPin className="h-4 w-4" /> რუკაზე ნახვა
              </a>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function Monuments({ region, onRegion }: RegionProps) {
  const [kind, setKind] = useState<MonumentKind | "all">("all")
  const items = monumentsOf(region).filter((m) => kind === "all" || m.kind === kind)
  return (
    <>
      <Heading title={`ძეგლები და ციხეები — ${region.name}`} note="კოორდინატები მიახლოებითია — რუკა მიმოხილვისთვისაა." />
      <RegionChips region={region} onRegion={onRegion} />
      <div className="mb-5 flex flex-wrap gap-2">
        {KIND_FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className={chip(kind === id)}>{label}</button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-[#64748B]">ამ მხარეში ასეთი ძეგლი მონაცემებში ჯერ არ არის.</p>
      ) : (
        <More key={`${region.id}-${kind}`} items={items}>{(shown) => <MonumentGrid items={shown} />}</More>
      )}
    </>
  )
}

function Services({ section, region: current, onRegion, query, onClearQuery }: RegionProps & {
  section: ServiceSection; query: string; onClearQuery: () => void
}) {
  const services = useMemo(
    () => regionDirectory(current).filter((c) => SERVICE_CATEGORIES[section].includes(c.id)).flatMap((c) => c.priced),
    [current, section],
  )
  const items = query ? services.filter((s) => s.name.toLowerCase().includes(query)) : services
  const title = SECTIONS.find((s) => s.id === section)!.title

  return (
    <>
      <Heading
        title={`${title} — ${current.name}`}
        note="ეს არის სერვისის სახეობები. კონკრეტული ობიექტები, ფასები და დაჯავშნა ჯერ არ არის დამატებული."
      />
      <RegionChips region={current} onRegion={onRegion} />
      {query && (
        <p className="mb-4 text-sm text-[#64748B]">
          ძებნა: „{query}“ ·{" "}
          <button type="button" onClick={onClearQuery} className="cursor-pointer font-semibold text-[#1677FF] hover:underline">ყველას ჩვენება</button>
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-sm text-[#64748B]">ამ მხარეში ასეთი სერვისი ვერ მოიძებნა.</p>
      ) : (
        <More key={`${section}-${current.id}-${query}`} items={items}>
          {(shown: PricedService[]) => (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {shown.map((s) => (
                <li key={s.name} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                  <div className="relative h-32 bg-gray-100 sm:h-40">
                    <img src={sized(s.photo, 500)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    {s.credit && <span className="absolute bottom-1 left-2 right-2 truncate text-[9px] text-white/85 drop-shadow">{s.credit}</span>}
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-bold leading-snug text-[#111827]">{s.name}</h3>
                    {s.desc && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#64748B]">{s.desc}</p>}
                    <p className="mt-2 text-[11px] font-semibold text-amber-700">ფასი დაზუსტებას საჭიროებს</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </More>
      )}
    </>
  )
}

type Scope = "all" | "monuments" | "regions" | "services"

function searchAll(query: string, scope: Scope) {
  const has = (text: string) => text.toLowerCase().includes(query)
  const wants = (s: Scope) => scope === "all" || scope === s
  const regions = OPEN_REGIONS.filter((r) => {
    const g = REGION_GUIDES[r.id]
    return has([r.name, r.places, ...(g ? [g.center, ...g.towns, ...(g.villages ?? []), ...(g.districts?.flatMap((d) => [d.name, ...d.villages]) ?? []), ...g.nature] : [])].join(" "))
  })
  const named = MONUMENTS.filter((m) => has(`${m.ka} ${m.en} ${KIND[m.kind]}`))
  // a city or region name finds no monument by name, so show the monuments of the regions it matched
  const monuments = named.length ? named : MONUMENTS.filter((m) => regions.some((r) => r.areas.includes(m.area)))
  return {
    regions: wants("regions") ? regions : [],
    monuments: wants("monuments") ? monuments : [],
    services: wants("services")
      ? (Object.keys(SERVICE_CATEGORIES) as ServiceSection[]).filter((section) =>
          ADJARA_DIRECTORY.some((c) => SERVICE_CATEGORIES[section].includes(c.id) && c.services.some(has)))
      : [],
  }
}

export default function GeorgiaHub() {
  const [section, setSection] = useState<SectionId | null>(() => (regionFromHash() ? "regions" : null))
  const [region, setRegion] = useState<RegionId>(() => regionFromHash() ?? "tbilisi")
  const [input, setInput] = useState("")
  const [scope, setScope] = useState<Scope>("all")
  const [search, setSearch] = useState<{ query: string; scope: Scope } | null>(null)
  const [serviceQuery, setServiceQuery] = useState("")

  // the region every section shows; an occupied region has no pages, so the sections fall back to the first open one
  const current = OPEN_REGIONS.find((r) => r.id === region) ?? OPEN_REGIONS[0]

  const opened = section !== null || search !== null
  // every page starts at its top, each region's page included
  const pageRegion = section === "regions" ? region : null
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }) }, [section, search, pageRegion])

  // the address leads: a region link, Back and Forward all arrive here
  useEffect(() => {
    const follow = () => {
      const id = regionFromHash()
      if (id) {
        setRegion(id)
        setSearch(null)
        setSection("regions")
      } else if (!window.location.href.endsWith("#")) { // a placeholder href="#" link is not a step back
        setSection((s) => (s === "regions" ? null : s))
      }
    }
    window.addEventListener("hashchange", follow)
    return () => window.removeEventListener("hashchange", follow)
  }, [])

  const showRegion = (id: RegionId) => {
    window.location.hash = regionHash(id)
    setRegion(id)
    setSearch(null)
    setServiceQuery("")
    setSection("regions")
  }
  const open = (id: SectionId | null, query = "") => {
    if (id === "regions") return showRegion(region)
    dropRegionHash()
    setSearch(null)
    setServiceQuery(query)
    setSection(id)
  }
  const runSearch = (text: string, where: Scope) => {
    const query = text.trim().toLowerCase()
    if (!query) return
    setSection(null)
    setSearch({ query, scope: where })
  }
  const submit = (e: FormEvent) => { e.preventDefault(); runSearch(input, scope) }

  const results = search && searchAll(search.query, search.scope)
  const nothing = results && !results.regions.length && !results.monuments.length && !results.services.length
  const field = "flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white/70 px-4 py-3 focus-within:border-[#1677FF] focus-within:ring-2 focus-within:ring-[#1677FF]/15"

  return (
    <div className={`bg-[#F5F7FA] font-['Inter',sans-serif] text-[#111827] ${opened ? "pb-16" : ""}`}>
      {!opened && <Hero>
        <div className="mx-auto max-w-6xl rounded-2xl border border-white/50 bg-white/90 p-5 text-[#111827] shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#64748B]">რისი ნახვა გინდა?</p>
          <form onSubmit={submit} className="flex flex-col gap-4 md:flex-row">
            <label className={`${field} md:flex-1`}>
              <MapPin className="h-5 w-5 shrink-0 text-[#1677FF]" />
              <input
                type="search" value={input} onChange={(e) => setInput(e.target.value)} aria-label="ძებნა"
                placeholder="ძეგლი, ქალაქი ან სერვისი" className="w-full min-w-0 bg-transparent text-sm text-gray-700 outline-none placeholder-gray-400"
              />
            </label>
            <label className={`${field} md:w-60`}>
              <Compass className="h-5 w-5 shrink-0 text-[#1677FF]" />
              <select value={scope} onChange={(e) => setScope(e.target.value as Scope)} aria-label="კატეგორია" className="w-full cursor-pointer bg-transparent text-sm text-gray-700 outline-none">
                <option value="all">ყველა კატეგორია</option>
                <option value="monuments">ძეგლები და ციხეები</option>
                <option value="regions">რეგიონები და ქალაქები</option>
                <option value="services">სერვისები</option>
              </select>
            </label>
            <button type="submit" className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1677FF] px-8 py-3 font-semibold text-white transition-colors hover:bg-blue-600">
              <Search className="h-4 w-4" /> ძებნა
            </button>
          </form>
          {/* every region; on a phone the row scrolls sideways so the card stays on the first screen */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto text-sm [scrollbar-width:none] sm:flex-wrap">
            <span className="mr-1 shrink-0 text-[#64748B]">რეგიონები:</span>
            {REGIONS.map((r) => (
              <button
                key={r.id} type="button" onClick={() => showRegion(r.id)}
                title={r.occupied ? "ოკუპირებული ტერიტორია" : undefined}
                className="shrink-0 cursor-pointer rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-gray-700 transition-colors hover:border-[#1677FF] hover:text-[#1677FF]"
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
      </Hero>}

      {/* the map is a page of its own under the hero: full width, one screen tall */}
      {!opened && (
        <Suspense fallback={<div className="h-svh min-h-[560px] animate-pulse bg-[#202124]" />}>
          <HeritageMap3D onOpenRegion={(id) => { setRegion(id); open("monuments") }} onOpenGuide={showRegion} />
        </Suspense>
      )}

      {opened && <div className="min-h-svh pt-16 sm:pt-20">
        {section && (
          <nav aria-label="სექციები" className="sticky top-16 z-20 border-b border-gray-200 bg-[#F5F7FA]/95 backdrop-blur sm:top-20">
            <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
              <button type="button" onClick={() => open(null)} className={`${chip(false)} inline-flex items-center gap-1.5`}>
                <ArrowLeft className="h-4 w-4" /> ყველა სექცია
              </button>
              {SECTIONS.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === section} onClick={() => open(s.id)} className={chip(s.id === section)}>{s.title}</button>
              ))}
            </div>
          </nav>
        )}

        <div className={`mx-auto px-4 pt-10 ${section === "regions" ? "max-w-[1440px]" : "max-w-6xl"}`}>
          {results && search && (
            <div aria-live="polite">
              <Heading title={`ძებნის შედეგი: „${search.query}“`} />
              <button type="button" onClick={() => setSearch(null)} className={`${chip(false)} mb-6 inline-flex items-center gap-1.5`}>
                <ArrowLeft className="h-4 w-4" /> ყველა სექცია
              </button>
              {nothing && <p className="text-sm text-[#64748B]">ვერაფერი მოიძებნა — სცადეთ სხვა სიტყვა.</p>}
              {(results.regions.length > 0 || results.services.length > 0) && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {results.regions.map((r) => (
                    <button key={r.id} type="button" onClick={() => showRegion(r.id)} className={chip(false)}>რეგიონი: {r.name}</button>
                  ))}
                  {results.services.map((id) => (
                    <button key={id} type="button" onClick={() => open(id, search.query)} className={chip(false)}>
                      {SECTIONS.find((s) => s.id === id)!.title}
                    </button>
                  ))}
                </div>
              )}
              <More key={search.query + search.scope} items={results.monuments}>{(shown) => <MonumentGrid items={shown} />}</More>
            </div>
          )}

          {section === "history" && <History region={current} onRegion={setRegion} />}
          {section === "culture" && <Culture region={current} onRegion={setRegion} />}
          {section === "regions" && (
            <div className="tw-site tw-flow -mx-4 [&_section>div]:pt-0 [&_section>div]:pb-0">
              <RegionGuide selected={region} />
            </div>
          )}
          {section === "monuments" && <Monuments region={current} onRegion={setRegion} />}
          {section && isServiceSection(section) && (
            <Services section={section} region={current} onRegion={setRegion} query={serviceQuery} onClearQuery={() => setServiceQuery("")} />
          )}
          {section === "budget" && (
            <>
              <Heading title="მოგზაურობის ბიუჯეტი" note="ჩაწერე საკუთარი ხარჯები — ჯამი ავტომატურად დაითვლება და ამ ბრაუზერში შეინახება." />
              <BudgetCalculator />
            </>
          )}
        </div>
      </div>}
    </div>
  )
}
