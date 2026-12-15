"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

async function upload(file: File, gallery: boolean): Promise<{ id: string }> {
  const fd = new FormData();
  fd.set("file", file);
  if (gallery) fd.set("gallery", "1");
  const res = await fetch("/api/admin/media", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({ error: "The upload didn't go through. Try again." }));
  if (!res.ok) throw new Error(data.error);
  return data;
}

function useUpload(onEach: (id: string) => void, gallery: boolean) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const run = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    for (const [i, f] of [...files].entries()) {
      setBusy(files.length > 1 ? `Adding ${i + 1} of ${files.length}` : "Adding");
      try {
        onEach((await upload(f, gallery)).id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The upload didn't go through.");
      }
    }
    setBusy("");
  };
  return { busy, error, run };
}

const ACCEPT = "image/jpeg,image/png,image/webp";

// Photos for one workshop, piece or section. The ids travel with the form in a hidden field; the first is the cover.
export function PhotoPicker({ name, initial, max = 8, label, hint }: { name: string; initial: string[]; max?: number; label: string; hint?: string }) {
  const [ids, setIds] = useState(initial.filter(Boolean));
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useUpload((id) => setIds((x) => (max === 1 ? [id] : [...x, id].slice(0, max))), false);
  return (
    <div>
      <span className="sh-label">{label}</span>
      <input type="hidden" name={name} value={ids.join(",")} />
      <div className="flex flex-wrap gap-3">
        {ids.map((id, i) => (
          <div key={id} className="w-28">
            <img src={`/api/img/${id}?s=small`} alt="" className={`w-28 h-28 rounded-2xl bg-sand ${max === 1 ? "object-contain" : "object-cover"}`} />
            <div className="flex justify-between text-[0.85rem] font-semibold mt-1">
              {i > 0 ? (
                <button type="button" className="underline py-2.5" onClick={() => setIds((x) => [id, ...x.filter((y) => y !== id)])}>
                  Make first
                </button>
              ) : (
                <span className="py-2.5 text-soft">{max > 1 ? "Cover" : ""}</span>
              )}
              <button type="button" className="underline py-2.5" onClick={() => setIds((x) => x.filter((y) => y !== id))}>
                Remove
              </button>
            </div>
          </div>
        ))}
        {max === 1 || ids.length < max ? (
          <button type="button" disabled={Boolean(busy)} onClick={() => input.current?.click()} className="w-28 h-28 rounded-2xl border-2 border-dashed border-[#8a7869] font-semibold text-[0.92rem] hover:bg-sand">
            {busy || (ids.length && max === 1 ? "Swap photo" : "Add photo")}
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept={ACCEPT} multiple={max > 1} hidden onChange={(e) => run(e.target.files).then(() => input.current && (input.current.value = ""))} />
      {error ? (
        <p role="alert" className="text-clay font-semibold mt-2">
          {error}
        </p>
      ) : null}
      {hint ? <p className="sh-hint mt-2">{hint}</p> : null}
    </div>
  );
}

export function GalleryUpload() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useUpload(() => {}, true);
  return (
    <div>
      <button type="button" disabled={Boolean(busy)} onClick={() => input.current?.click()} className="sh-btn sh-btn-main">
        {busy || "Add photos"}
      </button>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => run(e.target.files).then(() => router.refresh())} />
      {error ? (
        <p role="alert" className="text-clay font-semibold mt-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
