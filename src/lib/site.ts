// Everything editable from the admin, with the defaults the site starts from. Blank values hide their piece of the site.

export const BUSINESS_DEFAULTS = {
  name: "Slow Hands Studio",
  tagline: "Slow down. Make something. Feel good.",
  founderName: "",
  email: "",
  phone: "",
  location: "Las Gaviotas, Baja California",
  instagramUrl: "https://www.instagram.com/slow.hands.studio/",
  timezone: "America/Tijuana",
  alertEmail: "",
  logoId: "",
  paymentNote: "Nothing to pay right now. We'll write to you about payment.",
  cancellationPolicy: "It happens. Write to us as soon as you know and we'll sort it out together.",
  searchable: false, // false keeps the site out of Google until it is ready
};
export type Business = typeof BUSINESS_DEFAULTS;

export const FEATURE_DEFAULTS = {
  workshops: true,
  goods: true,
  privateEvents: true,
  gallery: true,
  testimonials: true,
  newsletter: true,
  waitlist: true,
};
export type Features = typeof FEATURE_DEFAULTS;
export const FEATURE_LABEL: Record<keyof Features, { name: string; what: string }> = {
  workshops: { name: "Workshops", what: "The workshops page, booking, and the home page section" },
  goods: { name: "Handmade goods", what: "The shop page and the home page section" },
  privateEvents: { name: "Private events", what: "The private events page and its form" },
  gallery: { name: "Gallery", what: "Your photo gallery. It appears once at least three photos are in it" },
  testimonials: { name: "Kind words", what: "Quotes from guests. It appears once you add one" },
  newsletter: { name: "The good things list", what: "The email signup on the home page and in the footer" },
  waitlist: { name: "Waitlists", what: "Lets people leave their email when a workshop is full" },
};

export const ANNOUNCEMENT_DEFAULTS = { on: false, text: "", linkLabel: "", link: "" };
export type Announcement = typeof ANNOUNCEMENT_DEFAULTS;

export const WORDS_DEFAULTS = {
  heroHeadline: "Slow down. Make something. Feel good.",
  heroText: "Handmade things, creative gatherings and little moments of joy. Made for curious hands and open hearts.",
  heroPhotoId: "",
  workshopsTitle: "Come create with us",
  workshopsText: "Small tables, good company, all the materials laid out. No experience needed, ever.",
  bandLine: "Less scrolling, more making.",
  goodsTitle: "Find something special",
  goodsText: "Made by hand, a few at a time. When a piece finds its person, that's it.",
  founderTitle: "Meet the hands behind it all",
  founderPhotoId: "",
  founderStory:
    "Slow Hands Studio started with wanting to make things, and wanting people around the table while doing it.\n\nSo far that has meant tufted rugs, shells glued onto just about everything, painted fans, pressed flowers, cakes piled with buttercream, and one very stubborn piece of furniture.\n\nNone of it has to be perfect. The wobbly line is usually the best part.",
  privateTitle: "Gather your people",
  privateText: "Birthdays, showers, a team that needs a day off the laptop, or just the friends you keep meaning to see. Tell us who's coming and we'll plan something to make together.",
  galleryTitle: "Good days, full tables",
  newsletterTitle: "A little sunshine in your inbox.",
  newsletterText: "New workshops, fresh pieces and the odd bit of inspiration. Only when there's something good to share.",
};
export type Words = typeof WORDS_DEFAULTS;

// Saved values win when the type matches; unknown keys are dropped, so old rows never break a page.
export function merge<T extends Record<string, string | boolean>>(defaults: T, saved: unknown): T {
  const out: Record<string, string | boolean> = { ...defaults };
  if (saved && typeof saved === "object") {
    for (const key of Object.keys(defaults)) {
      const v = (saved as Record<string, unknown>)[key];
      if (typeof v === typeof defaults[key]) out[key] = v as string | boolean;
    }
  }
  return out as T;
}
