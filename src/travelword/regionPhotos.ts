// Wikimedia Commons photos of the region page: its hero, districts, natural sights and routes. A region or item with
// no entry here falls back to the region's own photo (hero) or to a layout without photos. `credit` is the author and
// licence shown on each photo.

export interface Photo {
  photo: string
  credit: string
}

const commons = (path: string, file: string, width = 960): string =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/${width}px-${file}`

export const DISTRICT_PHOTOS: Partial<Record<string, Photo>> = {
  "ქობულეთი": { photo: commons("5/51", "Kobuleti_Beach.JPG"), credit: "MIKHEIL / CC BY-SA 4.0" },
  "ხელვაჩაური": { photo: commons("b/bb", "Machakhelistskali_and_Chorokhi_confluence.jpg"), credit: "Yasuhiro Kojima / CC BY-SA 4.0" },
  "ქედა": {
    photo: commons("c/ce", "%E1%83%96%E1%83%95%E1%83%90%E1%83%A0%E1%83%98%E1%83%A1_%E1%83%94%E1%83%99%E1%83%9A%E1%83%94%E1%83%A1%E1%83%98%E1%83%90.jpg"),
    credit: "G.N / CC BY-SA 3.0",
  },
  "შუახევი": { photo: commons("c/c8", "Darchidzeebi.jpg"), credit: "M. / CC BY-SA 4.0" },
  "ხულო": { photo: commons("1/19", "Khulo%2C_wiev_from_Tago_Cableway_Station.jpg"), credit: "Gaga.vaa / CC BY-SA 4.0" },
}

export const NATURE_PHOTOS: Partial<Record<string, Photo>> = {
  "მტირალას ეროვნული პარკი": { photo: commons("d/de", "Waterfall_in_Mtirala_National_Park.JPG"), credit: "Philipp Weigell / CC BY 3.0" },
  "მახუნცეთის ჩანჩქერი": {
    photo: commons("4/4d", "Makhuntseti_Waterfall_-_%E1%83%9B%E1%83%90%E1%83%AE%E1%83%A3%E1%83%9C%E1%83%AA%E1%83%94%E1%83%97%E1%83%98%E1%83%A1_%E1%83%A9%E1%83%90%E1%83%9C%E1%83%A9%E1%83%A5%E1%83%94%E1%83%A0%E1%83%98_-_panoramio_%281%29.jpg"),
    credit: "Wojciech Biegun / CC BY-SA 3.0",
  },
  "ბათუმის ბოტანიკური ბაღი": { photo: commons("6/66", "Batumi_Botanical_Garden_%28Batumi_botanikos_sodas%29.jpg"), credit: "Gytis / CC BY 2.0" },
  "მაჭახელას ეროვნული პარკი": { photo: commons("9/98", "Machakhela_National_Park_2023-09-01-5.jpg"), credit: "Alexey Komarov / CC BY-SA 4.0" },
}

export const ROUTE_PHOTOS: Partial<Record<string, Photo>> = {
  "ზღვისპირა აჭარა": { photo: commons("6/61", "Batumi_skyline_as_seen_from_Mtsvane_Kontskhi_cape.jpg"), credit: "Lex Kravetski / CC BY 2.0" },
  "მთიანი აჭარა": { photo: commons("8/88", "Mount_Tbeti_%28view_from_Khulo%29.jpg"), credit: "Yasuhiro Kojima / CC BY-SA 4.0" },
}
