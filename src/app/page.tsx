import { Storefront } from "@/components/Storefront";
import { BakeryJsonLd } from "@/components/BakeryJsonLd";
import { getCatalog } from "@/lib/store-db";

export const revalidate = 0;

export default async function HomePage() {
  const catalog = await getCatalog();
  return <><BakeryJsonLd catalog={catalog} /><Storefront catalog={catalog} /></>;
}
