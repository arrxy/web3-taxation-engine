"use client";

import type { ValidationIssue } from "@/types";

type Props = {
  issues: ValidationIssue[];
  valid: boolean;
};

export default function ImportValidationPanel({ issues, valid }: Props) {
  const errors = issues.filter((i) => i.type === "error");
  const warnings = issues.filter((i) => i.type === "warning");
  return (
    <div className="glass-card p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-3">Validation</h3>
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-2 h-2 rounded-full ${valid ? "bg-emerald-500" : "bg-red-500"}`} />
        <span className="text-sm text-slate-400">{valid ? "No blocking errors" : `${errors.length} error(s)`}</span>
      </div>
      <div className="space-y-2 max-h-40 overflow-y-auto">
        {errors.map((i, idx) => (
          <div key={idx} className="flex items-start gap-2 text-sm">
            <span className="text-red-400 shrink-0">Error</span>
            <span className="text-slate-300">{i.message}</span>
            {i.rowIndex != null && <span className="text-slate-500">Row {i.rowIndex}</span>}
          </div>
        ))}
        {warnings.map((i, idx) => (
          <div key={idx} className="flex items-start gap-2 text-sm">
            <span className="text-amber-400 shrink-0">Warning</span>
            <span className="text-slate-300">{i.message}</span>
            {i.rowIndex != null && <span className="text-slate-500">Row {i.rowIndex}</span>}
          </div>
        ))}
        {issues.length === 0 && <p className="text-slate-500 text-sm">No issues</p>}
      </div>
    </div>
  );
}
