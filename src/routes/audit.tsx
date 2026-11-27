import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge, Card, EmptyState, Input, LoadingState, PageHeader, Stat } from "@/components/kit";
import { short, useStore } from "@/lib/store";

export const Route = createFileRoute("/audit")({
  head: () => ({ meta: [
    { title: "Audit Trail — ProveWork" },
    { name: "description", content: "Riwayat seluruh aktivitas tugas, penilaian, dan atestasi dengan filter dan pencarian." },
    { property: "og:title", content: "Audit Trail — ProveWork" },
    { property: "og:description", content: "Statistik dan audit trail ProveWork." },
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
      <PageHeader title="Audit & statistik" sub="Catatan setiap aksi di platform." action={<button onClick={() => confirm("Reset semua data dummy?") && reset()} className="text-xs text-muted-foreground underline hover:text-destructive">Reset data dummy</button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tugas" value={tasks.length} />
        <Stat label="Bukti" value={submissions.length} />
        <Stat label="Atestasi valid" value={attestations.filter((a) => a.status === "valid").length} />
        <Stat label="Event audit" value={audit.length} />
      </div>
      <div className="mb-4 mt-8 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Cari audit" placeholder="Cari aksi, target, wallet…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" /></div>
        <select aria-label="Filter jenis" value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm">
          <option value="all">Semua jenis</option>{types.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {list.length === 0 ? <EmptyState title="Tidak ada event" sub="Ubah kata kunci atau filter." /> : (
        <Card className="divide-y divide-border p-0">{list.map((a) => (
          <div key={a.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><div className="flex items-center gap-2"><Badge tone="primary">{a.action}</Badge><span className="truncate font-mono text-xs text-muted-foreground">{a.target}</span></div><p className="mt-1 text-sm">{a.detail}</p></div>
            <div className="shrink-0 text-xs text-muted-foreground sm:text-right"><p className="font-mono">{short(a.actor)}</p><p>{new Date(a.at).toLocaleString("id-ID")}</p></div>
          </div>
        ))}</Card>
      )}
    </div>
  );
}
