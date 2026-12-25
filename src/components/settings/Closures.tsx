"use client";

import { useState, type FormEvent } from "react";
import type { Closure } from "@/lib/types";
import { useShopCollection } from "@/lib/useShopCollection";

const empty = { from: "", to: "", reason: "" };

export function Closures({ shopId }: { shopId: string }) {
  const { items, error, add, remove } = useShopCollection<Closure>("closures", shopId);
  const [form, setForm] = useState(empty);
  const [failed, setFailed] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const to = form.to || form.from;
    if (to < form.from) return setFailed("La fecha final es anterior a la inicial.");
    setFailed("");
    await add({ ...form, to });
    setForm(empty);
  }

  return (
    <section className="card">
      <h2 className="font-bold">Vacaciones y festivos</h2>
      {[...items].sort((a, b) => a.from.localeCompare(b.from)).map((c) => (
        <div key={c.id} className="flex items-center justify-between gap-2">
          <span>{c.from}{c.to !== c.from && ` → ${c.to}`} {c.reason}</span>
          <button className="btn-light" onClick={() => remove(c.id)}>Borrar</button>
        </div>
      ))}
      <form onSubmit={submit} className="space-y-2">
        <label className="block text-sm">Desde<input required type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></label>
        <label className="block text-sm">Hasta (opcional)<input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></label>
        <input placeholder="Motivo" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <button className="btn">Añadir cierre</button>
      </form>
      {(failed || error) && <p className="error">{failed || error}</p>}
    </section>
  );
}
