import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  const name = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen";
  return {
    name,
    short_name: name,
    description: "Homemade food and custom cakes made fresh for you.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#C85A32",
  };
}
