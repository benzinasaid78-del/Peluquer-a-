"use client";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import type { Interval, OpeningHours, WeekHours } from "@/lib/types";
import { validateDay } from "@/lib/validation";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export function Hours({ shopId }: { shopId: string }) {
  const [days, setDays] = useState<WeekHours | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getDoc(doc(db(), "openingHours", shopId))
      .then((snap) => setDays(snap.exists() ? (snap.data() as OpeningHours).days : {}))
      .catch(() => setMessage("No se ha podido cargar el horario."));
  }, [shopId]);

  if (!days) return <section className="card">{message || "Cargando horario…"}</section>;

  const setDay = (key: string, list: Interval[]) => {
    setDays({ ...days, [key]: list });
    setMessage("");
  };

  async function save() {
    for (let i = 0; i < DAYS.length; i++) {
      const problem = validateDay(days?.[String(i + 1)] ?? []);
      if (problem) return setMessage(`${DAYS[i]}: ${problem}`);
    }
    try {
      await setDoc(doc(db(), "openingHours", shopId), { shopId, days });
      setMessage("Horario guardado.");
    } catch {
      setMessage("No se ha podido guardar.");
    }
  }

  return (
    <section className="card">
      <h2 className="font-bold">Horario</h2>
      <p className="text-sm text-stone-600">Para la pausa del mediodía, añade dos tramos.</p>
      {DAYS.map((label, i) => {
        const key = String(i + 1);
        const list = days[key] ?? [];
        const change = (index: number, patch: Partial<Interval>) =>
          setDay(key, list.map((item, j) => (j === index ? { ...item, ...patch } : item)));
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-medium">{label}{list.length === 0 && " · cerrado"}</span>
              <button className="btn-light" onClick={() => setDay(key, [...list, list.length ? { start: "16:00", end: "20:00" } : { start: "09:00", end: "14:00" }])}>+ Tramo</button>
            </div>
            {list.map((item, j) => (
              <div key={j} className="flex items-center gap-2">
                <input type="time" value={item.start} onChange={(e) => change(j, { start: e.target.value })} />
                <input type="time" value={item.end} onChange={(e) => change(j, { end: e.target.value })} />
                <button className="btn-light" aria-label="Quitar tramo" onClick={() => setDay(key, list.filter((_, k) => k !== j))}>✕</button>
              </div>
            ))}
          </div>
        );
      })}
      <button className="btn" onClick={save}>Guardar horario</button>
      {message && <p className="text-sm">{message}</p>}
    </section>
  );
}
