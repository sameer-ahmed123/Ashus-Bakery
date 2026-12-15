"use client";

import { useEffect } from "react";
import { captureAppError } from "@/lib/analytics";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    captureAppError(error, { boundary: "route" });
  }, [error]);

  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "923236309543";
  const message = encodeURIComponent("Hi, I couldn't place my order on the website. Can you help?");

  return <main className="grid min-h-screen place-items-center bg-[#faf7f2] px-5 text-[#2c1e16]">
    <section className="max-w-md text-center">
      <h1 className="font-serif text-3xl font-semibold">A little kitchen hiccup.</h1>
      <p className="mt-3 text-[#75685e]">The page had a problem. Please try again or reach us directly to place your order.</p>
      <button onClick={reset} className="mt-6 min-h-11 rounded-full bg-[#2c1e16] px-6 py-3 font-semibold text-white">Try again</button>
      <a href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${message}`} className="mt-3 block min-h-11 rounded-full bg-[#a94727] px-6 py-3 font-semibold text-white">Order directly on WhatsApp</a>
    </section>
  </main>;
}
