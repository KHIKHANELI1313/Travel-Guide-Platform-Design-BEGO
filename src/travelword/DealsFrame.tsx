import { ArrowUpRight, MapPin, Percent } from "lucide-react"
import { DEAL_REQUEST_MAIL, DEALS } from "./ads"
import type { Region } from "./regions"

// The region page's discounts frame: the region's discounts that have not run out; while there are none, an
// invitation to publish one.

const CTA = "inline-flex items-center gap-1.5 rounded-full bg-[#1677FF] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-blue-600"

export default function DealsFrame({ region, center }: { region: Region; center: string }) {
  const today = new Date().toLocaleDateString("sv-SE") // YYYY-MM-DD, local time
  const deals = DEALS.filter((d) => (!d.region || d.region === region.id) && (!d.until || d.until >= today))

  return (
    <aside
      aria-label="ფასდაკლებები" data-no-reveal
      className="flex h-full min-h-80 flex-col rounded-3xl bg-linear-to-br from-[#0B1F3A] to-[#16407A] p-5 sm:p-6 text-white ring-1 ring-sand-200"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B1F3A]">ფასდაკლებები · რეკლამა</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-3 py-1 text-[11px] font-semibold">
          <MapPin className="h-3.5 w-3.5" /> {center}
        </span>
      </div>

      {deals.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-400 text-[#0B1F3A]">
            <Percent className="h-10 w-10" />
          </span>
          <p className="mt-4 font-heading text-2xl sm:text-3xl font-bold">თქვენი ფასდაკლება აქ</p>
          <p className="mt-1 text-sm text-white/80">სასტუმრო, რესტორანი ან ტური — {region.name}</p>
          <a href={DEAL_REQUEST_MAIL} className={`mt-5 ${CTA}`}>
            ფასდაკლების განთავსება <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {deals.map((d) => (
            <li key={`${d.title}-${d.link}`}>
              <a
                href={d.link} target="_blank" rel="noopener noreferrer sponsored"
                className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 transition-colors hover:bg-white/20"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-amber-400 font-heading text-lg font-bold text-[#0B1F3A]">
                  -{d.percent}%
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug">{d.title}</span>
                  {d.until && <span className="block text-xs text-white/70">ძალაშია {d.until.split("-").reverse().join(".")}-მდე</span>}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
