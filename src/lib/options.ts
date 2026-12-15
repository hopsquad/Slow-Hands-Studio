export const COLORS = ["terracotta", "olive", "marigold", "pink", "lavender"] as const;
export type Color = (typeof COLORS)[number];
export const COLOR_LABEL: Record<Color, string> = { terracotta: "Terracotta", olive: "Olive", marigold: "Marigold", pink: "Petal pink", lavender: "Lavender" };
export function asColor(v: string): Color {
  return (COLORS as readonly string[]).includes(v) ? (v as Color) : "terracotta";
}

export const ARTS = ["sun", "heart", "shell", "fan", "brush", "cake", "rug", "drawing", "flower", "box", "mirror"] as const;
export type ArtName = (typeof ARTS)[number];
export const ART_LABEL: Record<ArtName, string> = {
  sun: "Sun",
  heart: "Sacred heart",
  shell: "Seashell",
  fan: "Painted fan",
  brush: "Flower brush",
  cake: "Cake",
  rug: "Rug",
  drawing: "Line drawing",
  flower: "Flower",
  box: "Shell box",
  mirror: "Hand mirror",
};
export function asArt(v: string): ArtName {
  return (ARTS as readonly string[]).includes(v) ? (v as ArtName) : "sun";
}

export const KIND_LABEL = {
  one_of_a_kind: "One of a kind",
  limited: "Small batch",
  standard: "In stock",
  made_to_order: "Made to order",
  commission: "Custom commission",
} as const;

export const STATUS_LABEL = { draft: "Draft", published: "On the site", archived: "Archived" } as const;
export const BOOKING_LABEL = { pending: "Waiting for payment", confirmed: "Confirmed", cancelled: "Cancelled", expired: "Not finished" } as const;
export const ORDER_LABEL = { pending: "Waiting for payment", requested: "Asked for", paid: "Paid", fulfilled: "Handed over", cancelled: "Cancelled", expired: "Not finished" } as const;
export const INQUIRY_LABEL = { new: "New", contacted: "Contacted", quoted: "Quoted", confirmed: "Confirmed", closed: "Closed" } as const;
export const INQUIRY_KIND_LABEL = { private_event: "Private event", commission: "Custom piece", contact: "Hello" } as const;

export const OCCASIONS = ["Birthday", "Bridal or baby shower", "Friends getting together", "Community event", "Team or company day", "Something else"] as const;
export const PAID_METHODS = ["cash", "card", "transfer", "Venmo", "Zelle", "other"] as const;
export const TIMEZONES = [
  { id: "America/Tijuana", label: "Baja California (Tijuana, Rosarito, Ensenada)" },
  { id: "America/Los_Angeles", label: "California (San Diego, Los Angeles)" },
  { id: "America/Mexico_City", label: "Central Mexico" },
  { id: "America/Denver", label: "Mountain" },
  { id: "America/Chicago", label: "Central" },
  { id: "America/New_York", label: "Eastern" },
] as const;
