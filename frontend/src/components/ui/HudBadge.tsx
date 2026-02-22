"use client";

import React from "react";

type Props = React.HTMLAttributes<HTMLSpanElement> & {
  children: React.ReactNode;
  variant?: "default" | "ready" | "source";
  className?: string;
};

export default function HudBadge({ children, variant = "default", className = "", ...rest }: Props) {
  const base = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border uppercase tracking-[0.07em]";
  const styles: Record<string, string> = {
    default: "border-[var(--borderSoft)] text-[var(--muted)] bg-[var(--panel2)]",
    ready: "border-[var(--cyan)] text-[var(--cyan)] bg-[var(--cyan)]/10 shadow-[0_0_10px_var(--glowCyan)]",
    source: "border-[var(--borderCyan)] text-[var(--muted)] bg-transparent",
  };
  return (
    <span className={`${base} ${styles[variant] ?? styles.default} ${className}`} {...rest}>
      {variant === "ready" && <span className="w-1.5 h-1.5 rounded-full bg-[var(--cyan)]" />}
      {children}
    </span>
  );
}
