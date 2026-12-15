"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { bookWorkshop, joinNewsletter, joinWaitlist, orderPiece, sendInquiry, type FormState } from "@/app/(site)/actions";
import { money, type CurrencyCode } from "@/lib/format";
import { OCCASIONS } from "@/lib/options";

const START: FormState = { n: 0 };

// Hidden from people, tempting to bots.
function Trap() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
      <label>
        Company
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Notice({ state }: { state: FormState }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.error) ref.current?.focus();
  }, [state]);
  if (!state.error) return null;
  return (
    <p ref={ref} role="alert" tabIndex={-1} className="sh-flash sh-flash-err">
      {state.error}
    </p>
  );
}

function Done({ text }: { text: string }) {
  return (
    <div role="status" className="sh-card text-center !py-10">
      <p className="sh-hand text-4xl text-clay">{text}</p>
    </div>
  );
}

type FieldProps = { name: string; label: string; state: FormState; type?: string; required?: boolean; autoComplete?: string; hint?: string; placeholder?: string; min?: number | string; max?: number | string; maxLength?: number; inputMode?: "tel" | "email" | "numeric"; rows?: number; defaultValue?: string };

function Field({ name, label, state, hint, rows, defaultValue = "", ...rest }: FieldProps) {
  const props = {
    id: `f-${name}`,
    name,
    defaultValue: state.values?.[name] ?? defaultValue,
    className: "sh-input",
    "aria-invalid": state.field === name || undefined,
    "aria-describedby": hint ? `f-${name}-hint` : undefined,
    ...rest,
  };
  return (
    <div>
      <label htmlFor={props.id} className="sh-label">
        {label}
        {rest.required ? null : <span className="sh-hint font-normal"> (optional)</span>}
      </label>
      {rows ? <textarea {...props} rows={rows} /> : <input {...props} />}
      {hint ? (
        <p id={`f-${name}-hint`} className="sh-hint mt-1">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function People({ state, phoneNeeded = false }: { state: FormState; phoneNeeded?: boolean }) {
  return (
    <>
      <Field name="name" label="Your name" state={state} required autoComplete="name" maxLength={80} />
      <div className="grid sm:grid-cols-2 gap-5">
        <Field name="email" label="Email" type="email" state={state} required autoComplete="email" inputMode="email" maxLength={160} />
        <Field name="phone" label="Phone" type="tel" state={state} required={phoneNeeded} autoComplete="tel" inputMode="tel" maxLength={30} />
      </div>
    </>
  );
}

function Stepper({ name, label, max, value, onChange }: { name: string; label: string; max: number; value: number; onChange: (n: number) => void }) {
  const b = "w-13 h-13 rounded-full bg-sand text-2xl font-semibold disabled:opacity-40 hover:bg-line transition-colors";
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="sh-label !mb-0" id={`s-${name}`}>
        {label}
      </span>
      <div className="flex items-center gap-3" role="group" aria-labelledby={`s-${name}`}>
        <button type="button" className={b} onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="One fewer">
          −
        </button>
        <output className="sh-display text-3xl w-8 text-center" aria-live="polite">
          {value}
        </output>
        <button type="button" className={b} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="One more">
          +
        </button>
      </div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

export function BookingForm({ slug, requestKey, priceCents, currency, maxSeats, online, paymentNote }: { slug: string; requestKey: string; priceCents: number; currency: CurrencyCode; maxSeats: number; online: boolean; paymentNote: string }) {
  const [state, action, busy] = useActionState(bookWorkshop, START);
  const [seats, setSeats] = useState(1);
  const pay = online && priceCents > 0;
  return (
    <form action={action} className="space-y-5 relative">
      <Trap />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="requestKey" value={state.values?.requestKey ?? requestKey} />
      <Stepper name="seats" label="Seats" max={maxSeats} value={seats} onChange={setSeats} />
      <div key={state.n} className="space-y-5">
        <People state={state} />
        <Field name="notes" label="Anything we should know?" state={state} rows={2} maxLength={1500} placeholder="Allergies, access, a birthday to celebrate" />
      </div>
      <Notice state={state} />
      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="font-semibold">Total</span>
        <span className="sh-display text-3xl">{priceCents ? money(priceCents * seats, currency) : "Free"}</span>
      </div>
      <button type="submit" disabled={busy} className="sh-btn sh-btn-main w-full">
        {busy ? "One moment" : pay ? "Continue to payment" : seats > 1 ? "Save our seats" : "Save my seat"}
      </button>
      <p className="sh-hint text-center">{pay ? "Secure card payment with Stripe. Your seats are held while you pay." : priceCents ? paymentNote : "Just bring yourself."}</p>
    </form>
  );
}

export function WaitlistForm({ slug }: { slug: string }) {
  const [state, action, busy] = useActionState(joinWaitlist, START);
  const [seats, setSeats] = useState(1);
  if (state.ok) return <Done text={state.ok} />;
  return (
    <form action={action} className="space-y-5 relative">
      <Trap />
      <input type="hidden" name="slug" value={slug} />
      <Stepper name="seats" label="Seats you'd like" max={6} value={seats} onChange={setSeats} />
      <div key={state.n} className="space-y-5">
        <Field name="name" label="Your name" state={state} required autoComplete="name" maxLength={80} />
        <Field name="email" label="Email" type="email" state={state} required autoComplete="email" maxLength={160} />
      </div>
      <Notice state={state} />
      <button type="submit" disabled={busy} className="sh-btn sh-btn-main w-full">
        {busy ? "One moment" : "Join the waitlist"}
      </button>
    </form>
  );
}

type Variant = { id: string; name: string; priceCents: number; left: number | null };

export function OrderForm({ slug, requestKey, priceCents, currency, left, variants, pickup, ships, shippingCents, online }: { slug: string; requestKey: string; priceCents: number; currency: CurrencyCode; left: number | null; variants: Variant[]; pickup: boolean; ships: boolean; shippingCents: number; online: boolean }) {
  const [state, action, busy] = useActionState(orderPiece, START);
  const [variantId, setVariantId] = useState(variants.find((v) => v.left !== 0)?.id ?? "");
  const [how, setHow] = useState(pickup ? "pickup" : "ship");
  const [qtyRaw, setQty] = useState(1);
  const chosen = variants.find((v) => v.id === variantId);
  const max = Math.min(5, (chosen ? chosen.left : left) ?? 5);
  const qty = Math.min(qtyRaw, Math.max(1, max));
  const total = (chosen?.priceCents ?? priceCents) * qty + (how === "ship" ? shippingCents : 0);
  const option = "flex items-start gap-3 rounded-2xl border-[1.5px] border-[#8a7869] bg-paper px-4 py-3 cursor-pointer has-checked:border-clay has-checked:bg-sand has-disabled:opacity-50";
  return (
    <form action={action} className="space-y-5 relative">
      <Trap />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="requestKey" value={state.values?.requestKey ?? requestKey} />
      {variants.length ? (
        <fieldset>
          <legend className="sh-label">Pick yours</legend>
          <div className="grid gap-2">
            {variants.map((v) => (
              <label key={v.id} className={option}>
                <input type="radio" name="variantId" value={v.id} checked={v.id === variantId} onChange={() => setVariantId(v.id)} disabled={v.left === 0} className="sh-check" />
                <span className="flex-1">{v.name}</span>
                <span className="font-semibold">{v.left === 0 ? "Gone" : money(v.priceCents, currency)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {max > 1 ? <Stepper name="qty" label="How many" max={max} value={qty} onChange={setQty} /> : <input type="hidden" name="qty" value="1" />}
      {pickup && ships ? (
        <fieldset>
          <legend className="sh-label">How should it get to you?</legend>
          <div className="grid sm:grid-cols-2 gap-2">
            <label className={option}>
              <input type="radio" name="fulfilment" value="pickup" checked={how === "pickup"} onChange={() => setHow("pickup")} className="sh-check" />
              <span>
                Pickup
                <span className="sh-hint block">Free</span>
              </span>
            </label>
            <label className={option}>
              <input type="radio" name="fulfilment" value="ship" checked={how === "ship"} onChange={() => setHow("ship")} className="sh-check" />
              <span>
                Ship it
                <span className="sh-hint block">{shippingCents ? money(shippingCents, currency) : "Free"}</span>
              </span>
            </label>
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="fulfilment" value={how} />
      )}
      <div key={state.n} className="space-y-5">
        <People state={state} />
        {how === "ship" && !online ? <Field name="address" label="Shipping address" state={state} required rows={2} autoComplete="street-address" maxLength={300} /> : null}
        <Field name="notes" label="A note for the maker" state={state} rows={2} maxLength={1500} />
      </div>
      <Notice state={state} />
      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="font-semibold">Total</span>
        <span className="sh-display text-3xl">{money(total, currency)}</span>
      </div>
      <button type="submit" disabled={busy} className="sh-btn sh-btn-main w-full">
        {busy ? "One moment" : online ? "Continue to payment" : "Ask for this piece"}
      </button>
      <p className="sh-hint text-center">{online ? "Secure card payment with Stripe." : "Nothing to pay now. We'll write back to sort out payment and delivery."}</p>
    </form>
  );
}

export function InquiryForm({ kind, topic = "", button }: { kind: "private_event" | "commission" | "contact"; topic?: string; button: string }) {
  const [state, action, busy] = useActionState(sendInquiry, START);
  if (state.ok) return <Done text={state.ok} />;
  const event = kind === "private_event";
  return (
    <form action={action} className="space-y-5 relative">
      <Trap />
      <input type="hidden" name="kind" value={kind} />
      <div key={state.n} className="space-y-5">
        <People state={state} />
        {event ? (
          <>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field name="eventDate" label="Date you have in mind" type="date" state={state} />
              <Field name="guests" label="How many people, roughly" type="number" min={1} max={500} inputMode="numeric" state={state} />
            </div>
            <Field name="location" label="Where" state={state} maxLength={160} placeholder="Your place, a venue, or not sure yet" />
            <div>
              <label htmlFor="f-topic" className="sh-label">
                What's the occasion?
              </label>
              <select id="f-topic" name="topic" defaultValue={state.values?.topic ?? ""} className="sh-input">
                <option value="">Just because</option>
                {OCCASIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <input type="hidden" name="topic" value={topic} />
        )}
        <Field name="message" label={event ? "What are you dreaming up?" : "Your message"} state={state} required rows={5} maxLength={3000} />
      </div>
      <Notice state={state} />
      <button type="submit" disabled={busy} className="sh-btn sh-btn-main w-full sm:w-auto">
        {busy ? "Sending" : button}
      </button>
    </form>
  );
}

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [state, action, busy] = useActionState(joinNewsletter, START);
  if (state.ok)
    return (
      <p role="status" className="sh-hand text-3xl">
        {state.ok}
      </p>
    );
  return (
    <form action={action} className="relative max-w-lg">
      <Trap />
      <div key={state.n} className="flex flex-col sm:flex-row gap-3">
        <input name="email" type="email" required autoComplete="email" aria-label="Your email" placeholder="Your email" defaultValue={state.values?.email} className="sh-input !text-ink sm:flex-1" maxLength={160} />
        <button type="submit" disabled={busy} className={`sh-btn ${dark ? "sh-btn-main" : "sh-btn-dark"} !min-h-13`}>
          {busy ? "One moment" : "Join the good things list"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="mt-3 font-semibold">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
