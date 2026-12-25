"use client";

import { useState, type FormEvent } from "react";
import type { Staff } from "@/lib/types";
import { useShopCollection } from "@/lib/useShopCollection";

export function Team({ shopId }: { shopId: string }) {
  const { items, error, add, remove } = useShopCollection<Staff>("staff", shopId);
  const [name, setName] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await add({ name: name.trim() });
    setName("");
  }

  return (
    <section className="card">
      <h2 className="font-bold">Equipo</h2>
      {items.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-2">
          <span>{p.name}</span>
          <button className="btn-light" onClick={() => confirm(`¿Borrar ${p.name}?`) && remove(p.id)}>Borrar</button>
        </div>
      ))}
      <form onSubmit={submit} className="flex gap-2">
        <input required placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Añadir</button>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
