import type { RegionId } from "./regions"

// რეკლამები, რომლებიც რეგიონის გვერდის ჩარჩოში ჩანს (AdFrame).
//
// ახალი რეკლამის გამოქვეყნება:
//   1. ფოტო ჩადეთ საქაღალდეში public/ads/ (სასურველი ზომა 1440×640 px; მთავარი შუაში, ტელეფონზე კიდეები იჭრება)
//   2. ქვემოთ სიაში დაამატეთ ჩანაწერი, მაგალითად:
//        { image: "/ads/my-hotel.jpg", title: "სასტუმროს სახელი", text: "მოკლე წინადადება", link: "https://...", region: "adjara" },
//      region-ის გარეშე რეკლამა ყველა რეგიონში გამოჩნდება.
//   3. საიტი თავიდან გამოაქვეყნეთ.

export interface Ad {
  image: string
  title: string
  text?: string
  /** where a click leads: an address, or "#id" of a section on the same page */
  link: string
  /** absent: shown in every region */
  region?: RegionId
  /** the photo's author and licence, when the licence asks to name them */
  credit?: string
}

const commons = (path: string, file: string): string =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1920px-${file}`

// TravelWord-ის საკუთარი რეკლამები აჭარაზე; პარტნიორის რეკლამით შესაცვლელად წაშალეთ ან ჩაანაცვლეთ ჩანაწერები
export const ADS: Ad[] = [
  {
    image: commons("d/d2", "Black_Sea_coast_of_Georgia_%28country%29%2C_with_skyline_of_Batumi_on_the_horizon.jpg"),
    title: "შავი ზღვა გელოდება", text: "ზღვისპირა აჭარა ერთ დღეში: სარფიდან ქობულეთამდე.",
    link: "#guide-routes", region: "adjara", credit: "Jagermesh / CC BY-SA 2.0",
  },
  {
    image: commons("8/85", "Batumi_Boulevard_Colonnades.jpg"),
    title: "გაისეირნე ბათუმის ბულვარზე", text: "ხეივნები, კოლონადა და ზღვის ხედი — აჭარის ადმინისტრაციულ ცენტრში.",
    link: "#guide-routes", region: "adjara", credit: "Sosotedrd / CC BY-SA 4.0",
  },
  {
    image: commons("8/88", "Mount_Tbeti_%28view_from_Khulo%29.jpg"),
    title: "მწვანე მთები ორ დღეში", text: "მახუნცეთი, ქედა, შუახევი და ხულო ერთ მარშრუტში.",
    link: "#guide-routes", region: "adjara", credit: "Yasuhiro Kojima / CC BY-SA 4.0",
  },
]

/** where requests for a place in the frame are sent */
export const AD_REQUEST_MAIL = `mailto:info@travelword.ge?subject=${encodeURIComponent("რეკლამის განთავსება")}`

// ფასდაკლებები, რომლებიც რეგიონის გვერდის ფასდაკლებების ჩარჩოში ჩანს (DealsFrame).
//
// ახალი ფასდაკლების გამოქვეყნება: ქვემოთ სიაში დაამატეთ ჩანაწერი, მაგალითად:
//   { title: "სასტუმროს სახელი — ორი ღამე", percent: 20, link: "https://...", region: "adjara", until: "2027-01-31" },
// region-ის გარეშე ფასდაკლება ყველა რეგიონში გამოჩნდება; until-ის თარიღის გასვლის შემდეგ აღარ ჩანს.

export interface Deal {
  title: string
  percent: number
  /** where a click leads */
  link: string
  /** absent: shown in every region */
  region?: RegionId
  /** last day it holds, YYYY-MM-DD */
  until?: string
}

export const DEALS: Deal[] = []

export const DEAL_REQUEST_MAIL = `mailto:info@travelword.ge?subject=${encodeURIComponent("ფასდაკლების განთავსება")}`
