import { PrismaClient, type Prisma } from "@prisma/client";
import { utcToZoned, zonedToUtc } from "../src/lib/dates";

const db = new PrismaClient();
const TZ = "America/Tijuana";

// Runs on every deploy but only ever fills an empty site once. Everything here is marked as an example,
// says so on its booking or order form, can't take money, and is removed with one button on the admin home page.

// A Friday some weeks out, at an hour in the studio's timezone.
function friday(weeks: number, hour: number): Date {
  const d = new Date(Date.now() + weeks * 7 * 86_400_000);
  d.setUTCDate(d.getUTCDate() + ((5 - d.getUTCDay() + 7) % 7));
  return zonedToUtc(`${utcToZoned(d, TZ).slice(0, 10)}T${String(hour).padStart(2, "0")}:00`, TZ) as Date;
}

const base = { timezone: TZ, venue: "Las Gaviotas, Baja California", status: "published", sample: true } as const;

const workshops: Prisma.WorkshopCreateManyInput[] = [
  {
    ...base,
    slug: "shell-art",
    title: "Shell art",
    art: "shell",
    color: "terracotta",
    summary: "Pick an object and cover it in shells and pearls.",
    description: "Choose a hand mirror, a trinket box, a hair brush or a compact, then take your time covering it in shells, pearls and little bits of sea glass.\n\nThere's no pattern to follow. Pile it on or keep it simple. It always comes out looking like the person who made it.",
    startsAt: friday(4, 16),
    endsAt: friday(4, 18),
    priceCents: 5000,
    priceNote: "Pesos welcome too.",
    capacity: 12,
    included: "Your object to decorate\nShells, pearls and sea glass\nGlue, tools and an apron\nSomething nice to drink",
    requirements: "No experience needed. Pieces need a few hours to dry, so bring a small box to carry yours home.",
  },
  {
    ...base,
    slug: "cake-decorating",
    title: "Cake decorating",
    art: "cake",
    color: "lavender",
    summary: "Buttercream, bows and as many cherries as you can fit.",
    description: "A small cake of your own, a set of piping tips and a table full of color. We'll show you shells, swags and ruffles, then set you loose.\n\nYou take the whole thing home, if it makes it that far.",
    startsAt: friday(6, 16),
    endsAt: friday(6, 18),
    priceCents: 6500,
    capacity: 16,
    included: "A freshly baked cake with a smooth first coat\nButtercream in lots of colors\nPiping bags and tips\nA box to take it home in",
    requirements: "Contains gluten, dairy and eggs. Tell us about allergies when you book.",
  },
  {
    ...base,
    slug: "painted-fans",
    title: "Painted fans",
    art: "fan",
    color: "marigold",
    summary: "Paint a wooden hand fan, then show it off at sunset.",
    description: "We'll start with a few easy flowers and brush strokes to warm up. Then it's your fan and your colors.\n\nBring a friend. They make very good photos.",
    startsAt: friday(8, 17),
    endsAt: friday(8, 19),
    priceCents: 4500,
    capacity: 3,
    included: "A wooden fan and a spare to practice on\nPaints and brushes\nA tassel to finish it",
    requirements: "Wear something you don't mind getting paint on.",
  },
];

const products: (Prisma.ProductCreateInput & { slug: string })[] = [
  {
    slug: "sacred-heart-cushion",
    title: "Sacred heart cushion",
    collection: "Corazón",
    kind: "one_of_a_kind",
    art: "heart",
    color: "pink",
    summary: "A tufted heart with a watchful eye, set in a pleated round cushion.",
    description: "Tufted by hand and beaded around the edge. There's only one.",
    priceCents: 12000,
    stock: 1,
    pickup: true,
    ships: true,
    shippingCents: 1500,
  },
  {
    slug: "shell-trinket-box",
    title: "Shell trinket box",
    collection: "From the shore",
    kind: "limited",
    art: "box",
    color: "olive",
    summary: "A wooden box under a lid of shells, starfish and pearls.",
    description: "For rings, notes, or the small things you can't explain keeping.",
    priceCents: 6800,
    stock: 4,
    pickup: true,
    ships: true,
    shippingCents: 1200,
  },
  {
    slug: "shell-mirror",
    title: "Shell mirror",
    collection: "From the shore",
    kind: "made_to_order",
    art: "mirror",
    color: "lavender",
    summary: "Made for you, with shells picked to suit.",
    description: "Pick a size and leave a note with the colors you love.",
    priceCents: 4800,
    leadTime: "about two weeks",
    pickup: true,
    ships: true,
    shippingCents: 1200,
    variants: { create: [{ name: "Compact mirror", priceCents: 4800, sort: 0 }, { name: "Hand mirror", priceCents: 7200, sort: 1 }] },
  },
  {
    slug: "custom-tufted-rug",
    title: "Custom tufted rug",
    collection: "",
    kind: "commission",
    art: "rug",
    color: "terracotta",
    summary: "Your idea, turned into something you can stand on.",
    description: "Tell us the size, the colors and what it's for. We'll sketch it with you before any yarn gets cut.",
    leadTime: "four to six weeks",
    pickup: true,
    ships: true,
  },
];

async function main() {
  if (await db.setting.findUnique({ where: { key: "examples" } })) return;
  if ((await db.workshop.count()) + (await db.product.count()) === 0) {
    await db.workshop.createMany({ data: workshops });
    for (const [sort, p] of products.entries()) await db.product.create({ data: { ...p, sort, status: "published", sample: true } });
    console.log(`[seed] ${workshops.length} example workshops and ${products.length} example goods added`);
  }
  await db.setting.create({ data: { key: "examples", value: { added: new Date().toISOString() } } });
}

main()
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
