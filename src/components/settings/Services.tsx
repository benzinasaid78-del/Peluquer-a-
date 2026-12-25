"use client";

import { useState, type FormEvent } from "react";
import type { Service } from "@/lib/types";
import { useShopCollection } from "@/lib/useShopCollection";

const empty = { name: "", price: "", duration: "30" };

export function Services({ shopId }: { shopId: string }) {
  const { items, error, add, update, remove } = useShopCollection<Service>("services", shopId);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [failed, setFailed] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const data = {
      name: form.name.trim(),
      priceCents: Math.round(Number(form.price.replace(",", ".")) * 100),
      durationMin: Number(form.duration),
    };
    if (!data.name || !Number.isFinite(data.priceCents) || data.priceCents < 0) return setFailed("Revisa el nombre y el precio.");
    setFailed("");
    try {
      await (editing ? update(editing, data) : add(data));
      setForm(empty);
      setEditing(null);
    } catch {
      setFailed("No se ha podido guardar.");
    }
  }

  return (
    <section className="card">
      <h2 className="font-bold">Servicios</h2>
      {items.map((s) => (
        <div key={s.id} className="flex items-center justify-between gap-2">
          <span>{s.name} · {(s.priceCents / 100).toFixed(2)} € · {s.durationMin} min</span>
          <span className="flex gap-1">
            <button className="btn-light" onClick={() => { setEditing(s.id); setForm({ name: s.name, price: String(s.priceCents / 100), duration: String(s.durationMin) }); }}>Editar</button>
            <button className="btn-light" onClick={() => confirm(`¿Borrar ${s.name}?`) && remove(s.id)}>Borrar</button>
          </span>
        </div>
      ))}
      <form onSubmit={submit} className="space-y-2">
        <input required placeholder="Nombre (p. ej. Corte)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <div className="flex gap-2">
          <input required inputMode="decimal" placeholder="Precio €" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input required type="number" min={5} max={480} step={5} aria-label="Duración en minutos" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
        </div>
        <button className="btn">{editing ? "Guardar cambios" : "Añadir servicio"}</button>
      </form>
      {(failed || error) && <p className="error">{failed || error}</p>}
    </section>
  );
}
