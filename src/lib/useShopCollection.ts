"use client";

import { addDoc, collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "./firebase";
import type { WithId } from "./types";

export function useShopCollection<T extends { shopId: string }>(name: string, shopId: string) {
  const [items, setItems] = useState<WithId<T>[]>([]);
  const [error, setError] = useState("");

  useEffect(
    () =>
      onSnapshot(
        query(collection(db(), name), where("shopId", "==", shopId)),
        (snap) => setItems(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))),
        () => setError("No se han podido cargar los datos."),
      ),
    [name, shopId],
  );

  return {
    items,
    error,
    add: (data: Omit<T, "shopId">) => addDoc(collection(db(), name), { ...data, shopId }),
    update: (id: string, data: Partial<Omit<T, "shopId">>) => updateDoc(doc(db(), name, id), data as object),
    remove: (id: string) => deleteDoc(doc(db(), name, id)),
  };
}
