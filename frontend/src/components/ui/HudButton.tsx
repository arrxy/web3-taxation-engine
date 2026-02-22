"use client";

import React from "react";

type Variant = "primary" | "secondary" | "ghost";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
};

const variants: Record<Variant, string> = {
  primary:
    "bg-[var(--cyan)]/18 text-[var(--cyan)] border border-[var(--borderCyan)] hover:bg-[var(--cyan)]/28 hover:shadow-[0_0_22px_var(--glowCyan)]",
  secondary:
    "bg-transparent text-[var(--cyan)] border border-[var(--borderCyan)] hover:bg-[var(--cyan)]/12 hover:shadow-[0_0_15px_var(--glowCyan)]",
  ghost:
    "bg-transparent text-[var(--muted)] border border-[var(--borderSoft)] hover:bg-[var(--panel2)] hover:text-[var(--text)] hover:border-[var(--borderCyan)]",
};

export default function HudButton({
  children,
  variant = "secondary",
  className = "",
  ...rest
}: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md font-[var(--font-orbitron)] uppercase tracking-[0.08em] text-[11px] transition-all duration-200 disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
