import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PostHogProvider } from "./providers";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Kitchen";
const neighborhood = process.env.NEXT_PUBLIC_NEIGHBORHOOD || "Your Neighborhood";
const city = process.env.NEXT_PUBLIC_CITY || "Your City";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://example.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${name} | Homemade Food & Custom Cakes in ${neighborhood}, ${city}`,
  description: `Order homestyle meals, Chinese favorites, fresh cakes, cupcakes and desserts from ${name} in ${neighborhood}, ${city}. Local delivery and self-pickup available.`,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: siteUrl, title: `${name} — Homemade meals & bakes`, description: `Fresh homemade food and handcrafted cakes in ${neighborhood}, ${city}.`, siteName: name },
  twitter: { card: "summary_large_image", title: name, description: `Homemade meals, Chinese dishes and cakes in ${neighborhood}, ${city}.` },
};
export const viewport: Viewport = { themeColor: "#faf7f2", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PostHogProvider>{children}</PostHogProvider><SpeedInsights /><Analytics /></body></html>;
}
