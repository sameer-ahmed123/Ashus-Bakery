import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PostHogProvider } from "./providers";
import "./globals.css";

const name = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Bakery";
const neighborhood = process.env.NEXT_PUBLIC_NEIGHBORHOOD || "Bahria Town Phase 7";
const city = process.env.NEXT_PUBLIC_CITY || "Gilgit";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vixrog.com";
const bodyFont = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const displayFont = Fraunces({ subsets: ["latin"], weight: "variable", axes: ["SOFT", "WONK", "opsz"], variable: "--font-display-face", display: "swap" });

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
  return <html lang="en"><body className={`${bodyFont.variable} ${displayFont.variable} font-sans`}><PostHogProvider>{children}</PostHogProvider><SpeedInsights /><Analytics /></body></html>;
}
