"use client";

import { doc, updateDoc } from "firebase/firestore";
import { useState, type FormEvent } from "react";
import { db } from "@/lib/firebase";
import type { Shop } from "@/lib/types";

export function Rules({ shop }: { shop: Shop }) {
  const [notice, setNotice] = useState(String(shop.minNoticeMinutes));
  const [cancel, setCancel] = useState(String(shop.cancelLimitHours));
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await updateDoc(doc(db(), "shops", shop.shopId), { minNoticeMinutes: Number(notice), cancelLimitHours: Number(cancel) });
      setMessage("Guardado.");
    } catch {
      setMessage("No se ha podido guardar.");
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2 className="font-bold">Normas de reserva</h2>
      <label className="block text-sm">Antelación mínima (minutos)<input required type="number" min={0} value={notice} onChange={(e) => setNotice(e.target.value)} /></label>
      <label className="block text-sm">Plazo para cancelar (horas antes)<input required type="number" min={0} value={cancel} onChange={(e) => setCancel(e.target.value)} /></label>
      <button className="btn">Guardar</button>
      {message && <p className="text-sm">{message}</p>}
    </form>
  );
}
