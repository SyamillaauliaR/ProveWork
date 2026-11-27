import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Briefcase, ShieldCheck, User, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, PageHeader } from "@/components/kit";
import { randomB58, useStore } from "@/lib/store";
import { DEMO_EMPLOYER, DEMO_TALENT } from "@/lib/seed";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/connect")({
  head: () => ({ meta: [
    { title: "Hubungkan Wallet — ProveWork" },
    { name: "description", content: "Hubungkan wallet Solana devnet dan pilih peran Anda di ProveWork." },
    { property: "og:title", content: "Hubungkan Wallet — ProveWork" },
    { property: "og:description", content: "Pilih peran talenta, pemberi tugas, atau verifier." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Connect,
});

const roles: { id: Role; label: string; d: string; icon: typeof User }[] = [
  { id: "talent", label: "Talenta", d: "Kirim bukti kerja dan kumpulkan atestasi.", icon: User },
  { id: "employer", label: "Pemberi tugas", d: "Terbitkan micro-tugas dan konfirmasi hasil.", icon: Briefcase },
  { id: "verifier", label: "Verifier publik", d: "Periksa keaslian atestasi.", icon: ShieldCheck },
];

type Phantom = { isPhantom?: boolean; connect: () => Promise<{ publicKey: { toString(): string } }> };

function Connect() {
  const { connect, wallet } = useStore();
  const nav = useNavigate();
  const [role, setRole] = useState<Role>(wallet?.role ?? "talent");
  const [busy, setBusy] = useState<string | null>(null);

  const go = (address: string, provider: "phantom" | "demo") => {
    connect({ address, role, provider });
    toast.success("Wallet terhubung (devnet)");
    nav({ to: role === "employer" ? "/employer" : role === "talent" ? "/talent" : "/verify" });
  };

  const phantom = async () => {
    const p = (window as unknown as { solana?: Phantom }).solana;
    if (!p?.isPhantom) { toast.error("Phantom tidak terdeteksi. Gunakan wallet demo."); return; }
    setBusy("phantom");
    try { const r = await p.connect(); go(r.publicKey.toString(), "phantom"); }
    catch { toast.error("Koneksi dibatalkan."); }
    finally { setBusy(null); }
  };

  const demo = async () => {
    setBusy("demo");
    await new Promise((r) => setTimeout(r, 600));
    go(role === "employer" ? DEMO_EMPLOYER : role === "talent" ? DEMO_TALENT : randomB58(44), "demo");
    setBusy(null);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Hubungkan wallet" sub="Jaringan: Solana devnet. Tidak ada dana nyata yang digunakan." />
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground">1. Pilih peran</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {roles.map(({ id, label, d, icon: I }) => (
          <button key={id} onClick={() => setRole(id)} aria-pressed={role === id} className={cn("rounded-xl border p-4 text-left transition", role === id ? "border-primary bg-primary/10" : "border-border bg-card hover:border-muted-foreground")}>
            <I className={cn("h-5 w-5", role === id ? "text-primary" : "text-muted-foreground")} />
            <p className="mt-2 font-semibold">{label}</p><p className="text-xs text-muted-foreground">{d}</p>
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-sm font-semibold text-muted-foreground">2. Pilih wallet</h2>
      <Card className="space-y-3">
        <Button className="w-full" onClick={phantom} loading={busy === "phantom"}>Phantom (devnet)</Button>
        <Button variant="secondary" className="w-full" onClick={demo} loading={busy === "demo"}>Gunakan wallet demo</Button>
        <p className="flex items-start gap-2 pt-2 text-xs text-muted-foreground"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />ProveWork tidak pernah meminta private key atau seed phrase. Abaikan siapa pun yang memintanya.</p>
      </Card>
    </div>
  );
}
