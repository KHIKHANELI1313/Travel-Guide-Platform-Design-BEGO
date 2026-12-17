import { useEffect, useState, type MouseEvent } from "react"
import { ArrowUpRight, MapPin, Megaphone } from "lucide-react"
import { AD_REQUEST_MAIL, ADS } from "./ads"
import type { Region } from "./regions"

// The region page's advertising frame: the region's published ads in turn; while there are none, an invitation to
// advertise.

const LABEL = "absolute top-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur"
const CTA = "mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1677FF] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-600"

export default function AdFrame({ region, center, large }: { region: Region; center: string; large?: boolean }) {
  const ads = ADS.filter((a) => !a.region || a.region === region.id)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const i = ads.length ? index % ads.length : 0
  const ad = ads[i]

  useEffect(() => {
    if (ads.length < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setTimeout(() => setIndex(i + 1), 6000)
    return () => clearTimeout(timer)
  }, [ads.length, i, paused])

  return (
    // the frame: a band of light running around the advertising place (travelword.css)
    <div data-no-reveal className={`rg-frame ${large ? "h-[420px] sm:h-[540px]" : "h-64 sm:h-80"}`}>
    <aside
      aria-label="რეკლამა"
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      className="relative isolate h-full overflow-hidden rounded-[1.25rem] bg-linear-to-br from-[#0B1F3A] via-[#12305A] to-[#1D5FBF] text-white"
    >
      {ad ? (
        <>
          <img key={ad.image} src={ad.image} alt={ad.title} className="absolute inset-0 -z-10 h-full w-full object-cover motion-safe:animate-[tw-rise_0.7s_ease-out_backwards]" />
          <span className="absolute inset-0 -z-10 bg-linear-to-t from-[#020617]/90 via-[#020617]/30 to-transparent" />
          <span className={LABEL}>რეკლამა</span>
          <a href={AD_REQUEST_MAIL} className="absolute top-3 right-3 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold backdrop-blur transition-colors hover:bg-black/75">
            რეკლამის განთავსება
          </a>
          {ad.credit && <span className="absolute left-3 top-11 rounded-full bg-black/45 px-2.5 py-1 text-[10px] text-white/90">ფოტო: {ad.credit}</span>}
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <p className={`font-heading text-2xl font-bold ${large ? "sm:text-5xl" : "sm:text-3xl"}`}>{ad.title}</p>
            {ad.text && <p className={`text-sm text-white/80 ${large ? "mt-3 sm:text-lg" : "mt-1"}`}>{ad.text}</p>}
            <a
              href={ad.link} className={CTA}
              {...(ad.link.startsWith("#")
                // a section of this page: scroll there and leave the address (it names the region) as it is
                ? { onClick: (e: MouseEvent) => { e.preventDefault(); document.getElementById(ad.link.slice(1))?.scrollIntoView({ behavior: "smooth" }) } }
                : { target: "_blank", rel: "noopener noreferrer sponsored" })}
            >
              ვრცლად <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          {ads.length > 1 && (
            <div className="absolute bottom-4 right-4 flex gap-1.5">
              {ads.map((a, n) => (
                <button
                  key={a.image} type="button" onClick={() => setIndex(n)} aria-label={`რეკლამა ${n + 1}`} aria-pressed={n === i}
                  className={`h-2.5 cursor-pointer rounded-full transition-all ${n === i ? "w-7 bg-white" : "w-2.5 bg-white/50"}`}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <Megaphone className="absolute -right-8 top-8 -z-10 h-56 w-56 -rotate-12 text-white/10" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-2xl border-2 border-dashed border-white/30" />
          <span className={LABEL}>სარეკლამო ადგილი</span>
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold backdrop-blur">
            <MapPin className="h-3.5 w-3.5" /> {center}
          </span>
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            <p className="flex items-center gap-2 font-heading text-2xl sm:text-3xl font-bold">
              <Megaphone className="h-6 w-6 shrink-0 text-[#7CB3FF]" /> თქვენი რეკლამა აქ
            </p>
            <p className="mt-1 text-sm text-white/80">სასტუმრო, რესტორანი ან ტური — {region.name}</p>
            <a href={AD_REQUEST_MAIL} className={CTA}>
              რეკლამის განთავსება <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </>
      )}
    </aside>
    </div>
  )
}
