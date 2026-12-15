"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import posthog from "posthog-js";
import { LazyMotion, MotionConfig } from "motion/react";
import { initializePostHog } from "@/lib/analytics";

const loadMotionFeatures = () => import("motion/react").then(({ domMax }) => domMax);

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

  return <MotionConfig reducedMotion="user"><LazyMotion features={loadMotionFeatures}>{children}</LazyMotion></MotionConfig>;
}
