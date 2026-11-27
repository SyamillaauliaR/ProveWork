import { createFileRoute, Link } from "@tanstack/react-router";
import { Badge, Card, EmptyState, PageHeader, RequireRole, Stat, statusLabel, statusTone } from "@/components/kit";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/employer")({
  head: () => ({ meta: [
    { title: "Dashboard Pemberi Tugas — ProveWork" },
    { name: "description", content: "Pantau micro-tugas, bukti masuk, skor AI, dan atestasi yang diterbitkan." },
    { property: "og:title", content: "Dashboard Pemberi Tugas — ProveWork" },
    { property: "og:description", content: "Statistik tugas dan bukti untuk pemberi tugas." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <RequireRole roles={["employer"]}><Employer /></RequireRole>,
});

function Employer() {
  const { tasks, submissions, attestations, wallet } = useStore();
  const mine = tasks.filter((t) => t.employer === wallet!.address);
  const ids = new Set(mine.map((t) => t.id));
  const subs = submissions.filter((s) => ids.has(s.taskId));
  const pending = subs.filter((s) => s.status === "submitted" || s.status === "scored");
  const scored = subs.filter((s) => s.ai);
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + s.ai!.score, 0) / scored.length) : 0;

  return (
    <div>
      <PageHeader title="Dashboard pemberi tugas" sub="Ringkasan tugas dan bukti yang menunggu konfirmasi." action={<Link to="/tasks" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Kelola tugas</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tugas aktif" value={mine.filter((t) => t.status === "open").length} hint={`${mine.length} total`} />
        <Stat label="Menunggu review" value={pending.length} />
        <Stat label="Rata-rata skor AI" value={avg || "–"} />
        <Stat label="Atestasi" value={attestations.filter((a) => subs.some((s) => s.id === a.submissionId)).length} />
      </div>
      <h2 className="mb-3 mt-8 font-semibold">Perlu ditinjau</h2>
      {pending.length === 0 ? <EmptyState title="Semua bukti sudah ditinjau" /> : (
        <div className="space-y-2">{pending.map((s) => {
          const t = mine.find((x) => x.id === s.taskId)!;
          return (
            <Link key={s.id} to="/tasks/$id" params={{ id: t.id }}>
              <Card className="flex items-center justify-between gap-3 p-4 hover:border-primary/50"><div className="min-w-0"><p className="truncate font-medium">{t.title}</p><p className="text-xs text-muted-foreground">{s.talentName} · {new Date(s.createdAt).toLocaleDateString("id-ID")}</p></div><div className="flex items-center gap-2">{s.ai && <span className="font-mono text-sm text-primary">{s.ai.score}</span>}<Badge tone={statusTone(s.status)}>{statusLabel(s.status)}</Badge></div></Card>
            </Link>
          );
        })}</div>
      )}
    </div>
  );
}
