"use client";

import posthog from "posthog-js";

export type BakeryEvent =
  | "menu_item_viewed"
  | "product_customized"
  | "add_to_cart"
  | "cart_opened"
  | "whatsapp_checkout_initiated"
  | "phone_or_social_clicked"
  | "product_gallery_swiped"
  | "custom_inquiry_clicked";

export function initializePostHog(pathname?: string | null) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (typeof window === "undefined" || !key) return false;
  if (!posthog.__loaded) {
    posthog.init(key, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      capture_pageview: false,
      capture_pageleave: true,
      capture_exceptions: true,
      disable_session_recording: (pathname ?? window.location.pathname).startsWith("/admin"),
    });
  }
  return posthog.__loaded;
}

function isReady() {
  return initializePostHog();
}

export function trackEvent(eventName: BakeryEvent, properties?: Record<string, string | number | boolean>) {
  if (!isReady()) return;
  try { posthog.capture(eventName, properties); }
  catch (error) { console.error("PostHog event failed:", error); }
}

function serializeContext(context: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(context).map(([key, value]) => {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      return [key, value];
    }
    try { return [key, JSON.stringify(value) ?? String(value)]; }
    catch { return [key, String(value)]; }
  }));
}

export function captureAppError(error: unknown, context?: Record<string, unknown>) {
  if (!isReady()) return;
  try { posthog.captureException(error, context ? serializeContext(context) : undefined); }
  catch (captureError) { console.error("PostHog exception capture failed:", captureError); }
}
