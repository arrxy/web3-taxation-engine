"use client";

const STEPS = [
  { id: "upload", label: "Upload" },
  { id: "preview", label: "Preview" },
];

type StepId = (typeof STEPS)[number]["id"];

export default function UploadStepper({ current }: { current: StepId }) {
  const idx = STEPS.findIndex((s) => s.id === current);
  return (
    <div className="flex items-center gap-2">
      {STEPS.map((step, i) => {
        const isActive = i === idx;
        const isPast = i < idx;
        return (
          <div key={step.id} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border transition-colors ${
                isActive ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400" : isPast ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-400" : "bg-white/5 border-white/10 text-slate-500"
              }`}
            >
              {isPast ? "✓" : i + 1}
            </div>
            <span className={`text-sm font-medium ${isActive ? "text-slate-200" : isPast ? "text-slate-400" : "text-slate-500"}`}>
              {step.label}
            </span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-white/10" />}
          </div>
        );
      })}
    </div>
  );
}
