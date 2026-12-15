export function getProductImages(product: { images?: string[]; imageUrl?: string }): string[] {
  const images = Array.isArray(product.images) ? product.images.filter((image) => typeof image === "string" && image) : [];
  return images.length ? images : product.imageUrl ? [product.imageUrl] : [];
}
