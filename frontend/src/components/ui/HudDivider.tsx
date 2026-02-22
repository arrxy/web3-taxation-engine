"use client";

import React from "react";

type Props = React.HTMLAttributes<HTMLHRElement> & {
  className?: string;
};

export default function HudDivider({ className = "", ...rest }: Props) {
  return (
    <hr
      className={`border-0 h-px bg-gradient-to-r from-transparent via-[var(--borderCyan)] to-transparent opacity-75 ${className}`}
      {...rest}
    />
  );
}
