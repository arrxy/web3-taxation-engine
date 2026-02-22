"use client";

type Props = {
  label: string;
  value: string;
  sublabel?: string;
  variant?: "default" | "positive" | "warning";
};

export default function TaxBreakdownCard({
  label,
  value,
  sublabel,
  variant = "default",
}: Props) {
  const valueColor =
    variant === "positive"
      ? "text-emerald-400"
      : variant === "warning"
        ? "text-amber-400"
        : "text-slate-100";

  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4 min-w-[140px]">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`text-xl font-bold mt-1 ${valueColor}`}>{value}</p>
      {sublabel && <p className="text-xs text-slate-500 mt-1">{sublabel}</p>}
    </div>
  );
}
