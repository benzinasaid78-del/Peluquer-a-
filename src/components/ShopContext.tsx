"use client";

import { createContext, useContext } from "react";
import type { Shop } from "@/lib/types";

export const ShopContext = createContext<Shop | null>(null);

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside the dashboard");
  return shop;
}
