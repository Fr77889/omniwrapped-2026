"use client";

import React from "react";

interface ArtBackdropProps {
  variant?: "hero" | "studio";
}

/**
 * Full-bleed matte charcoal thermal-soundwave art backdrop with subtle CSS breathing drift
 * and tactile 35mm analog film grain.
 */
export function ArtBackdrop({ variant = "hero" }: ArtBackdropProps) {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#121314]">
      {/* Desktop / wide screen thermal wave plate */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/art/hero-wave-wide.jpg"
        alt=""
        aria-hidden="true"
        className={`hidden sm:block w-full h-full object-cover object-top animate-art-breathe select-none ${
          variant === "studio" ? "opacity-55" : "opacity-85"
        }`}
      />

      {/* Mobile portrait acoustic ripple plate (matches tall mobile screens without cropping waves) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variant === "studio" ? "/art/vortex-acid.jpg" : "/art/ripple-violet.jpg"}
        alt=""
        aria-hidden="true"
        className={`sm:hidden w-full h-full object-cover object-top animate-art-breathe select-none ${
          variant === "studio" ? "opacity-55" : "opacity-88"
        }`}
      />

      {/* Soft dark readability vignette across center */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === "studio"
              ? "linear-gradient(180deg, rgba(18,19,20,0.22) 0%, rgba(18,19,20,0.72) 28%, rgba(18,19,20,0.88) 100%)"
              : "linear-gradient(180deg, rgba(18,19,20,0.12) 0%, rgba(18,19,20,0.52) 42%, rgba(18,19,20,0.78) 100%)",
        }}
      />

      {/* Fine analog 35mm film grain layer */}
      <div className="absolute inset-0 film-grain-overlay opacity-[0.06] mix-blend-overlay" />
    </div>
  );
}
