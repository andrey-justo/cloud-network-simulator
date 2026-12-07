import type { ReactNode } from "react";

export const format = (value: number | null | undefined) =>
  value == null ? "Unknown" : new Intl.NumberFormat().format(value);
export const percent = (value: number, total: number) =>
  total ? `${(100 * value / total).toFixed(1)}%` : "Not evaluated";
export function duration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "Unknown";
  if (seconds < 0) return "Clock mismatch";
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}m`;
}
export function Badge({ status }: { status: string }) {
  return <span className={`badge ${["passed", "Accepted"].includes(status) ? "good"
    : ["failed", "Not accepted"].includes(status) ? "bad" : "neutral"}`}>{status}</span>;
}
export interface Folds {
  states: Record<string, boolean>;
  setOpen: (id: string, open: boolean) => void;
}
export function Fold({ id, title, children, folds, className = "panel" }: {
  id: string; title: string; children: ReactNode; folds: Folds; className?: string;
}) {
  const open = folds.states[id] ?? true;
  return <details className="monitor-collapse" open={open} onToggle={event => {
    if (event.currentTarget.open !== open) folds.setOpen(id, event.currentTarget.open);
  }}>
    <summary><h2>{title}</h2></summary>
    <section id={id} className={className}>{children}</section>
  </details>;
}
export function Table({ caption, headings, children, className = "", bodyId }: {
  caption: string; headings: string[]; children: ReactNode; className?: string; bodyId?: string;
}) {
  return <div className={`table-scroll ${className}`}><table>
    <caption className="sr-only">{caption}</caption>
    <thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
    <tbody id={bodyId}>{children}</tbody>
  </table></div>;
}
