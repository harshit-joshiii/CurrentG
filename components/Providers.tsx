"use client";

import "lenis/dist/lenis.css";
import { ThemeProvider } from "next-themes";
import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import React from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ReactLenis root options={{ lerp: 0.1, smoothWheel: true }}>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </ReactLenis>
    </ThemeProvider>
  );
}
