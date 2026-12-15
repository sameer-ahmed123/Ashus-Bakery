"use client";

import { useEffect } from "react";
import { captureAppError } from "@/lib/analytics";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    captureAppError(error, { boundary: "global" });
  }, [error]);
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "923001234567";
  const message = encodeURIComponent("Hi, I couldn't place my cake order on the website. Can you help?");
  return <html lang="en"><body className="grid min-h-screen place-items-center bg-[#faf7f2] px-5 text-[#2c1e16]">
    <main className="max-w-md text-center"><h1 className="font-serif text-3xl font-semibold">A little kitchen hiccup.</h1><p className="mt-3 text-[#75685e]">The page had a problem. You can try again or reach us directly to place your order.</p>
      <button onClick={() => reset()} className="mt-6 rounded-full bg-[#2c1e16] px-6 py-3 font-semibold text-white">Try again</button>
      <a href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${message}`} className="mt-3 block rounded-full bg-[#c85a32] px-6 py-3 font-semibold text-white">Order directly on WhatsApp</a>
    </main>
  </body></html>;
}
