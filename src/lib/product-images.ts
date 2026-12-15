export function getProductImages(product: { images?: string[]; imageUrl?: string }): string[] {
  const images = Array.isArray(product.images) ? product.images.filter((image) => typeof image === "string" && image) : [];
  const productImages = images.length ? images : product.imageUrl ? [product.imageUrl] : [];
  return productImages.filter((image) => {
    try {
      return new URL(image, "https://local").hostname !== "images.unsplash.com";
    } catch {
      return false;
    }
  });
}
