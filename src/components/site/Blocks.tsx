import type { Photo } from "@/lib/server/media";
import { paragraphs } from "@/lib/format";
import type { ArtName, Color } from "@/lib/options";
import { Art, rufflePath, Sparkle, Squiggle } from "../Art";
import { PhotoImg } from "./Picture";

const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><path d='${rufflePath(200, 200, 182, 30, 28)}'/></svg>`)}")`;

// Any photo, trimmed with a pleated edge.
export function Ruffle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`aspect-square overflow-hidden ${className}`} style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}>
      {children}
    </div>
  );
}

export function Heading({ title, text, children, className = "" }: { title: string; text?: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={`sh-rise flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 md:mb-14 ${className}`}>
      <div>
        <h2 className="sh-display sh-h2 max-w-[16ch]">{title}</h2>
        {text ? <p className="sh-lead mt-4">{text}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function PageTitle({ title, text, art, color }: { title: string; text?: string; art: ArtName; color: Color }) {
  return (
    <section className="sh-wrap pt-8 md:pt-14 pb-12 md:pb-16 grid md:grid-cols-[1fr_auto] items-center gap-6">
      <div>
        <h1 className="sh-display sh-h1 max-w-[12ch]">{title}</h1>
        {text ? <p className="sh-lead mt-6">{text}</p> : null}
      </div>
      <div className={`sh-${color} grid place-items-center overflow-hidden max-md:order-first max-md:w-full max-md:aspect-[16/9] max-md:rounded-[34px_28px_36px_26px] md:w-80 md:aspect-[4/5] md:rounded-t-full md:rounded-b-[30px] md:rotate-2`}>
        <Art name={art} className="sh-sway w-[50%] md:w-[84%]" />
      </div>
    </section>
  );
}

export function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`sh-prose ${className}`}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

// The line band: one sentence, big, in the handwriting.
export function Band({ text }: { text: string }) {
  return (
    <section className="relative bg-moss text-canvas sh-hem sh-hem-top my-5" style={{ "--hem": "var(--color-moss)" } as React.CSSProperties}>
      <div className="sh-wrap py-14 md:py-20 flex items-center justify-center gap-5 md:gap-10 text-center">
        <Sparkle className="w-8 md:w-12 shrink-0 text-marigold" />
        <p className="sh-hand text-[clamp(2.6rem,8vw,5.6rem)]">{text}</p>
        <Sparkle className="w-8 md:w-12 shrink-0 text-pink" />
      </div>
    </section>
  );
}

const MADE: { art: ArtName; color: string; name: string; shape: string }[] = [
  { art: "shell", color: "terracotta", name: "Shell art", shape: "rounded-t-full rounded-b-[26px]" },
  { art: "fan", color: "marigold", name: "Painted fans", shape: "rounded-[30px]" },
  { art: "brush", color: "olive", name: "Pressed flower brushes", shape: "rounded-full" },
  { art: "cake", color: "lavender", name: "Cake decorating", shape: "rounded-[30px]" },
  { art: "rug", color: "pink", name: "Tufted rugs", shape: "rounded-t-full rounded-b-[26px]" },
  { art: "drawing", color: "marigold", name: "Line drawing", shape: "rounded-full" },
];

export function MadeSoFar() {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-8">
      {MADE.map((m, i) => (
        <li key={m.name} className={`sh-lift sh-rise text-center ${i % 2 ? "lg:mt-10" : ""}`}>
          <div className={`aspect-[4/5] grid place-items-center overflow-hidden sh-${m.color} ${m.shape}`}>
            <Art name={m.art} className="sh-art w-[80%]" />
          </div>
          <p className="mt-3 font-semibold">{m.name}</p>
        </li>
      ))}
    </ul>
  );
}

export function GalleryGrid({ photos }: { photos: Photo[] }) {
  return (
    <div className="columns-2 md:columns-3 gap-3 md:gap-5">
      {photos.map((p) => (
        <PhotoImg key={p.id} photo={p} sizes="(min-width: 768px) 380px, 50vw" className="w-full h-auto mb-3 md:mb-5 rounded-[24px_20px_26px_18px]" />
      ))}
    </div>
  );
}

export function Founder({ title, story, photo, framed = false, children }: { title: string; story: string; photo?: Photo; framed?: boolean; children?: React.ReactNode }) {
  return (
    <div className="grid md:grid-cols-[0.85fr_1fr] gap-10 md:gap-20 items-center">
      <div className="relative max-w-[440px] w-full mx-auto">
        {photo ? (
          <Ruffle>
            <PhotoImg photo={photo} sizes="(min-width: 768px) 440px, 90vw" className="w-full h-full object-cover" />
          </Ruffle>
        ) : (
          <div className={framed ? "sh-terracotta rounded-[44px_36px_48px_32px] p-6" : ""}>
            <Art name="heart" className="sh-sway w-full" />
          </div>
        )}
      </div>
      <div className="sh-rise">
        <h2 className="sh-display sh-h2">{title}</h2>
        <Squiggle className="w-40 mt-5 mb-7 text-marigold" />
        <Paragraphs text={story} className="text-[1.12rem] max-w-[52ch]" />
        {children}
      </div>
    </div>
  );
}

// Escapes "<" so saved text can never close the script tag.
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
