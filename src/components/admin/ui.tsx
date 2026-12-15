import Link from "next/link";
import { ART_LABEL, ARTS, COLOR_LABEL, COLORS, PAID_METHODS, STATUS_LABEL } from "@/lib/options";

export function Title({ children, note, action }: { children: React.ReactNode; note?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
      <div>
        <h1 className="sh-display text-[clamp(2rem,4vw,2.9rem)]">{children}</h1>
        {note ? <p className="text-soft mt-2 max-w-[62ch]">{note}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, note, children, className = "" }: { title?: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`sh-card ${className}`}>
      {title ? <h2 className="sh-display text-2xl mb-1">{title}</h2> : null}
      {note ? <p className="sh-hint mb-4">{note}</p> : title ? <div className="h-3" /> : null}
      {children}
    </section>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };
export function Input({ label, hint, className = "", ...props }: InputProps) {
  return (
    <label className={`block ${className}`}>
      <span className="sh-label">{label}</span>
      <input className="sh-input" {...props} />
      {hint ? <span className="sh-hint block mt-1">{hint}</span> : null}
    </label>
  );
}

export function Area({ label, hint, className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="sh-label">{label}</span>
      <textarea className="sh-input" {...props} />
      {hint ? <span className="sh-hint block mt-1">{hint}</span> : null}
    </label>
  );
}

export function Pick({ label, options, hint, className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; options: readonly { id: string; label: string }[] }) {
  return (
    <label className={`block ${className}`}>
      <span className="sh-label">{label}</span>
      <select className="sh-input" {...props}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      {hint ? <span className="sh-hint block mt-1">{hint}</span> : null}
    </label>
  );
}

export function Tick({ label, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="flex gap-3 items-start cursor-pointer">
      <input type="checkbox" className="sh-check" {...props} />
      <span>
        {label}
        {hint ? <span className="sh-hint block">{hint}</span> : null}
      </span>
    </label>
  );
}

export const entries = (o: Record<string, string>) => Object.entries(o).map(([id, label]) => ({ id, label }));
export const CURRENCIES = [
  { id: "USD", label: "US dollars" },
  { id: "MXN", label: "Mexican pesos" },
] as const;

export function Look({ art, color }: { art: string; color: string }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Pick label="Drawing" name="art" defaultValue={art} options={ARTS.map((id) => ({ id, label: ART_LABEL[id] }))} hint="Shown until you add a photo" />
      <Pick label="Color" name="color" defaultValue={color} options={COLORS.map((id) => ({ id, label: COLOR_LABEL[id] }))} />
    </div>
  );
}

export function Publish({ status, sample }: { status: string; sample?: boolean }) {
  return (
    <div className="space-y-4">
      <Pick label="Where it stands" name="status" defaultValue={status} options={entries(STATUS_LABEL)} />
      {sample ? <Tick label="This is still an example" hint="Untick it when you've made it your own" name="sample" defaultChecked /> : null}
      <button type="submit" className="sh-btn sh-btn-main w-full">
        Save
      </button>
    </div>
  );
}

const TONE: Record<string, string> = { published: "good", confirmed: "good", paid: "good", fulfilled: "good", sent: "good", pending: "wait", requested: "hot", new: "hot", quoted: "wait", contacted: "wait", logged: "wait", failed: "hot" };
export function Status({ value, label }: { value: string; label: string }) {
  return <span className={`sh-status ${TONE[value] ? `sh-status-${TONE[value]}` : ""}`}>{label}</span>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="sh-card text-center !py-14">
      <p className="sh-display text-2xl">{title}</p>
      {children ? <div className="text-soft mt-2">{children}</div> : null}
    </div>
  );
}

export function Filters({ base, current, options }: { base: string; current: string; options: { id: string; label: string }[] }) {
  return (
    <div className="flex gap-2 flex-wrap mb-6">
      {options.map((o) => (
        <Link key={o.id} href={`${base}?show=${o.id}`} aria-current={o.id === current ? "true" : undefined} className="px-4 py-2.5 rounded-2xl bg-sand font-semibold text-[0.95rem] aria-[current=true]:bg-ink aria-[current=true]:text-canvas">
          {o.label}
        </Link>
      ))}
    </div>
  );
}

export function PaidForm({ action, refCode, amount, tell }: { action: (fd: FormData) => Promise<void>; refCode: string; amount: number; tell?: boolean }) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="ref" value={refCode} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amount" name="amount" inputMode="decimal" defaultValue={(amount / 100).toFixed(2)} required />
        <Pick label="How" name="method" options={PAID_METHODS.map((m) => ({ id: m, label: m[0].toUpperCase() + m.slice(1) }))} />
      </div>
      {tell ? <Tick label="Email them a thank you" name="tell" defaultChecked /> : null}
      <button type="submit" className="sh-btn sh-btn-main sh-btn-sm">
        Mark paid
      </button>
    </form>
  );
}
