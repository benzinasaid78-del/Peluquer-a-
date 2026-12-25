"use client";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CreateShop } from "@/components/CreateShop";
import { ShopContext } from "@/components/ShopContext";
import { auth, db } from "@/lib/firebase";
import type { Shop } from "@/lib/types";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [shop, setShop] = useState<Shop | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(
    () =>
      onAuthStateChanged(auth(), (user) => {
        if (user) setUid(user.uid);
        else router.replace("/login");
      }),
    [router],
  );

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(db(), "shops", uid),
      (snap) => setShop(snap.exists() ? (snap.data() as Shop) : null),
      () => setError("No se ha podido cargar tu negocio."),
    );
  }, [uid]);

  if (error) return <p className="error">{error}</p>;
  if (!uid || shop === undefined) return <p>Cargando…</p>;
  if (shop === null) return <CreateShop shopId={uid} />;

  return (
    <ShopContext.Provider value={shop}>
      <nav className="flex items-center justify-between gap-2">
        <Link href="/dashboard" className="font-bold">{shop.name}</Link>
        <div className="flex gap-2">
          <Link href="/dashboard/settings" className="btn-light">Ajustes</Link>
          <button className="btn-light" onClick={() => signOut(auth())}>Salir</button>
        </div>
      </nav>
      {children}
    </ShopContext.Provider>
  );
}
