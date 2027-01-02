"use client";
import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";
import { X, CheckCircle2, ChevronDown } from "lucide-react";

export const cx = (...p: (string | false | undefined)[]) => p.filter(Boolean).join(" ");

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "accent" }) {
  const styles = {
    primary: "bg-ink text-white hover:bg-ink-2 shadow-card",
    accent: "bg-accent text-white hover:bg-teal-800 shadow-card",
    secondary: "bg-surface border border-line text-ink hover:bg-zinc-50 shadow-card",
    ghost: "text-ink-2 hover:bg-zinc-100",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return <button {...props} className={cx("inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50 disabled:pointer-events-none cursor-pointer", styles, className)} />;
}

export function IconButton({ label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...props} aria-label={label} title={label} className={cx("inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-zinc-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer", className)} />;
}

const fieldCls = "w-full max-w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-zinc-400 shadow-card transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-50";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cx(fieldCls, props.className)} />; }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={cx(fieldCls, "appearance-none pr-8 bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2214%22 height=%2214%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2371717a%22 stroke-width=%222%22%3E%3Cpath d=%22m6 9 6 6 6-6%22/%3E%3C/svg%3E')] bg-no-repeat bg-[center_right_10px] cursor-pointer", props.className)} />; }
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block min-w-0"><span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("min-w-0 max-w-full rounded-xl border border-line bg-surface shadow-card", className)}>{children}</div>;
}
export function CardHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3"><div><h3 className="text-sm font-semibold tracking-tight">{title}</h3>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>{action}</div>;
}

export type Tone = "zinc" | "teal" | "amber" | "red" | "blue" | "violet";
export function Badge({ tone = "zinc", children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  const tones: Record<Tone, string> = {
    zinc: "bg-zinc-100 text-zinc-700", teal: "bg-teal-50 text-teal-800 ring-teal-600/20",
    amber: "bg-amber-50 text-amber-800 ring-amber-600/20", red: "bg-red-50 text-red-700 ring-red-600/20",
    blue: "bg-blue-50 text-blue-800 ring-blue-600/20", violet: "bg-violet-50 text-violet-800 ring-violet-600/20",
  };
  return <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-zinc-500/10", tones[tone])}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}{children}</span>;
}

const AVATAR_COLORS = ["bg-teal-700", "bg-zinc-800", "bg-amber-700", "bg-blue-800", "bg-violet-700", "bg-rose-700", "bg-emerald-700", "bg-indigo-700"];
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const color = AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return <span style={{ width: size, height: size, fontSize: size * 0.38 }} className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", color)}>{initials}</span>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx("relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 cursor-pointer", checked ? "bg-accent" : "bg-zinc-300")}>
      <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function Modal({ open, onClose, title, sub, children, wide }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && onClose(); if (open) addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button aria-label="Cerrar" onClick={onClose} className="anim-fade absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px] cursor-pointer" />
      <div className={cx("anim-rise relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-surface shadow-pop sm:rounded-2xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="sticky top-0 flex items-start justify-between border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div><h3 className="text-base font-semibold tracking-tight">{title}</h3>{sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>
          <IconButton label="Cerrar" onClick={onClose}><X size={17} /></IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <button aria-label="Cerrar" onClick={onClose} className="anim-fade absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px] cursor-pointer" />
      <aside className="anim-slide absolute right-0 top-0 flex h-full w-full max-w-sm flex-col bg-surface shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-4"><h3 className="text-base font-semibold tracking-tight">{title}</h3><IconButton label="Cerrar" onClick={onClose}><X size={17} /></IconButton></div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  );
}

export function Dropdown({ trigger, children, align = "right" }: { trigger: ReactNode; children: ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; addEventListener("mousedown", f); return () => removeEventListener("mousedown", f); }, []);
  return (
    <div ref={ref} className="relative inline-block">
      <button onClick={() => setOpen(!open)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40">{trigger}</button>
      {open && <div onClick={() => setOpen(false)} className={cx("anim-rise absolute z-40 mt-1.5 min-w-44 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop", align === "right" ? "right-0" : "left-0")}>{children}</div>}
    </div>
  );
}
export function MenuItem({ children, onClick, danger }: { children: ReactNode; onClick?: () => void; danger?: boolean }) {
  return <button onClick={onClick} className={cx("flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-zinc-100", danger ? "text-red-600 hover:bg-red-50" : "text-ink-2")}>{children}</button>;
}
export { ChevronDown };

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-zinc-100/70 p-0.5">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)} className={cx("cursor-pointer rounded-md px-3 py-1.5 text-[13px] font-medium transition-all", value === t.id ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink")}>{t.label}</button>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-12 text-center"><span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-muted">{icon}</span><p className="text-sm font-medium">{title}</p>{sub && <p className="mt-1 max-w-xs text-[13px] text-muted">{sub}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}

export function Skeleton({ className }: { className?: string }) { return <div className={cx("animate-pulse rounded-lg bg-zinc-200/70", className)} />; }

export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-5 py-3 text-[13px] text-muted">
      <span>Página {page} de {pages}</span>
      <span className="flex gap-1">
        <Button variant="secondary" className="px-2.5 py-1" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</Button>
        <Button variant="secondary" className="px-2.5 py-1" disabled={page >= pages} onClick={() => onPage(page + 1)}>Siguiente</Button>
      </span>
    </div>
  );
}

export function Toasts({ items }: { items: { id: number; text: string }[] }) {
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4 lg:bottom-6">
      {items.map((t) => <div key={t.id} className="anim-toast flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-pop"><CheckCircle2 size={16} className="text-teal-300" />{t.text}</div>)}
    </div>
  );
}

export function ConfirmDialog({ open, title, text, confirmLabel, onCancel, onConfirm }: { open: boolean; title: string; text: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="text-sm text-muted">{text}</p>
      <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={onCancel}>Volver</Button><Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button></div>
    </Modal>
  );
}

export const thCls = "px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted first:pl-5 last:pr-5";
export const tdCls = "px-4 py-3 text-sm first:pl-5 last:pr-5";
