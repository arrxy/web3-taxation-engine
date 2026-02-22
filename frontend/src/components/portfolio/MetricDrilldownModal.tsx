"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

type Props = {
  title: string;
  formula: string;
  linkedTxIds?: string[];
  onClose: () => void;
};

export default function MetricDrilldownModal({ title, formula, linkedTxIds, onClose }: Props) {
  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onEscape);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drilldown-title"
    >
      <div
        className="relative rounded-lg border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md p-6 max-w-md w-full shadow-[0_0_24px_rgba(52,204,219,0.3),0_0_48px_rgba(52,204,219,0.15)]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tl" />
        <span className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tr" />
        <div className="flex items-center justify-between mb-4">
          <h3 id="drilldown-title" className="text-lg font-semibold text-[var(--text)]">{title}</h3>
          <button type="button" onClick={onClose} className="text-[var(--muted)] hover:text-[var(--text)] p-1" aria-label="Close">✕</button>
        </div>
        <p className="text-[var(--muted)] text-sm font-mono bg-[var(--panel2)] border border-[var(--borderSoft)] rounded-lg p-3">{formula}</p>
        {linkedTxIds && linkedTxIds.length > 0 && (
          <p className="text-[var(--muted)] text-xs mt-3">Linked tx: {linkedTxIds.join(", ")}</p>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modal, document.body);
}
