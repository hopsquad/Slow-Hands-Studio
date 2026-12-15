"use client";

import { useState } from "react";

type Row = { key: string; id: string; name: string; price: string; stock: number };

export function VariantRows({ initial }: { initial: Omit<Row, "key">[] }) {
  const [rows, setRows] = useState<Row[]>(initial.map((r) => ({ ...r, key: r.id })));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.key} className="grid grid-cols-[1fr_6rem_5rem] gap-2 items-end">
          <input type="hidden" name="vId" value={r.id} />
          <label>
            <span className="sh-hint">Option</span>
            <input name="vName" defaultValue={r.name} className="sh-input" placeholder="Small, Blue" maxLength={80} />
          </label>
          <label>
            <span className="sh-hint">Price</span>
            <input name="vPrice" defaultValue={r.price} className="sh-input" inputMode="decimal" />
          </label>
          <label>
            <span className="sh-hint">How many</span>
            <input name="vStock" defaultValue={r.stock} className="sh-input" inputMode="numeric" />
          </label>
          <button type="button" className="underline font-semibold text-[0.9rem] text-left" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}>
            Remove {r.name || "option"}
          </button>
        </div>
      ))}
      <button type="button" className="sh-btn sh-btn-quiet sh-btn-sm" onClick={() => setRows((x) => [...x, { key: `n${Date.now()}`, id: "", name: "", price: "", stock: 1 }])}>
        Add an option
      </button>
    </div>
  );
}
