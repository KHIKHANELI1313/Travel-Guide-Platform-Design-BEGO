import type { MapAreaId } from "@/components/georgiaMapGeo"

// The heritage map's ground: the 1200 × 720 sheet of georgiaMapGeo. Longitude and latitude map linearly onto it,
// which at Georgia's latitude is within a hair of Web Mercator, so the satellite picture, the outlines and the
// monuments all share these units (one unit ≈ 0.55 km on the ground).
export const W = 1200
export const H = 720
export const px = (lon: number) => 60 + (lon - 39.75) * 150
export const py = (lat: number) => 110 + (43.75 - lat) * 205

/** hand-coloured atlas washes for the old-map layer; neighbouring regions never share one */
const WASH = { sand: "#E2CF9C", sage: "#C8D3A8", peach: "#EBC7A4", rose: "#DDBDB8", slate: "#BFCCCB" }
export const AREA_STYLE: Record<MapAreaId, { tint: string; name: string }> = {
  abkhazia: { tint: WASH.sand, name: "აფხაზეთი" },
  svaneti: { tint: WASH.sage, name: "სვანეთი" },
  samegrelo: { tint: WASH.peach, name: "სამეგრელო" },
  racha: { tint: WASH.rose, name: "რაჭა" },
  imereti: { tint: WASH.slate, name: "იმერეთი" },
  guria: { tint: WASH.sage, name: "გურია" },
  adjara: { tint: WASH.rose, name: "აჭარა" },
  samtskhe: { tint: WASH.sand, name: "სამცხე-ჯავახეთი" },
  kartli: { tint: WASH.peach, name: "შიდა ქართლი" },
  kvemo: { tint: WASH.sage, name: "ქვემო ქართლი" },
  tbilisi: { tint: WASH.rose, name: "თბილისი" },
  mtiuleti: { tint: WASH.sand, name: "მთიულეთი" },
  khevi: { tint: WASH.sage, name: "ხევი" },
  khevsureti: { tint: WASH.rose, name: "ხევსურეთი" },
  tusheti: { tint: WASH.sage, name: "თუშეთი" },
  kakheti: { tint: WASH.slate, name: "კახეთი" },
}

export type LabelKind = "country" | "capital" | "sea" | "nation" | "city" | "town" | "peak" | "foreign" | "park"
export interface MapLabel { text: string; lat: number; lon: number; kind: LabelKind }

/**
 * Place names on the satellite map, most important first: where two would overlap on screen, the later one hides.
 * Positions are approximate town centres (± 1 km), peaks and park centres a little rougher.
 */
export const LABELS: MapLabel[] = [
  { text: "საქართველო", lat: 42.58, lon: 43.78, kind: "country" },
  { text: "თბილისი", lat: 41.715, lon: 44.8, kind: "capital" },
  { text: "შავი ზღვა", lat: 42.55, lon: 40.75, kind: "sea" },
  { text: "ქუთაისი", lat: 42.27, lon: 42.705, kind: "city" },
  { text: "ბათუმი", lat: 41.642, lon: 41.634, kind: "city" },
  { text: "რუსთავი", lat: 41.55, lon: 45.01, kind: "city" },
  { text: "რუსეთი", lat: 43.85, lon: 44.6, kind: "nation" },
  { text: "თურქეთი", lat: 40.95, lon: 41.95, kind: "nation" },
  { text: "სომხეთი", lat: 40.98, lon: 44.35, kind: "nation" },
  { text: "აზერბაიჯანი", lat: 40.9, lon: 45.95, kind: "nation" },
  { text: "ზუგდიდი", lat: 42.508, lon: 41.871, kind: "city" },
  { text: "გორი", lat: 41.985, lon: 44.113, kind: "city" },
  { text: "ფოთი", lat: 42.146, lon: 41.672, kind: "city" },
  { text: "თელავი", lat: 41.919, lon: 45.473, kind: "city" },
  { text: "მესტია", lat: 43.046, lon: 42.729, kind: "town" },
  { text: "სტეფანწმინდა", lat: 42.657, lon: 44.643, kind: "town" },
  { text: "მცხეთა", lat: 41.845, lon: 44.718, kind: "town" },
  { text: "ბორჯომი", lat: 41.839, lon: 43.388, kind: "town" },
  { text: "ახალციხე", lat: 41.639, lon: 42.983, kind: "town" },
  { text: "სიღნაღი", lat: 41.62, lon: 45.922, kind: "town" },
  { text: "ამბროლაური", lat: 42.52, lon: 43.15, kind: "town" },
  { text: "ოზურგეთი", lat: 41.924, lon: 42.007, kind: "town" },
  { text: "ქობულეთი", lat: 41.82, lon: 41.775, kind: "town" },
  { text: "ზესტაფონი", lat: 42.11, lon: 43.05, kind: "town" },
  { text: "სამტრედია", lat: 42.155, lon: 42.335, kind: "town" },
  { text: "სენაკი", lat: 42.27, lon: 42.065, kind: "town" },
  { text: "ხაშური", lat: 41.995, lon: 43.6, kind: "town" },
  { text: "ახალქალაქი", lat: 41.405, lon: 43.486, kind: "town" },
  { text: "მარნეული", lat: 41.475, lon: 44.808, kind: "town" },
  { text: "გურჯაანი", lat: 41.743, lon: 45.8, kind: "town" },
  { text: "დუშეთი", lat: 42.084, lon: 44.696, kind: "town" },
  { text: "ჭიათურა", lat: 42.29, lon: 43.28, kind: "town" },
  { text: "ლაგოდეხი", lat: 41.827, lon: 46.277, kind: "town" },
  { text: "დედოფლისწყარო", lat: 41.465, lon: 46.105, kind: "town" },
  { text: "ხულო", lat: 41.643, lon: 42.304, kind: "town" },
  { text: "სოხუმი", lat: 43.003, lon: 41.023, kind: "town" },
  { text: "ცხინვალი", lat: 42.226, lon: 43.97, kind: "town" },
  { text: "გაგრა", lat: 43.33, lon: 40.22, kind: "town" },
  { text: "მყინვარწვერი", lat: 42.697, lon: 44.518, kind: "peak" },
  { text: "შხარა", lat: 43.0, lon: 43.117, kind: "peak" },
  { text: "უშბა", lat: 43.12, lon: 42.67, kind: "peak" },
  { text: "იალბუზი", lat: 43.355, lon: 42.439, kind: "peak" },
  { text: "სოჭი", lat: 43.585, lon: 39.723, kind: "foreign" },
  { text: "ვლადიკავკაზი", lat: 43.025, lon: 44.682, kind: "foreign" },
  { text: "ნალჩიკი", lat: 43.485, lon: 43.607, kind: "foreign" },
  { text: "გროზნო", lat: 43.317, lon: 45.694, kind: "foreign" },
  { text: "ტრაპიზონი", lat: 41.003, lon: 39.717, kind: "foreign" },
  { text: "რიზე", lat: 41.025, lon: 40.517, kind: "foreign" },
  { text: "ართვინი", lat: 41.183, lon: 41.818, kind: "foreign" },
  { text: "არდაგანი", lat: 41.111, lon: 42.702, kind: "foreign" },
  { text: "ზაქათალა", lat: 41.634, lon: 46.643, kind: "foreign" },
  { text: "შაქი", lat: 41.191, lon: 47.17, kind: "foreign" },
  { text: "ყაზახი", lat: 41.093, lon: 45.366, kind: "foreign" },
  { text: "კოლხეთის ეროვნული პარკი", lat: 42.2, lon: 41.78, kind: "park" },
  { text: "მტირალას ეროვნული პარკი", lat: 41.68, lon: 41.87, kind: "park" },
  { text: "ბორჯომ-ხარაგაულის ეროვნული პარკი", lat: 41.9, lon: 43.28, kind: "park" },
  { text: "ყაზბეგის ეროვნული პარკი", lat: 42.73, lon: 44.6, kind: "park" },
  { text: "თუშეთის ეროვნული პარკი", lat: 42.42, lon: 45.6, kind: "park" },
  { text: "ლაგოდეხის დაცული ტერიტორიები", lat: 41.92, lon: 46.33, kind: "park" },
]
