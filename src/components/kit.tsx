import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import type { Role } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:brightness-110 shadow-glow",
  secondary: "bg-secondary text-secondary-foreground hover:bg-muted border border-border",
  ghost: "text-muted-foreground hover:text-foreground hover:bg-secondary",
  danger: "bg-destructive text-destructive-foreground hover:brightness-110",
  accent: "bg-accent text-accent-foreground hover:brightness-110",
};
export function Button({ variant = "primary", loading, className, children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button {...p} disabled={disabled || loading} className={cn("inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", variants[variant], className)}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("rounded-xl border border-border bg-card p-5", className)}>{children}</div>
);

const tones = {
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  info: "bg-info/15 text-info border-info/30",
  danger: "bg-destructive/15 text-destructive border-destructive/30",
  muted: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary/15 text-primary border-primary/30",
};
export const Badge = ({ tone = "muted", children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>
);
export const statusTone = (s: string): keyof typeof tones =>
  ({ approved: "success", valid: "success", open: "primary", scored: "info", submitted: "warning", rejected: "danger", revoked: "danger" } as Record<string, keyof typeof tones>)[s] ?? "muted";
export const statusLabel = (s: string) =>
  ({ approved: "Disetujui", valid: "Valid", open: "Dibuka", closed: "Ditutup", scored: "Dinilai AI", submitted: "Dikirim", rejected: "Ditolak", revoked: "Dicabut" } as Record<string, string>)[s] ?? s;

export const PageHeader = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div><h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}</div>
    {action}
  </div>
);

export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <Card className="p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p>{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</Card>
);

export const LoadingState = ({ label = "Memuat data…" }: { label?: string }) => (
  <div role="status" className="flex flex-col items-center gap-3 py-16 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin text-primary" />{label}</div>
);
export const EmptyState = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-12 text-center"><Inbox className="h-8 w-8 text-muted-foreground" /><p className="font-semibold">{title}</p>{sub && <p className="max-w-sm text-sm text-muted-foreground">{sub}</p>}{action}</div>
);
export const ErrorState = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div role="alert" className="flex flex-col items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 py-10 text-center"><AlertTriangle className="h-8 w-8 text-destructive" /><p className="font-semibold">{title}</p>{sub && <p className="text-sm text-muted-foreground">{sub}</p>}{action}</div>
);

export const Field = ({ label, error, children }: { label: string; error?: string | undefined; children: ReactNode }) => (
  <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>{children}{error && <span className="text-xs text-destructive">{error}</span>}</label>
);
const inputCls = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn(inputCls, "min-h-24", p.className)} />;

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { ready, wallet } = useStore();
  if (!ready) return <LoadingState />;
  if (!wallet) return <ErrorState title="Wallet belum terhubung" sub="Hubungkan wallet devnet untuk mengakses halaman ini." action={<Link to="/connect" className="mt-2 text-sm font-semibold text-primary underline">Hubungkan wallet</Link>} />;
  if (!roles.includes(wallet.role)) return <ErrorState title="Akses ditolak" sub={`Halaman ini khusus peran: ${roles.join(", ")}. Peran Anda: ${wallet.role}.`} action={<Link to="/connect" className="mt-2 text-sm font-semibold text-primary underline">Ganti peran</Link>} />;
  return <>{children}</>;
}
