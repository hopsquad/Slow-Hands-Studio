// Default wording for every email. Any of these can be rewritten on /admin/messages.

export type TemplateKey =
  | "booking_confirmed"
  | "booking_cancelled"
  | "waitlist_joined"
  | "order_paid"
  | "order_requested"
  | "inquiry_received"
  | "payment_returned"
  | "owner_booking"
  | "owner_order"
  | "owner_inquiry"
  | "owner_payment_issue";

export type Template = { label: string; when: string; to: "guest" | "owner"; subject: string; body: string };

export const TEMPLATE_VARS = ["name", "ref", "title", "date", "time", "place", "seats", "total", "payment", "link", "note", "business"] as const;

export const TEMPLATES: Record<TemplateKey, Template> = {
  booking_confirmed: {
    label: "Spot saved",
    when: "When a guest books a workshop",
    to: "guest",
    subject: "You're in! {title}, {date}",
    body: "Hi {name},\n\nYour spot is saved for {title}.\n\n{date}, {time}\n{place}\nSeats: {seats}\n{payment}\n\nEverything you need, including a calendar file, is here:\n{link}\n\nCome as you are. We'll have the table ready.\n\n{business}",
  },
  booking_cancelled: {
    label: "Booking cancelled",
    when: "When you cancel a booking and tick the box to tell the guest",
    to: "guest",
    subject: "Your booking for {title} is cancelled",
    body: "Hi {name},\n\nYour booking {ref} for {title} on {date} is cancelled.\n{payment}\n\nWe hope to make something with you another time.\n\n{business}",
  },
  waitlist_joined: {
    label: "On the waitlist",
    when: "When someone joins a waitlist",
    to: "guest",
    subject: "You're on the waitlist for {title}",
    body: "Hi {name},\n\nYou're on the list for {title} on {date}. If a seat opens up, we'll write to you.\n\n{business}",
  },
  order_paid: {
    label: "Order paid",
    when: "When a handmade piece is paid for",
    to: "guest",
    subject: "It's yours: {title}",
    body: "Hi {name},\n\nThank you. {title} is yours.\n\nTotal: {total}\n{note}\n\nYour order page:\n{link}\n\nMade by hand, shared with heart.\n\n{business}",
  },
  order_requested: {
    label: "Piece asked for",
    when: "When someone asks for a piece while online payment is off",
    to: "guest",
    subject: "We got your note about {title}",
    body: "Hi {name},\n\nThank you for wanting to take {title} home. We'll write to you soon to sort out payment and how it gets to you.\n\nTotal: {total}\nReference: {ref}\n\n{link}\n\n{business}",
  },
  inquiry_received: {
    label: "Message received",
    when: "When someone sends a private event, custom piece or contact form",
    to: "guest",
    subject: "Got your note",
    body: "Hi {name},\n\nThank you for writing. Your note arrived and we'll get back to you soon.\n\n{note}\n\n{business}",
  },
  payment_returned: {
    label: "Payment returned",
    when: "When a payment arrives after the last seat or piece is gone",
    to: "guest",
    subject: "We're sorry, {title} filled up",
    body: "Hi {name},\n\nWhile you were paying, the last of {title} went to someone else. {payment}\n\nWe're sorry about that. Write back and we'll let you know what's coming next.\n\n{business}",
  },
  owner_booking: {
    label: "New booking alert",
    when: "Sent to you for every new booking",
    to: "owner",
    subject: "New booking: {title}, {seats} seat(s)",
    body: "{name} booked {seats} seat(s) for {title} on {date}.\n{payment}\n{note}\n\n{link}",
  },
  owner_order: {
    label: "New order alert",
    when: "Sent to you for every order or request",
    to: "owner",
    subject: "New order: {title}",
    body: "{name} wants {title}.\nTotal: {total}\n{payment}\n{note}\n\n{link}",
  },
  owner_inquiry: {
    label: "New message alert",
    when: "Sent to you for every form on the site",
    to: "owner",
    subject: "New message from {name}",
    body: "{name} wrote to you.\n\n{note}\n\n{link}",
  },
  owner_payment_issue: {
    label: "Payment needs a look",
    when: "Sent to you when a late payment had to be returned",
    to: "owner",
    subject: "Late payment on {ref}",
    body: "{name} paid {total} for {title} after it was gone. {payment}\n\n{link}",
  },
};

export const TEMPLATE_KEYS = Object.keys(TEMPLATES) as TemplateKey[];
export const isTemplateKey = (k: string): k is TemplateKey => (TEMPLATE_KEYS as string[]).includes(k);

// Fills {vars}; unknown names stay as typed so a typo is visible. Closes the gap an empty value leaves.
export function render(text: string, vars: Record<string, string>): string {
  return text
    .split("\n")
    .flatMap((line) => {
      const filled = line.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? vars[name] : whole)).trimEnd();
      return filled === "" && line.trim() !== "" ? [] : [filled];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function mergeTemplate(key: TemplateKey, saved: unknown): Template {
  const base = TEMPLATES[key];
  if (!saved || typeof saved !== "object") return base;
  const s = saved as Record<string, unknown>;
  const pick = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v : d);
  return { ...base, subject: pick(s.subject, base.subject), body: pick(s.body, base.body) };
}
