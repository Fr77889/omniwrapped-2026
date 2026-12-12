"use client";

import React, { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

/**
 * Lightweight GPU-friendly winter snowfall backdrop using a single 2D canvas.
 * Renders soft ice-blue/white bokeh flakes visible against the bright winter snow UI.
 */
export function SnowfallEffect() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const flakeCount = width < 640 ? 48 : 82;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 4.2,
      vy: 0.42 + Math.random() * 1.15,
      vx: -0.18 + Math.random() * 0.36,
      swayAmp: 0.25 + Math.random() * 0.65,
      swaySpeed: 0.008 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
    }));

    let tick = 0;
    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(tick * f.swaySpeed + f.phase) * f.swayAmp;

        if (f.y > height + 12) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x > width + 12) f.x = -12;
        if (f.x < -12) f.x = width + 12;

        // Soft luminous winter crystal flake (white core + faint glacial blue halo so visible on white bg)
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.6);
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.15)})`);
        grad.addColorStop(0.55, `rgba(186, 220, 250, ${f.alpha * 0.68})`);
        grad.addColorStop(1, "rgba(186, 220, 250, 0)");

        ctx.beginPath();
        ctx.fillStyle = grad;
        ctx.arc(f.x, f.y, f.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-20 pointer-events-none"
      aria-hidden="true"
    />
  );
}
