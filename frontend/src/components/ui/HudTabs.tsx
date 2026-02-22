"use client";

import React from "react";

type Props = {
  tabs: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
  className?: string;
};

export default function HudTabs({ tabs, activeId, onSelect, className = "" }: Props) {
  return (
    <div className={`flex border-b border-[var(--borderSoft)] ${className}`}>
      {tabs.map((t) => {
        const active = activeId === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            className={`px-4 py-3 text-xs font-[var(--font-orbitron)] uppercase tracking-[0.1em] transition-all duration-200 border-b-2 -mb-px ${
              active
                ? "text-[var(--cyan)] border-[var(--cyan)] bg-[var(--cyan)]/8"
                : "text-[var(--muted)] border-transparent hover:text-[var(--text)] hover:bg-[var(--panel2)]"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
