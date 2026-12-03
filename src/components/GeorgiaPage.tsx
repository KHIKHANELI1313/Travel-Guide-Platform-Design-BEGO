// Georgia country page. Layout and colour scheme follow the "Pacific" travel template by Colorlib
// (https://colorlib.com); the code, texts and photos are our own. The footer keeps the author credit.
import { useState } from "react"
import { Menu, X } from "lucide-react"
import GeorgiaNumbers from "./GeorgiaNumbers"
import GeorgiaSlider from "./GeorgiaSlider"
import "./georgia-page.css"

type Props = {
  onHome: () => void
  onCountries: () => void
  onHotels: () => void
  onPlanTrip: () => void
}

const commons = (path: string, file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1280px-${file}`

const PHOTO = {
  khikhani: { src: commons("4/41", "Khikhani_Fortress%2C_Ajaria%2C_Georgia.jpg"), credit: "Boris Kuznetsov / CC BY 2.0" },
  ushguli: { src: commons("f/f9", "Ushguli_Svaneti_Georgia.JPG"), credit: "Florian Pinel / CC BY-SA 3.0" },
  gergeti: { src: commons("4/4c", "Gergeti_Trinity_Church_09.23.jpg"), credit: "Supanut Arunoprayote / CC BY 4.0" },
  tbilisi: { src: commons("d/db", "Old_Town_and_Narikala%2C_Tbilisi.jpg"), credit: "Saskia Heijltjes / CC BY-SA 2.0" },
  vardzia: { src: commons("2/20", "2025-05-25_Vardzia_9.jpg"), credit: "Alexkom000 / CC BY 4.0" },
  alaverdi: { src: commons("b/bc", "Alaverdi_Monastery%2C_Kakheti%2C_Georgia.jpg"), credit: "Max Benidze / CC BY-SA 2.0" },
}

const SLIDES = [
  { region: "kazbegi", src: PHOTO.gergeti.src },
  { region: "tbilisi", src: PHOTO.tbilisi.src },
  { region: "svaneti", src: PHOTO.ushguli.src },
  { region: "kakheti", src: PHOTO.alaverdi.src },
  { region: "samtskhe", src: PHOTO.vardzia.src },
  { region: "adjara", src: PHOTO.khikhani.src },
] as const

const NAV = [
  ["მთავარი", "top"],
  ["ჩვენ შესახებ", "about"],
  ["მიმართულებები", "places"],
  ["ტურები", "tours"],
  ["კულტურა", "culture"],
  ["კონტაქტი", "contact"],
] as const

const PLACES = [
  { name: "თბილისი", note: "ძველი ქალაქი", photo: PHOTO.tbilisi },
  { name: "სვანეთი", note: "კოშკების მხარე", photo: PHOTO.ushguli },
  { name: "ყაზბეგი", note: "გერგეტის სამება", photo: PHOTO.gergeti },
  { name: "კახეთი", note: "ღვინის მხარე", photo: PHOTO.alaverdi },
  { name: "აჭარა", note: "ზღვა და მთა", photo: PHOTO.khikhani },
]

const TOURS = [
  { title: "ძველი თბილისი", place: "თბილისი", days: "1 დღე", tag: "ქალაქი", photo: PHOTO.tbilisi },
  { title: "გერგეტი და კავკასიონი", place: "ყაზბეგი", days: "2 დღე", tag: "მთა", photo: PHOTO.gergeti },
  { title: "ალავერდი და მარნები", place: "კახეთი", days: "2 დღე", tag: "ღვინო", photo: PHOTO.alaverdi },
  { title: "უშგულის კოშკები", place: "სვანეთი", days: "4 დღე", tag: "მთა", photo: PHOTO.ushguli },
  { title: "გამოქვაბული ქალაქი", place: "ვარძია", days: "2 დღე", tag: "ისტორია", photo: PHOTO.vardzia },
  { title: "ხიხანის ციხე", place: "აჭარა", days: "3 დღე", tag: "ისტორია", photo: PHOTO.khikhani },
]

const CULTURE = [
  { year: "2013", title: "ქვევრის ღვინო", text: "ქვევრში ღვინის დაყენების ქართული წესი იუნესკოს არამატერიალური მემკვიდრეობის სიაშია.", photo: PHOTO.alaverdi },
  { year: "2001", title: "ქართული მრავალხმიანობა", text: "ქართული ხალხური სიმღერა იუნესკომ კაცობრიობის ზეპირი მემკვიდრეობის შედევრად აღიარა.", photo: PHOTO.ushguli },
  { year: "2016", title: "ქართული დამწერლობა", text: "სამი ქართული ანბანის ცოცხალი კულტურა იუნესკოს წარმომადგენლობით სიაშია შეტანილი.", photo: PHOTO.vardzia },
]

function Heading({ sub, title }: { sub: string; title: string }) {
  return (
    <div className="mb-12 text-center">
      <p className="gp-script">{sub}</p>
      <h2 className="text-3xl md:text-4xl font-semibold">{title}</h2>
    </div>
  )
}

export default function GeorgiaPage({ onHome, onCountries, onHotels, onPlanTrip }: Props) {
  const [menu, setMenu] = useState(false)

  const scrollTo = (id: string) => {
    setMenu(false)
    document.getElementById(`gp-${id}`)?.scrollIntoView({ behavior: "smooth" })
  }

  const links = (
    <>
      {NAV.map(([label, id]) => (
        <button key={id} onClick={() => scrollTo(id)} className="py-2 text-left hover:text-[#f15d30] cursor-pointer">
          {label}
        </button>
      ))}
      <button onClick={onCountries} className="py-2 text-left hover:text-[#f15d30] cursor-pointer">ქვეყნები</button>
    </>
  )

  return (
    <div className="gp" id="gp-top" lang="ka">
      {/* header */}
      <header className="absolute inset-x-0 top-0 z-20 text-white">
        <div className="gp-wrap flex items-center justify-between py-5">
          <button onClick={onHome} className="text-left cursor-pointer">
            <b className="block text-2xl font-bold leading-none">TravelWorld</b>
            <span className="text-xs tracking-[0.3em] uppercase text-white/70">საქართველო</span>
          </button>
          <nav className="hidden lg:flex gap-7 text-sm font-medium">{links}</nav>
          <button className="lg:hidden cursor-pointer" onClick={() => setMenu(!menu)} aria-label="მენიუ" aria-expanded={menu}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && <nav className="lg:hidden flex flex-col bg-[#040e26] px-5 py-3 text-sm">{links}</nav>}
      </header>

      <GeorgiaSlider photos={[...SLIDES]} />

      <GeorgiaNumbers />

      {/* destinations */}
      <section id="gp-places" className="gp-section bg-[#f8f9fa]">
        <div className="gp-wrap">
          <Heading sub="აირჩიეთ ადგილი" title="მიმართულებები" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PLACES.map((p) => (
              <button key={p.name} onClick={onPlanTrip} className="group relative h-80 overflow-hidden rounded-md text-left cursor-pointer">
                <img src={p.photo.src} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                <span className="absolute bottom-4 left-4 text-white">
                  <b className="block text-xl">{p.name}</b>
                  <span className="text-sm text-white/80">{p.note}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* tours */}
      <section id="gp-tours" className="gp-section">
        <div className="gp-wrap">
          <Heading sub="მოგზაურობის იდეები" title="ტურები საქართველოში" />
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {TOURS.map((t) => (
              <article key={t.title} className="gp-card overflow-hidden">
                <div className="relative h-64">
                  <img src={t.photo.src} alt={t.title} loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute left-4 top-4 rounded bg-[#f15d30] px-3 py-1 text-sm font-medium text-white">{t.days}</span>
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-semibold">{t.title}</h3>
                  <p className="text-sm">{t.place} · {t.tag}</p>
                  <button onClick={onPlanTrip} className="mt-4 border-t border-black/10 pt-4 w-full text-left text-sm font-medium text-[#f15d30] cursor-pointer">დაგეგმვა →</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* banner */}
      <section className="relative py-32 text-center text-white">
        <img src={PHOTO.ushguli.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#040e26]/65" />
        <div className="gp-wrap relative">
          <h2 className="mx-auto max-w-2xl text-3xl md:text-4xl font-semibold !text-white">გახადეთ თქვენი მოგზაურობა დასამახსოვრებელი</h2>
          <button onClick={onPlanTrip} className="gp-btn mt-8">დაგეგმეთ მოგზაურობა</button>
        </div>
      </section>

      {/* culture */}
      <section id="gp-culture" className="gp-section bg-[#f8f9fa]">
        <div className="gp-wrap">
          <Heading sub="საინტერესო" title="კულტურული მემკვიდრეობა" />
          <div className="grid gap-7 md:grid-cols-3">
            {CULTURE.map((c) => (
              <article key={c.title} className="gp-card overflow-hidden">
                <img src={c.photo.src} alt="" loading="lazy" className="h-56 w-full object-cover" />
                <div className="p-6">
                  <span className="text-sm font-semibold text-[#f15d30]">იუნესკო · {c.year}</span>
                  <h3 className="my-2 text-lg font-semibold">{c.title}</h3>
                  <p className="text-sm">{c.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* footer */}
      <footer id="gp-contact" className="bg-[#040e26] pt-16 pb-8 text-sm text-white/65">
        <div className="gp-wrap grid gap-10 md:grid-cols-3">
          <div>
            <h3 className="mb-4 text-lg font-semibold !text-white">TravelWorld</h3>
            <p>ერთი პლატფორმა მთელი მსოფლიოსთვის. აღმოაჩინე, დაგეგმე და გამოცადე ყველა მიმართულება.</p>
          </div>
          <div className="flex flex-col items-start">
            <h3 className="mb-4 text-lg font-semibold !text-white">აღმოაჩინე</h3>
            <button onClick={onCountries} className="py-1 hover:text-white cursor-pointer">ქვეყნები</button>
            <button onClick={onHotels} className="py-1 hover:text-white cursor-pointer">სასტუმროები</button>
            <button onClick={onPlanTrip} className="py-1 hover:text-white cursor-pointer">მოგზაურობის დაგეგმვა</button>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-semibold !text-white">ფოტოები · Wikimedia Commons</h3>
            {Object.values(PHOTO).map((p) => <p key={p.src}>{p.credit}</p>)}
          </div>
        </div>
        <p className="gp-wrap mt-10 border-t border-white/10 pt-6 text-center">
          © 2026 TravelWorld · დიზაინის საფუძველი:{" "}
          <a href="https://colorlib.com" target="_blank" rel="noreferrer" className="text-[#f15d30]">Colorlib</a>
        </p>
      </footer>
    </div>
  )
}
