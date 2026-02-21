"use client";

import React from "react";

type Props = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  className?: string;
};

export default function HudCard({ children, className = "", ...rest }: Props) {
  return (
    <div
      className={`relative rounded-xl hud-card hud-panel overflow-hidden transition-all duration-300 ${className}`}
      {...rest}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}
