"use client";

import { useCallback, useState } from "react";

type Props = {
  onFilesSelected?: (files: File[]) => void;
  onBinanceClick?: () => void;
  onJupiterClick?: () => void;
};

export default function CSVUploader({
  onFilesSelected,
  onBinanceClick,
  onJupiterClick,
}: Props) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files).filter(
        (f) => f.name.endsWith(".csv") || f.type === "text/csv"
      );
      if (files.length) onFilesSelected?.(files);
    },
    [onFilesSelected]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      if (files.length) onFilesSelected?.(files);
    },
    [onFilesSelected]
  );

  return (
    <div className="space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative border-2 border-dashed rounded-xl p-12 text-center transition-colors
          ${dragging ? "border-emerald-500 bg-emerald-500/10" : "border-slate-600 bg-slate-800/30"}
        `}
      >
        <input
          type="file"
          accept=".csv,text/csv"
          multiple
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className="pointer-events-none flex flex-col items-center gap-2">
          <svg
            className="w-10 h-10 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="text-lg font-medium text-slate-200">Upload your CSV Files</p>
          <p className="text-sm text-slate-400">Gain fresh insights into your crypto transactions.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          type="button"
          onClick={onBinanceClick}
          className="px-6 py-3 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 font-medium transition-colors"
        >
          Binance CSV
        </button>
        <button
          type="button"
          onClick={onJupiterClick}
          className="px-6 py-3 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 font-medium transition-colors"
        >
          Jupiter Image
        </button>
      </div>
      <p className="text-center text-slate-500 text-sm">Add files via drag and drop</p>
    </div>
  );
}
