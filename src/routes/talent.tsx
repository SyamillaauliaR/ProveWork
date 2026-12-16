import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Copy } from "lucide-react";
import { toast } from "sonner";
import { Badge, Card, EmptyState, PageHeader, RequireRole, Stat, statusLabel, statusTone } from "@/components/kit";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/talent")({
  head: () => ({ meta: [
    { title: "Dashboard Talenta — ProveWork" },
    { name: "description", content: "Lihat bukti kerja, skor AI, dan atestasi pengalaman mikro Anda." },
    { property: "og:title", content: "Dashboard Talenta — ProveWork" },
    { property: "og:description", content: "Kumpulan atestasi pengalaman mikro talenta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <RequireRole roles={["talent"]}><Talent /></RequireRole>,
});

const lvTone = { Gold: "warning", Silver: "info", Bronze: "muted" } as const;

function Talent() {
  const { tasks, submissions, attestations, wallet } = useStore();
  const subs = submissions.filter((s) => s.talent === wallet!.address);
  const atts = attestations.filter((a) => a.talent === wallet!.address);
  const open = tasks.filter((t) => t.status === "open" && !subs.some((s) => s.taskId === t.id));

  return (
    <div>
      <PageHeader title="Dashboard talenta" sub="Pengalaman mikro Anda, terverifikasi." action={<Link to="/profile" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Profil & berbagi</Link>} />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Bukti" value={subs.length} />
        <Stat label="Disetujui" value={subs.filter((s) => s.status === "approved").length} />
        <Stat label="Atestasi" value={atts.length} />
      </div>
      <h2 className="mb-3 mt-8 font-semibold">Atestasi saya</h2>
      {atts.length === 0 ? <EmptyState title="Belum ada atestasi" sub="Selesaikan micro-tugas untuk mendapatkan atestasi pertama." /> : (
        <div className="grid gap-3 md:grid-cols-2">{atts.map((a) => (
          <Card key={a.code}>
            <div className="flex items-center justify-between"><Award className="h-5 w-5 text-accent" /><Badge tone={lvTone[a.level]}>{a.level}</Badge></div>
            <p className="mt-2 font-semibold">{a.taskTitle}</p>
            <button onClick={() => { navigator.clipboard?.writeText(a.code); toast.success("Kode disalin"); }} className="mt-2 flex items-center gap-1.5 font-mono text-sm text-primary"><Copy className="h-3.5 w-3.5" />{a.code}</button>
          </Card>
        ))}</div>
      )}
      <h2 className="mb-3 mt-8 font-semibold">Riwayat bukti</h2>
      {subs.length === 0 ? <EmptyState title="Belum ada bukti" /> : (
        <div className="space-y-2">{subs.map((s) => (
          <Link key={s.id} to="/tasks/$id" params={{ id: s.taskId }}><Card className="flex items-center justify-between p-4 hover:border-primary/50"><span className="truncate">{tasks.find((t) => t.id === s.taskId)?.title ?? "Tugas dihapus"}</span><div className="flex items-center gap-2">{s.ai && <span className="font-mono text-sm text-primary">{s.ai.score}</span>}<Badge tone={statusTone(s.status)}>{statusLabel(s.status)}</Badge></div></Card></Link>
        ))}</div>
      )}
      <h2 className="mb-3 mt-8 font-semibold">Tugas tersedia</h2>
      {open.length === 0 ? <EmptyState title="Tidak ada tugas baru" /> : (
        <div className="space-y-2">{open.map((t) => <Link key={t.id} to="/tasks/$id" params={{ id: t.id }}><Card className="p-4 hover:border-primary/50">{t.title}</Card></Link>)}</div>
      )}
    </div>
  );
}
