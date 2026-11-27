import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorState, Input, PageHeader, statusLabel, statusTone } from "@/components/kit";
import { short, useStore } from "@/lib/store";
import type { Attestation } from "@/lib/types";

export const Route = createFileRoute("/verify")({
  head: () => ({ meta: [
    { title: "Verifikasi Atestasi — ProveWork" },
    { name: "description", content: "Verifikasi atestasi pengalaman berdasarkan alamat wallet atau kode, tanpa data pribadi." },
    { property: "og:title", content: "Verifikasi Atestasi — ProveWork" },
    { property: "og:description", content: "Periksa keaslian atestasi pengalaman mikro." },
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
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Verifikasi publik" sub="Hanya hash, level, status, dan timestamp yang ditampilkan. Data pribadi dan bukti mentah tidak pernah dibuka." />
      <form onSubmit={check} className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label="Kode atau wallet" placeholder="PW-7K2Q9X atau alamat wallet" value={q} onChange={(e) => setQ(e.target.value)} className="font-mono" />
        <Button loading={busy} disabled={!ready}><Search className="h-4 w-4" />Verifikasi</Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">Coba: <button className="font-mono text-primary" onClick={() => setQ("PW-7K2Q9X")}>PW-7K2Q9X</button></p>
      <div className="mt-6">
        {err && <ErrorState title="Input tidak valid" sub={err} />}
        {result && result.length === 0 && <EmptyState title="Atestasi tidak ditemukan" sub="Tidak ada catatan untuk kode atau wallet ini di devnet." />}
        <div className="space-y-3">{result?.map((a) => (
          <Card key={a.code}>
            <div className="flex items-center justify-between"><span className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-success" />{a.code}</span><Badge tone={statusTone(a.status)}>{statusLabel(a.status)}</Badge></div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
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
