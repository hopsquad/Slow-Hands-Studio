import Link from "next/link";
import { notFound } from "next/navigation";
import { addBooking, copyWorkshop, deleteWorkshop, removeWaitlist, saveWorkshop } from "../../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Area, CURRENCIES, Input, Look, Panel, Pick, Publish, Status, Tick, Title } from "@/components/admin/ui";
import { utcToZoned } from "@/lib/dates";
import { money } from "@/lib/format";
import { BOOKING_LABEL, TIMEZONES } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { seatsLeft } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

export default async function WorkshopAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: FlashParams }) {
  await requireAdmin();
  const [{ id }, flash, biz] = await Promise.all([params, searchParams, getBusiness()]);
  const isNew = id === "new";
  const w = isNew ? null : await db.workshop.findUnique({ where: { id }, include: { waitlist: { orderBy: { createdAt: "asc" } }, bookings: { where: { status: { in: ["confirmed", "pending"] } }, orderBy: { createdAt: "asc" }, include: { customer: true } } } });
  if (!isNew && !w) notFound();
  const tz = w?.timezone ?? biz.timezone;
  const left = w ? (await seatsLeft([w])).get(w.id) : 0;

  return (
    <>
      <Flash {...flash} />
      <Title
        action={
          w?.status === "published" ? (
            <Link href={`/workshops/${w.slug}`} className="sh-link">
              See it on the site
            </Link>
          ) : undefined
        }
      >
        {w ? w.title : "New workshop"}
      </Title>

      {w ? (
        <Panel title={`Who's coming (${w.capacity - (left ?? 0)} of ${w.capacity} seats)`} className="mb-6">
          {w.bookings.length ? (
            <div className="overflow-x-auto">
              <table className="sh-table sh-table-guests">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Seats</th>
                    <th>Money</th>
                    <th>Note</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {w.bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/admin/bookings/${b.ref}`} className="sh-link">
                          {b.customer.name}
                        </Link>
                        <span className="sh-hint block">{b.customer.phone || b.customer.email}</span>
                      </td>
                      <td data-label="Seats">{b.seats}</td>
                      <td>{b.amountCents ? (b.paidAt ? "Paid" : `${money(b.amountCents, b.currency)} to collect`) : "Free"}</td>
                      <td className="max-w-56">{b.notes}</td>
                      <td>
                        <Status value={b.status} label={BOOKING_LABEL[b.status]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-soft">No one yet.</p>
          )}
          <details className="mt-5">
            <summary className="cursor-pointer font-semibold py-2.5">Add someone yourself</summary>
            <form action={addBooking} className="mt-4 grid sm:grid-cols-2 gap-4">
              <input type="hidden" name="workshopId" value={w.id} />
              <Input label="Name" name="name" required maxLength={80} />
              <Input label="Email" name="email" type="email" required />
              <Input label="Phone" name="phone" type="tel" />
              <Input label="Seats" name="seats" type="number" min={1} max={50} defaultValue={1} />
              <Tick label="Email them a confirmation" name="tell" defaultChecked />
              <Tick label="Squeeze them in if it's full" name="over" />
              <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm sm:col-span-2 justify-self-start">
                Add to the list
              </button>
            </form>
          </details>
          {w.waitlist.length ? (
            <div className="mt-6 pt-5 border-t border-line">
              <h3 className="font-semibold mb-3">Waitlist</h3>
              <ul className="space-y-2">
                {w.waitlist.map((e) => (
                  <li key={e.id} className="flex flex-wrap justify-between gap-3">
                    <span>
                      {e.name}, {e.seats === 1 ? "1 seat" : `${e.seats} seats`}{" "}
                      <a href={`mailto:${e.email}?subject=${encodeURIComponent(`A seat opened up for ${w.title}`)}`} className="sh-link">
                        {e.email}
                      </a>
                    </span>
                    <form action={removeWaitlist}>
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="workshopId" value={w.id} />
                      <button type="submit" className="underline text-[0.9rem] font-semibold cursor-pointer py-2.5">
                        Take off
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      ) : null}

      <form action={saveWorkshop} className="grid xl:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <input type="hidden" name="id" value={w?.id ?? ""} />
        <div className="space-y-6">
          <Panel title="The basics">
            <div className="space-y-4">
              <Input label="Name" name="title" defaultValue={w?.title} required maxLength={80} placeholder="Shell art" />
              <Input label="One line about it" name="summary" defaultValue={w?.summary} maxLength={200} hint="Shows on the card" />
              <Area label="Tell people more" name="description" defaultValue={w?.description} rows={6} hint="Leave an empty line between paragraphs" />
              <Area label="What's included" name="included" defaultValue={w?.included} rows={4} hint="One thing per line" />
              <Area label="Good to know" name="requirements" defaultValue={w?.requirements} rows={3} hint="Ages, allergies, what to wear" />
            </div>
          </Panel>
          <Panel title="Photos">
            <div className="space-y-5">
              <PhotoPicker name="photoIds" initial={w?.photoIds ?? []} label="Photos" hint="The first one is the cover" />
              <Look art={w?.art ?? "sun"} color={w?.color ?? "terracotta"} />
            </div>
          </Panel>
        </div>
        <div className="grid gap-6 max-xl:contents">
          <Panel className="max-xl:order-last">
            <Publish status={w?.status ?? "draft"} sample={w?.sample} />
          </Panel>
          <Panel title="When">
            <div className="space-y-4">
              <Input label="Day and start time" name="startsAt" type="datetime-local" required defaultValue={w ? utcToZoned(w.startsAt, tz) : ""} />
              <Input label="Ends at" name="endTime" type="time" required defaultValue={w ? utcToZoned(w.endsAt, tz).slice(11) : ""} />
              <Input label="Last day to book" name="bookingDeadline" type="datetime-local" defaultValue={w?.bookingDeadline ? utcToZoned(w.bookingDeadline, tz) : ""} hint="Blank means until it starts" />
              <Pick label="Time zone" name="timezone" defaultValue={tz} options={TIMEZONES} />
            </div>
          </Panel>
          <Panel title="Where">
            <div className="space-y-4">
              <Input label="Place" name="venue" defaultValue={w?.venue ?? biz.location} maxLength={120} hint="Everyone sees this" />
              <Input label="Exact address" name="address" defaultValue={w?.address} maxLength={300} hint="Only guests with a saved spot see this" />
            </div>
          </Panel>
          <Panel title="Seats and price">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Price each" name="price" inputMode="decimal" defaultValue={w ? String(w.priceCents / 100) : ""} placeholder="65" />
              <Pick label="In" name="currency" defaultValue={w?.currency ?? "USD"} options={CURRENCIES} />
              <Input label="Seats" name="capacity" type="number" min={1} max={500} defaultValue={w?.capacity ?? 12} className="col-span-2" />
              <Input label="Price note" name="priceNote" defaultValue={w?.priceNote} maxLength={120} className="col-span-2" placeholder="or $1,000 MXN" />
              <Area label="If plans change" name="cancellationPolicy" defaultValue={w?.cancellationPolicy} rows={3} className="col-span-2" hint="Blank uses the one in Settings" />
            </div>
          </Panel>
        </div>
      </form>

      {w ? (
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <form action={copyWorkshop}>
            <input type="hidden" name="id" value={w.id} />
            <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm">
              Run it again (make a copy)
            </button>
          </form>
          <form action={deleteWorkshop} className="flex items-center gap-4">
            <input type="hidden" name="id" value={w.id} />
            <Tick label="Yes, delete it" name="sure" />
            <button type="submit" className="sh-btn sh-btn-line sh-btn-sm">
              Delete
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}
