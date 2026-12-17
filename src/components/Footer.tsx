"use client";

import { Phone } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export function Footer({ phone, address }: { phone: string; address: string }) {
  const name = process.env.NEXT_PUBLIC_BAKERY_NAME || "Ashus Bakery";
  const verifiedAddress = /^(demo|your\b)/i.test(address.trim()) ? "" : address;
  return (
    <footer className="border-t border-[#e8dfd5] px-5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-[#75685e] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <strong className="font-display text-lg text-[#2c1e16]">{name}</strong>
          {verifiedAddress && <p className="mt-1">{verifiedAddress}</p>}
        </div>
        <a onClick={() => trackEvent("phone_or_social_clicked", { type: "phone" })} href={`tel:${phone}`} className="pressable min-h-11 inline-flex items-center gap-2 hover:text-[#a94727]" aria-label="Call the bakery"><Phone size={16} /> {phone}</a>
        <a href="https://vixrog.com" target="_blank" rel="noopener" className="pressable min-h-11 inline-flex items-center text-xs hover:text-[#a94727]">Engineered by vixrog.com</a>
      </div>
    </footer>
  );
}
