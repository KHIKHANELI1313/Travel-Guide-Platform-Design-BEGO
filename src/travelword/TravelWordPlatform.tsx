import { useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import {
  AlertTriangle, ConciergeBell, MapPin, Phone, Search, Store, Users, X,
  type LucideIcon,
} from "lucide-react"
import { ADJARA_DIRECTORY } from "./adjaraServices"
import PlatformRules, { RULES_ID } from "./PlatformRules"
import RegionGuide, { GUIDE_ID } from "./RegionGuide"
import type { RegionId } from "./regions"
import RegionsMap from "./RegionsMap"
import { SERVICES_ID } from "./RegionServices"
import "./travelword.css"

// TravelWord Georgia — regions: the regions map with each region's services, the region guide and the platform's rules
// (the trip-planner page).
// Noto Sans Georgian is loaded by travelword.css.

type Category = "stay" | "food" | "transport" | "tours" | "attractions" | "activities"

const HERO_IMG = {
  src: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Gergeti_Trinity_Church_09.23.jpg/1920px-Gergeti_Trinity_Church_09.23.jpg",
  credit: "Supanut Arunoprayote / CC BY 4.0",
}

const SECTIONS: Array<[id: string, label: string]> = [
  ["regions", "რეგიონები"],
  [GUIDE_ID, "გზამკვლევი"],
  [RULES_ID, "წესები"],
  ["safety", "უსაფრთხოება & 112"],
]

const REGION_OPTIONS: Array<[RegionId | "all", string]> = [
  ["all", "ყველა რეგიონი"],
  ["tbilisi", "თბილისი"],
  ["adjara", "აჭარა (ბათუმი, ქობულეთი...)"],
  ["kazbegi", "მცხეთა-მთიანეთი (ყაზბეგი, გუდაური...)"],
  ["imereti", "იმერეთი (ქუთაისი, წყალტუბო...)"],
  ["kakheti", "კახეთი (თელავი, სიღნაღი...)"],
  ["svaneti", "სამეგრელო-ზემო სვანეთი (მესტია...)"],
  ["samtskhe", "სამცხე-ჯავახეთი (ბორჯომი, ბაკურიანი...)"],
  ["racha", "რაჭა-ლეჩხუმი"],
  ["guria", "გურია (ურეკი, ბახმარო...)"],
  ["shida-kartli", "შიდა ქართლი (გორი, უფლისციხე...)"],
  ["kvemo-kartli", "ქვემო ქართლი (დმანისი, ბოლნისი...)"],
]

const SERVICE_OPTIONS: Array<[Category | "all", string]> = [
  ["all", "ყველა სერვისი"],
  ["stay", "სასტუმროები & საცხოვრებელი"],
  ["food", "კვება & რესტორნები"],
  ["transport", "ტრანსპორტი & ტრანსფერი"],
  ["tours", "გიდები & ტურები"],
  ["attractions", "ღირსშესანიშნაობები"],
  ["activities", "აქტივობები & გართობა"],
]

const GUEST_OPTIONS: Array<[string, string]> = [
  ["1", "1 სტუმარი"],
  ["2", "2 სტუმარი"],
  ["3", "3-4 სტუმარი"],
  ["5", "5+ სტუმარი / ჯგუფი"],
]

const POPULAR: Array<[RegionId, string]> = [
  ["tbilisi", "თბილისი"],
  ["adjara", "ბათუმი"],
  ["kazbegi", "ყაზბეგი"],
  ["imereti", "ქუთაისი"],
  ["svaneti", "მესტია"],
]

const BUSINESS_REGIONS = [
  "თბილისი", "აჭარა", "გურია", "იმერეთი", "კახეთი", "მცხეთა-მთიანეთი", "რაჭა-ლეჩხუმი",
  "სამეგრელო-ზემო სვანეთი", "სამცხე-ჯავახეთი", "ქვემო ქართლი", "შიდა ქართლი",
]
// a business joins one of the directory's categories
const BUSINESS_CATEGORIES = ADJARA_DIRECTORY.map((c) => `${c.emoji} ${c.name}`)

// scroll the page to the section `id` (its scroll-margin, in travelword.css, leaves room for the fixed nav)
function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
}

function SectionLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent) => { e.preventDefault(); scrollToSection(id) }
  return <a href={`#${id}`} onClick={onClick} className={className}>{children}</a>
}

// portal: the page wrapper's enter animation would otherwise trap the fixed overlay in its stacking context
function Modal({ open, onClose, title, subtitle, wide, children }: {
  open: boolean; onClose: () => void; title: string; subtitle: string; wide?: boolean; children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div
      className="tw-site fixed inset-0 bg-forest-900/60 backdrop-blur-xs z-60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`bg-cream border border-sand-200 w-full ${wide ? "max-w-lg max-h-[90vh] overflow-y-auto" : "max-w-md"} rounded-2xl p-6 shadow-2xl shadow-forest-950/30 relative`}
      >
        <button onClick={onClose} aria-label="დახურვა" className="absolute top-4 right-4 text-ink-mute hover:text-ink-soft cursor-pointer">
          <X className="w-5 h-5" />
        </button>
        <h3 className="font-heading text-2xl font-bold text-forest-900 mb-1">{title}</h3>
        <p className="text-xs text-ink-soft mb-6">{subtitle}</p>
        {children}
      </div>
    </div>,
    document.body,
  )
}

const inputCls = "w-full border border-sand-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
const fieldLabelCls = "block text-xs font-semibold text-ink-soft mb-1"


// one cell of the search card, styled like the home page's search fields
function SearchField({ label, icon: Icon, value, options, onChange, className = "" }: {
  label: string; icon: LucideIcon; value: string; options: Array<[string, string]>
  onChange: (v: string) => void; className?: string
}) {
  return (
    <label className={`flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white/70 px-4 py-3 backdrop-blur focus-within:border-[#1677FF] focus-within:ring-2 focus-within:ring-[#1677FF]/15 cursor-pointer ${className}`}>
      <Icon className="h-5 w-5 shrink-0 text-[#1677FF]" />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 cursor-pointer bg-transparent text-sm text-gray-700 outline-none"
      >
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )
}

export default function TravelWordPlatform() {
  const [region, setRegion] = useState<RegionId | "all">("all")
  const [service, setService] = useState<Category | "all">("all")
  const [guests, setGuests] = useState("2")
  const [mapRegion, setMapRegion] = useState<RegionId>("tbilisi")
  const [modal, setModal] = useState<"business" | null>(null)
  const closeModal = () => setModal(null)

  // open a region on the regions map
  const showRegion = (id: RegionId) => {
    setRegion(id)
    setMapRegion(id)
    scrollToSection("regions")
  }

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    if (region !== "all") showRegion(region)
    // a service type opens the regions map's services band
    else scrollToSection(service === "all" ? "regions" : SERVICES_ID)
  }

  return (
    <div className="tw-site bg-paper text-ink antialiased">
      <main className="tw-flow" data-no-reveal>
        {/* Hero and search — laid out like the home page: a dark hero under the site header, the search card over its edge */}
        <div>
          <section className="relative isolate flex min-h-[58svh] flex-col overflow-hidden bg-[#020617] text-white sm:min-h-[72svh]">
            <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
              <img src={HERO_IMG.src} alt="" fetchPriority="high" className="w-full h-full object-cover motion-safe:animate-[tw-hero-zoom_16s_ease-out_both]" />
              <div className="absolute inset-0 bg-linear-to-b from-[#020617]/70 via-[#020617]/40 to-[#020617]/80" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(22,119,255,0.18)_0%,transparent_55%)]" />
            </div>

            <div className="flex flex-1 items-center justify-center px-4 pt-24 pb-20 text-center sm:pt-32 sm:pb-28">
              <div className="max-w-4xl">
                <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-gold-300">საქართველოს ტურისტული პლატფორმა</p>
                <h1 className="mb-4 text-3xl font-bold leading-tight text-balance sm:text-5xl">
                  აღმოაჩინე საქართველო, <span className="text-gold-300">რეალური ფასებით</span>
                </h1>
                <p className="mx-auto max-w-2xl text-sm leading-relaxed text-white/80 text-pretty sm:text-lg">
                  სასტუმროები, ტრანსპორტი, გიდები, რესტორნები და აქტივობები საქართველოს ყველა რეგიონში — ერთ სივრცეში.
                </p>
              </div>
            </div>
            <span className="absolute right-4 top-18 text-[10px] text-white/45 sm:top-22">
              გერგეტის სამება · ფოტო: {HERO_IMG.credit}
            </span>
          </section>

          <section className="relative z-10 -mt-10 px-4 sm:-mt-16 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-6xl rounded-2xl border border-white/50 bg-white/80 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold uppercase tracking-wider text-[#94A3B8]">სად გინდა წასვლა?</p>
                <button
                  type="button"
                  onClick={() => setModal("business")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1677FF] px-3 py-2 text-sm font-semibold text-[#1677FF] transition-colors hover:bg-[#1677FF] hover:text-white cursor-pointer"
                >
                  <Store className="h-4 w-4" /> ბიზნესის დამატება
                </button>
              </div>

              <form onSubmit={handleSearch} className="flex flex-col gap-4 md:flex-row">
                <SearchField
                  className="md:flex-1" label="მიმართულება / რეგიონი" icon={MapPin}
                  value={region} options={REGION_OPTIONS} onChange={(v) => setRegion(v as RegionId | "all")}
                />
                <SearchField
                  className="md:w-60" label="სერვისის ტიპი" icon={ConciergeBell}
                  value={service} options={SERVICE_OPTIONS} onChange={(v) => setService(v as Category | "all")}
                />
                <SearchField
                  className="md:w-48" label="სტუმრები" icon={Users}
                  value={guests} options={GUEST_OPTIONS} onChange={setGuests}
                />
                <button
                  type="submit"
                  className="flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#1677FF] px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-600 sm:px-8"
                >
                  <Search className="h-4 w-4" /> ძებნა
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-1 text-[#94A3B8]">პოპულარული:</span>
                {POPULAR.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => showRegion(id)}
                    className="rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-gray-700 transition-colors hover:border-[#1677FF] hover:text-[#1677FF] cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <nav aria-label="გვერდის ნაწილები" className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-gray-200 pt-4 text-sm font-medium">
                {SECTIONS.map(([id, label]) => (
                  <SectionLink key={id} id={id} className="text-[#111827] transition-colors hover:text-[#1677FF]">{label}</SectionLink>
                ))}
              </nav>
            </div>
          </section>
        </div>

        {/* Regions map — every region on an outline map of Georgia, with the picked one's services beside it */}
        <RegionsMap selected={mapRegion} onSelect={setMapRegion} onAddBusiness={() => setModal("business")} />

        {/* Region guide — the picked region's centre, towns, nature, monuments, routes and map */}
        <RegionGuide selected={mapRegion} />

        {/* Platform rules — the general rules and the special rules of 100 fields */}
        <PlatformRules />

        {/* 112 */}
        <section id="safety" className="py-12 sm:py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto bg-cream p-6 md:p-8 rounded-2xl shadow-sm border border-sand-200 flex flex-col md:flex-row items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="grow text-center md:text-left">
                <h3 className="text-2xl font-bold text-[#111827]">უსაფრთხოება და საგანგებო სამსახურები</h3>
                <p className="text-sm text-ink-soft mt-1">
                  საქართველოში მოგზაურობისას ნებისმიერი საგანგებო სიტუაციის დროს (სასწრაფო სამედიცინო დახმარება, პოლიცია, სამაშველო, მთის სამაშველო) დარეკეთ ერთიან ნომერზე:
                </p>
              </div>
              <div className="shrink-0 text-center">
                <a href="tel:112" className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white text-2xl font-black px-6 py-3 rounded-xl shadow-md transition-colors">
                  <Phone className="w-6 h-6" /> 112
                </a>
                <span className="block text-xs text-ink-mute mt-1">უფასო / 24-საათიანი</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Modal
        open={modal === "business"} onClose={closeModal} wide
        title="ბიზნესის / სერვისის დამატება" subtitle="განათავსეთ თქვენი მომსახურება TravelWord-ის პლატფორმაზე"
      >
        <form
          onSubmit={(e) => { e.preventDefault(); alert("მადლობა! თქვენი განაცხადი მიღებულია და ადმინისტრატორი გადაამოწმებს მონაცემებს."); closeModal() }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="tw-biz-name" className={fieldLabelCls}>ობიექტის / სერვისის დასახელება</label>
            <input id="tw-biz-name" type="text" required className={inputCls} placeholder="მაგ: სასტუმრო ყაზბეგი ვიუ" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tw-biz-region" className={fieldLabelCls}>რეგიონი</label>
              <select id="tw-biz-region" className={inputCls}>
                {BUSINESS_REGIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tw-biz-category" className={fieldLabelCls}>კატეგორია</label>
              <select id="tw-biz-category" className={inputCls}>
                {BUSINESS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="tw-biz-price" className={fieldLabelCls}>სასტარტო ფასი (GEL)</label>
            <input id="tw-biz-price" type="number" placeholder="მაგ: 50" required className={inputCls} />
          </div>
          <div>
            <label htmlFor="tw-biz-phone" className={fieldLabelCls}>საკონტაქტო ტელეფონი</label>
            <input id="tw-biz-phone" type="tel" placeholder="+995 5XX XX XX XX" required className={inputCls} />
          </div>
          <button type="submit" className="w-full bg-[#1677FF] hover:bg-blue-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer">
            განაცხადის გაგზავნა
          </button>
        </form>
      </Modal>
    </div>
  )
}
