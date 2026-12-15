import type { Catalog } from "@/types/store";
import { getProductImages } from "@/lib/product-images";

export function BakeryJsonLd({ catalog }: { catalog: Catalog }) {
  const name = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen";
  const neighborhood = process.env.NEXT_PUBLIC_NEIGHBORHOOD || "Your Neighborhood";
  const city = process.env.NEXT_PUBLIC_CITY || "Your City";
  const url = process.env.NEXT_PUBLIC_SITE_URL || "https://example.com";
  const prices = catalog.products.flatMap((item) => item.variants.map((variant) => variant.price));
  const featured = catalog.products.find((item) => item.isFeatured);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["FoodEstablishment", "LocalBusiness"],
        "@id": `${url}/#bakery`,
        name,
        url,
        image: featured ? getProductImages(featured).slice(0, 1) : undefined,
        telephone: catalog.settings.phone,
        servesCuisine: [...new Set(catalog.products.map((item) => item.category))],
        address: {
          "@type": "PostalAddress",
          streetAddress: catalog.settings.address,
          addressLocality: city,
          addressRegion: neighborhood,
          addressCountry: "PK",
        },
        areaServed: catalog.zones.filter((zone) => zone.active).map((zone) => zone.name),
        priceRange: prices.length
          ? `PKR ${Math.min(...prices)} - ${Math.max(...prices)}`
          : "PKR",
        hasMenu: {
          "@type": "Menu",
          hasMenuSection: [...new Set(catalog.products.map((item) => item.category))].map((category) => ({
            "@type": "MenuSection",
            name: category,
            hasMenuItem: catalog.products.filter((item) => item.category === category).map((item) => ({
              "@type": "MenuItem",
              name: item.name,
              description: item.description,
              offers: { "@type": "Offer", priceCurrency: "PKR", price: item.variants[0]?.price, availability: item.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
              image: getProductImages(item),
            })),
          })),
        },
      },
      ...catalog.products.map((item) => ({
        "@type": "Product",
        name: item.name,
        description: item.description,
        image: getProductImages(item),
        category: item.category,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "PKR",
          lowPrice: Math.min(...item.variants.map((variant) => variant.price)),
          highPrice: Math.max(...item.variants.map((variant) => variant.price)),
          offerCount: item.variants.length,
          availability: item.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url,
        },
      })),
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
