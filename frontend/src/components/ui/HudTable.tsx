"use client";

import React from "react";

type Props = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  className?: string;
};

export function HudTableWrap({ children, className = "", ...rest }: Props) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-[var(--borderSoft)] bg-[var(--panel2)]/40 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function HudTable({ children, className = "", ...rest }: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <table className={`w-full text-sm ${className}`} {...rest}>
      {children}
    </table>
  );
}

export function HudTableHead({ children, ...rest }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className="bg-[var(--panel2)] text-[var(--muted)]" {...rest}>
      {children}
    </thead>
  );
}

export function HudTableBody({ children, ...rest }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className="divide-y divide-[var(--borderSoft)]" {...rest}>
      {children}
    </tbody>
  );
}

export function HudTableRow({
  children,
  className = "",
  ...rest
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={`transition-colors duration-150 hover:bg-[var(--cyan)]/5 ${className}`}
      {...rest}
    >
      {children}
    </tr>
  );
}

export function HudTableCell({
  children,
  className = "",
  ...rest
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={`px-4 py-2.5 text-[var(--text)] ${className}`} {...rest}>
      {children}
    </td>
  );
}

export function HudTableTh({
  children,
  className = "",
  ...rest
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={`px-4 py-3 text-left font-[var(--font-orbitron)] font-medium text-[11px] uppercase tracking-[0.12em] ${className}`} {...rest}>
      {children}
    </th>
  );
}
