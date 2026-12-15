"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import posthog from "posthog-js";
import { initializePostHog } from "@/lib/analytics";

export function PostHogProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!initializePostHog(pathname)) return;

    if (pathname?.startsWith("/admin")) {
      posthog.stopSessionRecording();
      return;
    }
    posthog.startSessionRecording();
    posthog.capture("$pageview");
  }, [pathname]);

  return children;
}
