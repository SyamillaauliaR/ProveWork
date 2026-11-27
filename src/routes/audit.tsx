import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronDown, RotateCcw, Search } from "lucide-react";
import { Badge, Button, Card, EmptyState, Input, LoadingState, PageHeader, Stat } from "@/components/kit";
import { short, useStore } from "@/lib/store";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [
    { title: "Audit Trail — ProveWork" },
    { name: "description", content: "Riwayat seluruh aktivitas tugas, penilaian, dan atestasi dengan filter dan pencarian." },
    { property: "og:title", content: "Audit Trail — ProveWork" },
    { property: "og:description", content: "Statistik dan audit trail ProveWork." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Audit,
});

function Audit() {
  const { ready, audit, tasks, submissions, attestations, reset } = useStore();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const types = useMemo(() => Array.from(new Set(audit.map((a) => a.action.split(".")[0]))), [audit]);
  if (!ready) return <LoadingState />;
  const list = audit.filter((a) => (type === "all" || a.action.startsWith(type + ".")) && `${a.action} ${a.target} ${a.detail} ${a.actor}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Audit & statistik" sub="Catatan setiap aksi di platform." action={<Button variant="danger" className="h-9 px-3 py-2 text-xs" onClick={() => confirm("Reset semua data dummy?") && reset()}><RotateCcw className="h-3.5 w-3.5" />Reset data dummy</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tugas" value={tasks.length} hint="Total terdaftar" />
        <Stat label="Bukti" value={submissions.length} hint="Dikirim talenta" />
        <Stat label="Atestasi valid" value={attestations.filter((a) => a.status === "valid").length} hint="Dapat diverifikasi" />
        <Stat label="Event audit" value={audit.length} hint="Aksi tercatat" />
      </div>
      <div className="mb-4 mt-7 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Cari audit" placeholder="Cari aksi, target, wallet…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" /></div>
        <div className="relative sm:w-52">
          <select aria-label="Filter jenis" value={type} onChange={(e) => setType(e.target.value)} className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-9 text-sm">
            <option value="all">Semua jenis</option>{types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
        </div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">Menampilkan {list.length} dari {audit.length} event</p>
      {list.length === 0 ? <EmptyState title="Tidak ada event" sub="Ubah kata kunci atau filter." /> : (
        <Card className="divide-y divide-border overflow-hidden p-0">{list.map((a) => (
          <article key={a.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone={eventTone(a.action)}>{a.action}</Badge><span className="break-all font-mono text-xs text-muted-foreground">{a.target}</span></div><p className="mt-2 text-sm leading-relaxed">{a.detail}</p></div>
            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border pt-2 text-xs text-muted-foreground sm:block sm:border-0 sm:pt-0 sm:text-right"><p className="font-mono">{short(a.actor)}</p><time dateTime={a.at}>{new Date(a.at).toLocaleString("id-ID")}</time></div>
          </article>
        ))}</Card>
      )}
    </div>
  );
}

function eventTone(action: string): "success" | "info" | "primary" | "muted" {
  if (action.startsWith("attestation.")) return "success";
  if (action.startsWith("submission.")) return "info";
  if (action.startsWith("wallet.")) return "muted";
  return "primary";
}
