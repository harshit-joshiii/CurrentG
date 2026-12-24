"use client";

import "lenis/dist/lenis.css";
import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import React from "react";
import { LogoutTransitionProvider } from "@/components/LogoutTransitionContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.1, smoothWheel: true }}>
      <MotionConfig reducedMotion="user">
        <LogoutTransitionProvider>{children}</LogoutTransitionProvider>
      </MotionConfig>
    </ReactLenis>
  );
}
