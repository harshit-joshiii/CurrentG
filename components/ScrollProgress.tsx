"use client";

import { motion, useScroll } from "motion/react";

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[var(--accent)] via-[var(--accent-2)] to-[var(--volt)] z-50 origin-left shadow-[0_0_10px_var(--glow-2)]"
      style={{ scaleX: scrollYProgress }}
    />
  );
}
