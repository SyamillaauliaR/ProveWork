import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Search, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorState, Input, PageHeader, statusLabel, statusTone } from "@/components/kit";
import { short, useStore } from "@/lib/store";
import type { Attestation } from "@/lib/types";

export const Route = createFileRoute("/verify")({
  head: () => ({ meta: [
    { title: "Verifikasi Atestasi — ProveWork" },
    { name: "description", content: "Verifikasi atestasi pengalaman berdasarkan alamat wallet atau kode, tanpa data pribadi." },
    { property: "og:title", content: "Verifikasi Atestasi — ProveWork" },
    { property: "og:description", content: "Periksa keaslian atestasi pengalaman mikro." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Verify,
});

function Verify() {
  const { attestations, ready } = useStore();
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Attestation[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!/^PW-[A-Z0-9]{6}$/i.test(v) && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v)) { setErr("Masukkan kode (PW-XXXXXX) atau alamat wallet Solana yang valid."); setResult(null); return; }
    setErr(""); setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    setResult(attestations.filter((a) => a.code.toUpperCase() === v.toUpperCase() || a.talent === v));
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Verifikasi publik" sub="Hanya hash, level, status, dan timestamp yang ditampilkan. Data pribadi dan bukti mentah tidak pernah dibuka." />
      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><ShieldCheck className="h-5 w-5" /></span>
          <div><h2 className="font-semibold">Cari catatan atestasi</h2><p className="mt-1 text-sm text-muted-foreground">Masukkan kode atestasi atau alamat wallet Solana publik.</p></div>
        </div>
        <form onSubmit={check} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Input aria-label="Kode atau wallet" placeholder="PW-7K2Q9X atau alamat wallet" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 font-mono" />
          <Button loading={busy} disabled={!ready} className="sm:min-w-36"><Search className="h-4 w-4" />Verifikasi</Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>Contoh cepat</span><Button type="button" variant="ghost" className="h-auto gap-1 px-2 py-1 font-mono text-xs text-primary" onClick={() => { setQ("PW-7K2Q9X"); setErr(""); setResult(null); }}>PW-7K2Q9X<ChevronRight className="h-3 w-3" /></Button></div>
      </section>
      <div className="mt-6" aria-live="polite">
        {err && <ErrorState title="Input tidak valid" sub={err} />}
        {result && result.length === 0 && <EmptyState title="Atestasi tidak ditemukan" sub="Tidak ada catatan untuk kode atau wallet ini di devnet." />}
        <div className="space-y-3">{result?.map((a) => (
          <Card key={a.code} className="p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-success/10 text-success"><ShieldCheck className="h-5 w-5" /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-mono font-semibold">{a.code}</h3><Badge tone={statusTone(a.status)}>{statusLabel(a.status)}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{a.taskTitle}</p></div></div>
              <Badge tone={a.level === "Gold" ? "warning" : a.level === "Silver" ? "info" : "muted"}>{a.level}</Badge>
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <Row k="Pengalaman" v={a.taskTitle} /><Row k="Level" v={a.level} />
              <Row k="Wallet talenta" v={short(a.talent)} mono /><Row k="Timestamp" v={new Date(a.timestamp).toLocaleString("id-ID")} />
              <div className="sm:col-span-2"><Row k="Hash atestasi (SHA-256)" v={a.hash} mono /></div>
              <div className="sm:col-span-2"><Row k="Tx signature (simulasi devnet)" v={a.txSig} mono /></div>
            </dl>
          </Card>
        ))}</div>
      </div>
    </div>
  );
}

const Row = ({ k, v, mono }: { k: string; v: string; mono?: boolean }) => (
  <div><dt className="text-xs text-muted-foreground">{k}</dt><dd className={mono ? "break-all font-mono text-xs" : ""}>{v}</dd></div>
);
