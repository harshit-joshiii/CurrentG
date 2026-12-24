"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { MotionConfig } from "motion/react";
import React from "react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ReactLenis>
  );
}
