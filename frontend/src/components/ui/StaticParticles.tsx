"use client";

import { useEffect, useRef } from "react";

const PURPLE_PINK = [
  "rgba(255, 63, 208, 0.35)",   // magenta
  "rgba(255, 63, 208, 0.2)",
  "rgba(200, 100, 255, 0.3)",   // purple
  "rgba(220, 120, 255, 0.25)",
  "rgba(255, 100, 200, 0.2)",   // pink
];

export default function StaticParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<{ x: number; y: number; r: number; color: string }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;

    const draw = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(380, Math.max(180, Math.floor((w * h) / 4000)));
      dotsRef.current = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 1.2,
        color: PURPLE_PINK[Math.floor(Math.random() * PURPLE_PINK.length)],
      }));

      ctx.clearRect(0, 0, w, h);
      for (const d of dotsRef.current) {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[4]"
      aria-hidden
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
