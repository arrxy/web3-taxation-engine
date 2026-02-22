"use client";

import type { ValidationIssue } from "@/types";

type Props = {
  issues: ValidationIssue[];
};

export default function IssuesList({ issues }: Props) {
  if (issues.length === 0) return null;
  return (
    <div className="glass-card p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-3">Issues</h3>
      <ul className="space-y-2">
        {issues.map((i, idx) => (
          <li key={idx} className={`flex items-start gap-2 text-sm ${i.type === "error" ? "text-red-300" : "text-amber-300"}`}>
            <span className="shrink-0">{i.type === "error" ? "✕" : "!"}</span>
            <span>{i.message}</span>
            {i.rowIndex != null && <span className="text-slate-500">(row {i.rowIndex})</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
