"use client";

import Image from "next/image";
import { ArrowDown, Clock3, MapPin, MessageCircle } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { trackEvent } from "@/lib/analytics";
import { warmReveal } from "@/lib/motion";
import type { DeliveryZone, StoreSettings } from "@/types/store";

const defaultHeroImage = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1920&q=85";

export function Hero({ bakeryName, neighborhood, city, settings, zones }: {
  bakeryName: string;
  neighborhood: string;
  city: string;
  settings: StoreSettings;
  zones: DeliveryZone[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const imageUrl = settings.heroImageUrl?.trim() || defaultHeroImage;
  const phone = settings.phone.replace(/\D/g, "");
  const message = encodeURIComponent("Hi! I'd like to inquire about a custom cake / catering platter order.");
  const inquiryUrl = `https://wa.me/${phone}?text=${message}`;
  const deliveryAreaCount = zones.filter((zone) => zone.active && !/^self[\s-]*pickup$/i.test(zone.name.trim())).length;

  return <section className="relative isolate flex min-h-[82vh] overflow-hidden bg-[#1A110B] text-[#FAF7F2] md:min-h-[88vh]">
    <div className="absolute inset-0 z-0">
      <Image
        src={imageUrl}
        alt={settings.heroImageUrl ? `${bakeryName} signature cake or homemade platter` : "Chocolate layer cake with ganache and piped frosting"}
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
    </div>
    <div aria-hidden="true" className="absolute inset-0 z-10 bg-gradient-to-r from-[#1A110B]/88 via-[#1A110B]/70 to-[#1A110B]/40 md:from-[#1A110B]/90 md:via-[#1A110B]/65 md:to-[#1A110B]/25" />
    <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pb-8 pt-16 sm:px-8 md:px-10 lg:px-12">
      <m.div
        initial={prefersReducedMotion ? false : { y: 10 }}
        animate={{ y: 0 }}
        transition={warmReveal}
        className="max-w-3xl"
      >
        <h1 className="font-display max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-7xl">
          {bakeryName} — Fresh Cakes &amp; Homemade Meals in {neighborhood}, {city}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[#FAF7F2] sm:text-lg">
          Custom cakes, brownies, and Chinese and desi platters, made fresh to order.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#menu" className="pressable inline-flex min-h-12 items-center gap-2 rounded-full bg-[#C85A32] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A94727] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F2]">
            Browse Menu &amp; Order <ArrowDown size={17} aria-hidden="true" />
          </a>
          <a href={inquiryUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("custom_inquiry_clicked")} className="pressable inline-flex min-h-12 items-center gap-2 rounded-full border border-[#FAF7F2]/65 px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#FAF7F2]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F2]">
            Ask About Custom Orders <MessageCircle size={17} aria-hidden="true" />
          </a>
        </div>
      </m.div>

      <ul aria-label="Bakery details" className="mt-auto grid border-t border-[#FAF7F2]/20 pt-4 sm:grid-cols-3 sm:divide-x sm:divide-[#FAF7F2]/20 sm:pt-5">
        <li className="flex items-start gap-3 py-3 sm:pr-5">
          <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${settings.isOpen ? "bg-[#9FC68D]" : "bg-[#F0A27E]"}`} />
          <span>
            <span className="block font-semibold">{settings.isOpen ? "Taking orders" : "Orders paused"}</span>
            <span className="mt-1 block text-sm leading-5 text-[#FAF7F2]/85">{settings.isOpen ? settings.statusMessage : settings.closedMessage}</span>
          </span>
        </li>
        <li className="flex items-start gap-3 border-t border-[#FAF7F2]/20 py-3 sm:border-0 sm:px-5">
          <MapPin size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <span className="block font-semibold">Local delivery</span>
            <span className="mt-1 block text-sm leading-5 text-[#FAF7F2]/85">{deliveryAreaCount ? `Available in ${deliveryAreaCount} ${deliveryAreaCount === 1 ? "area" : "areas"}` : "Ask us about nearby delivery"}</span>
          </span>
        </li>
        <li className="flex items-start gap-3 border-t border-[#FAF7F2]/20 py-3 sm:border-0 sm:pl-5">
          <Clock3 size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            <span className="block font-semibold">Advance notice</span>
            <span className="mt-1 block text-sm leading-5 text-[#FAF7F2]/85">{settings.leadTime || "Message us to check preparation time."}</span>
          </span>
        </li>
      </ul>
    </div>
  </section>;
}
