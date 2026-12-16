"use client";

import { m } from "motion/react";
import { stickyCartMotion } from "@/lib/motion";

type Props = {
  itemCount: number;
  subtotal: number;
  onOpen: () => void;
};

export function StickyCartBar({ itemCount, subtotal, onOpen }: Props) {
  return <m.div variants={stickyCartMotion} initial="hidden" animate="visible" exit="exit" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e8dfd5] bg-[#faf7f2]/95 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(44,30,22,.12)] backdrop-blur md:hidden">
    <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="tabular-nums text-xs text-[#75685e]">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
        <p className="tabular-nums font-semibold">Rs. {subtotal.toLocaleString("en-PK")}</p>
      </div>
      <button onClick={onOpen} aria-label={`Review cart with ${itemCount} ${itemCount === 1 ? "item" : "items"}`} className="pressable tabular-nums min-h-11 rounded-full bg-[#a94727] px-5 py-2.5 text-sm font-semibold text-white">Review cart ({itemCount})</button>
    </div>
  </m.div>;
}
