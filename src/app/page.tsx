import { Storefront } from "@/components/Storefront";
import { BakeryJsonLd } from "@/components/BakeryJsonLd";
import { getCatalog } from "@/lib/store-db";

export const revalidate = 0;

export default async function HomePage() {
  const catalog = await getCatalog();
  const bakeryName = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Bakery";
  const neighborhood = process.env.NEXT_PUBLIC_NEIGHBORHOOD || "Bahria Town Phase 7";
  const city = process.env.NEXT_PUBLIC_CITY || "Gilgit";
  return <><BakeryJsonLd catalog={catalog} /><Storefront catalog={catalog} bakeryName={bakeryName} neighborhood={neighborhood} city={city} /></>;
}
