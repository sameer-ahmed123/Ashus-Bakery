import type { Product } from "@/types/store";

export function keepSingleFeatured(products: Product[], preferredId?: string): Product[] {
  const featuredId = preferredId && products.some((product) => product.id === preferredId)
    ? preferredId
    : products.find((product) => product.isFeatured)?.id;

  return products.map((product) => {
    const isFeatured = product.id === featuredId;
    return product.isFeatured === isFeatured ? product : { ...product, isFeatured };
  });
}
