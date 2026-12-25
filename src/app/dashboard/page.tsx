"use client";

import { useShop } from "@/components/ShopContext";

export default function DashboardPage() {
  const shop = useShop();
  return (
    <section className="card">
      <h1 className="text-xl font-bold">Tu enlace de reservas</h1>
      <p className="break-all font-mono">/book/{shop.slug}</p>
      <p className="text-sm text-stone-600">La página de reservas estará disponible en la fase 2. Mientras tanto, completa los ajustes.</p>
    </section>
  );
}
