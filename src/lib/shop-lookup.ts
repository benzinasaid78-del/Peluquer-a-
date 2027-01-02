import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";
import type { Shop } from "./types";

/** Find a shop by its current slug, or by a previous slug it used before
 *  the owner renamed the link (old QR codes and TV links keep working). */
export async function findShopBySlug(rawSlug: string): Promise<Shop | null> {
  let slug = rawSlug;
  try { slug = decodeURIComponent(rawSlug); } catch { /* keep raw */ }
  slug = slug.trim().toLowerCase();
  const bySlug = await getDocs(query(collection(db(), "shops"), where("slug", "==", slug)));
  if (!bySlug.empty) return { id: bySlug.docs[0].id, ...bySlug.docs[0].data() } as Shop;
  const byOld = await getDocs(query(collection(db(), "shops"), where("previousSlugs", "array-contains", slug)));
  if (!byOld.empty) return { id: byOld.docs[0].id, ...byOld.docs[0].data() } as Shop;
  return null;
}
