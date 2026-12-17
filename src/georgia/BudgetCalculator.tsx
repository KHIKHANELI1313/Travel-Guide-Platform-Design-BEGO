import { useEffect, useState } from "react"

// A trip budget from the traveller's own numbers; kept in this browser only.

const ITEMS = ["სასტუმრო", "ტრანსპორტი", "საწვავი", "კვება", "ტურები", "აქტივობები", "ბილეთები", "სხვა"]
const STORAGE_KEY = "georgia-budget"

type Budget = { costs: Record<string, string>; people: string; days: string; limit: string }
const EMPTY: Budget = { costs: {}, people: "1", days: "1", limit: "" }

function load(): Budget {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") }
  } catch {
    return EMPTY
  }
}

const num = (v: string | undefined) => Math.max(0, Number(v) || 0)
const gel = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ₾`
const INPUT = "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-[#1677FF] focus:ring-2 focus:ring-[#1677FF]/15"

function Field({ label, value, onChange, min = 0 }: { label: string; value: string; onChange: (v: string) => void; min?: number }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[#64748B]">{label}</span>
      <input type="number" min={min} inputMode="decimal" value={value} placeholder="0" onChange={(e) => onChange(e.target.value)} className={INPUT} />
    </label>
  )
}

export default function BudgetCalculator() {
  const [budget, setBudget] = useState(load)
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(budget)) } catch { /* private mode */ }
  }, [budget])

  const total = ITEMS.reduce((sum, item) => sum + num(budget.costs[item]), 0)
  const people = Math.max(1, num(budget.people))
  const days = Math.max(1, num(budget.days))
  const limit = num(budget.limit)
  const left = limit - total
  const set = (key: "people" | "days" | "limit") => (v: string) => setBudget((b) => ({ ...b, [key]: v }))

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-3 gap-3 border-b border-gray-100 pb-5">
          <Field label="ადამიანი" value={budget.people} onChange={set("people")} min={1} />
          <Field label="დღე" value={budget.days} onChange={set("days")} min={1} />
          <Field label="ბიუჯეტი (₾)" value={budget.limit} onChange={set("limit")} />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <Field
              key={item} label={`${item} (₾)`} value={budget.costs[item] ?? ""}
              onChange={(v) => setBudget((b) => ({ ...b, costs: { ...b.costs, [item]: v } }))}
            />
          ))}
        </div>
        <button type="button" onClick={() => setBudget(EMPTY)} className="mt-5 cursor-pointer text-sm font-semibold text-[#1677FF] hover:underline">
          გასუფთავება
        </button>
      </div>

      <div className="self-start rounded-2xl bg-[#0B1F3A] p-6 text-white" aria-live="polite">
        <p className="text-sm text-white/60">მთლიანი ხარჯი</p>
        <p className="text-4xl font-bold">{gel(total)}</p>
        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-white/60">ერთ ადამიანზე</dt><dd className="font-semibold">{gel(total / people)}</dd></div>
          <div className="flex justify-between"><dt className="text-white/60">დღეში</dt><dd className="font-semibold">{gel(total / days)}</dd></div>
          {limit > 0 && (
            <div className="flex justify-between">
              <dt className="text-white/60">{left < 0 ? "ბიუჯეტს აჭარბებს" : "დარჩენილი თანხა"}</dt>
              <dd className={`font-semibold ${left < 0 ? "text-rose-300" : "text-emerald-300"}`}>{gel(Math.abs(left))}</dd>
            </div>
          )}
        </dl>
        {total > 0 && (
          <ul className="mt-5 space-y-3 border-t border-white/10 pt-5">
            {ITEMS.filter((item) => num(budget.costs[item]) > 0).map((item) => (
              <li key={item} className="text-xs">
                <div className="flex justify-between"><span>{item}</span><span>{gel(num(budget.costs[item]))}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-[#1677FF]" style={{ width: `${(num(budget.costs[item]) / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
