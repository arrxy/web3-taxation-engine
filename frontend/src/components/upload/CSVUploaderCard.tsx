"use client";

import { useCallback, useState } from "react";

type Props = {
  onFilesAccepted: (files: File[]) => void;
  disabled?: boolean;
};

export default function CSVUploaderCard({ onFilesAccepted, disabled }: Props) {
  const [dragging, setDragging] = useState(false);
  const [chips, setChips] = useState<File[]>([]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files).filter((f) => f.name.endsWith(".csv") || f.type === "text/csv");
      setChips((prev) => [...prev, ...files]);
      onFilesAccepted(files);
    },
    [onFilesAccepted, disabled]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (disabled || !files.length) return;
      setChips((prev) => [...prev, ...files]);
      onFilesAccepted(files);
    },
    [onFilesAccepted, disabled]
  );

  const removeChip = (i: number) => {
    setChips((prev) => prev.filter((_, idx) => idx !== i));
  };

  return (
    <div className="relative rounded-lg border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md p-4 transition-all duration-300 shadow-[0_0_20px_rgba(52,204,219,0.25),0_0_40px_rgba(52,204,219,0.12)] hover:shadow-[0_0_28px_rgba(52,204,219,0.35),0_0_56px_rgba(52,204,219,0.18)]">
      <span className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tl" />
      <span className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tr" />
      <span className="absolute bottom-0 left-0 w-4 h-4 border-l-2 border-b-2 border-[var(--cyan)] opacity-80 rounded-bl" />
      <span className="absolute bottom-0 right-0 w-4 h-4 border-r-2 border-b-2 border-[var(--cyan)] opacity-80 rounded-br" />
      <h3 className="text-base font-semibold text-[var(--text)] mb-3">CSV Upload</h3>
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${dragging ? "border-[var(--cyan)] bg-[var(--cyan)]/10 scale-[1.02] shadow-[0_0_24px_var(--glowCyan)]" : "border-[var(--borderCyan)] bg-[var(--panel2)] hover:border-[var(--cyan)] hover:shadow-[0_0_16px_var(--glowCyan)]"} ${disabled ? "opacity-60 pointer-events-none" : ""}`}
      >
        <input type="file" accept=".csv,text/csv" multiple onChange={handleFileInput} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        <div className="pointer-events-none">
          <div className="w-14 h-14 rounded-xl border border-[var(--borderCyan)] bg-[var(--cyan)]/10 flex items-center justify-center mx-auto mb-3 text-[var(--cyan)] transition-transform duration-300 group-hover:scale-110">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
          </div>
          <p className="text-[var(--text)] font-medium">Drop CSV files or click to browse</p>
          <p className="text-[var(--muted)] text-sm mt-1">Binance, Phantom, or Jupiter export</p>
        </div>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {chips.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--panel2)] border border-[var(--borderSoft)] text-[var(--text)] text-sm transition-colors hover:border-[var(--borderCyan)]">
              {c.name}
              <button type="button" onClick={() => removeChip(i)} className="text-[var(--muted)] hover:text-[var(--text)] transition-colors" aria-label="Remove file">×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
