// Places, stories and creator spotlights: the editorial side of the marketplace.
// Every one of them leads back to pieces that can be bought.

export type Region = {
  slug: string;
  city: string;
  country: string;
  blurb: string;
  crafts: string[];
  /** Hero background until there are photographs. */
  tone: string;
};

export const regions: Region[] = [
  {
    slug: "kano",
    city: "Kano",
    country: "Nigeria",
    blurb:
      "Indigo dye pits in use for five centuries, leather from the Kurmi market, and beadwork passed down through families.",
    crafts: ["Indigo dyeing", "Leatherwork", "Beadwork", "Embroidered caps", "Woven mats"],
    tone: "bg-[#3B2A1A]",
  },
  {
    slug: "ilorin",
    city: "Ilorin",
    country: "Nigeria",
    blurb: "Aso-oke looms in family compounds, strips woven by hand and sewn into cloth for weddings and naming days.",
    crafts: ["Aso-oke weaving", "Adire", "Tailoring"],
    tone: "bg-[#4A1A24]",
  },
  {
    slug: "abeokuta",
    city: "Abeokuta",
    country: "Nigeria",
    blurb: "The home of adire: cloth tied, stitched or painted with cassava paste, then dipped in indigo until it turns almost black.",
    crafts: ["Adire", "Indigo dyeing", "Batik"],
    tone: "bg-[#1C2A4A]",
  },
  {
    slug: "enugu",
    city: "Enugu",
    country: "Nigeria",
    blurb: "Crochet and knit studios turning out throws, sets and jackets, often to the buyer's own colours.",
    crafts: ["Crochet", "Knitwear"],
    tone: "bg-[#5A4030]",
  },
  {
    slug: "kumasi",
    city: "Kumasi",
    country: "Ghana",
    blurb: "Kente weavers in Bonwire and adinkra stampers in Ntonso, a short drive from the city's markets.",
    crafts: ["Kente", "Adinkra printing", "Tailoring"],
    tone: "bg-[#4A3A10]",
  },
  {
    slug: "accra",
    city: "Accra",
    country: "Ghana",
    blurb: "Knitwear, baskets and bead studios, with Bolga baskets brought down from the north.",
    crafts: ["Knitwear", "Basketry", "Beadwork"],
    tone: "bg-[#3A3A1A]",
  },
  {
    slug: "tamale",
    city: "Tamale",
    country: "Ghana",
    blurb: "Smock weaving, shea butter pressed by women's cooperatives, and carvers working in local hardwoods.",
    crafts: ["Prints", "Shea and soap", "Carving"],
    tone: "bg-[#4A2E1A]",
  },
  {
    slug: "dakar",
    city: "Dakar",
    country: "Senegal",
    blurb: "Batik, raffia and wax-print studios, and some of the continent's best-known jewellers.",
    crafts: ["Batik", "Raffia", "Jewellery"],
    tone: "bg-[#5A3A2A]",
  },
  {
    slug: "nairobi",
    city: "Nairobi",
    country: "Kenya",
    blurb: "Leather workshops in the city's industrial area, stitching bags and sandals by hand.",
    crafts: ["Leatherwork", "Beadwork", "Sandals"],
    tone: "bg-[#2E2A1A]",
  },
];

export function getRegion(slug: string) {
  return regions.find((region) => region.slug === slug);
}

export type Story = {
  slug: string;
  section: string;
  title: string;
  author: string;
  readMinutes: number;
  /** Day and month it ran. */
  published: string;
  heroTone: string;
  standfirst?: string;
  body: string[];
  quote?: string;
  /** Pieces in "Shop this story". */
  productIds: string[];
};

export const stories: Story[] = [
  {
    slug: "kofar-mata-dye-pits",
    section: "Textile histories",
    title: "Five hundred years in the Kofar Mata dye pits",
    author: "Zainab Musa",
    readMinutes: 8,
    published: "28 Oct",
    heroTone: "bg-[#6E2434]",
    body: [
      "The pits at Kofar Mata are older than most of the city around them. Dyers still work the same way: indigo leaves, ash and water left to ferment for weeks, cloth dipped again and again until it turns almost black.",
      "Each pit belongs to a family, and each family guards its own mix. Some add the ash of a particular tree; some leave the vat to rest for a month before the first dip. The colour that comes out is never quite the same twice, which is the point.",
      "Fewer young people take up the work than a generation ago. Orders from abroad, paid for before a cloth is cut, are part of why some are coming back.",
    ],
    quote: "My grandfather dyed here. My children will dye here. The cloth remembers.",
    productIds: ["indigo-adire-kaftan", "adire-cushion-covers", "adire-fabric-yard"],
  },
  {
    slug: "fatima-bello",
    section: "Creator stories",
    title: "Twenty-six years of wedding beads",
    author: "Zainab Musa",
    readMinutes: 6,
    published: "4 Nov",
    heroTone: "bg-[#C08B3E]",
    body: [
      "Fatima Bello strings the same patterns her mother made for brides in Kofar Mata. A collar is planned on paper before a single bead is cut, so the colours fall where the bride wants them.",
      "Four women in the neighbourhood learned the work from her. Between them they finish a wedding set in about ten days.",
    ],
    quote: "A bride should be able to pick out her own colours from across the hall.",
    productIds: ["coral-wedding-bead-set", "layered-bead-necklace", "brass-bead-cuff"],
  },
];

export function getStory(slug: string) {
  return stories.find((story) => story.slug === slug);
}

export type Spotlight = {
  slug: string;
  creatorSlug: string;
  week: number;
  tone: string;
  questions: { q: string; a: string }[];
};

export const spotlights: Spotlight[] = [
  {
    slug: "yinka-adeyemi",
    creatorSlug: "yinka-adeyemi",
    week: 44,
    tone: "bg-[#C9AE8E]",
    questions: [
      {
        q: "How did you start?",
        a: "My aunt had a loom in her compound. I was eight the first time she let me pass the shuttle. I still use her patterns, but in colours she'd have called loud.",
      },
      {
        q: "What does one wrap dress take?",
        a: "Three days on the loom, one day to cut and sew. Longer when the weather is wet — the thread won't sit right.",
      },
    ],
  },
  {
    slug: "awa-diop",
    creatorSlug: "awa-diop",
    week: 43,
    tone: "bg-[#8C5A3C]",
    questions: [
      {
        q: "Why raffia?",
        a: "It grows near my mother's village and it takes dye beautifully. Most people think of it as rough. I like proving them wrong.",
      },
      {
        q: "What are you making now?",
        a: "Evening clutches, lined with wax print. The first ones go to buyers as soon as my shop is verified.",
      },
    ],
  },
];

export function getSpotlight(slug: string) {
  return spotlights.find((item) => item.slug === slug);
}
