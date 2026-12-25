"use client";

import { useShop } from "@/components/ShopContext";
import { Closures } from "@/components/settings/Closures";
import { Hours } from "@/components/settings/Hours";
import { Rules } from "@/components/settings/Rules";
import { Services } from "@/components/settings/Services";
import { Team } from "@/components/settings/Team";

export default function SettingsPage() {
  const shop = useShop();
  return (
    <>
      <Services shopId={shop.shopId} />
      <Team shopId={shop.shopId} />
      <Hours shopId={shop.shopId} />
      <Closures shopId={shop.shopId} />
      <Rules shop={shop} />
    </>
  );
}
