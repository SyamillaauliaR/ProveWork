import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, EmptyState, Field, Input, LoadingState, PageHeader, Textarea, statusLabel, statusTone } from "@/components/kit";
import { uid, useStore } from "@/lib/store";
import { taskSchema, type RubricItem } from "@/lib/types";
import { validateTaskServer } from "@/lib/attest.functions";

export const Route = createFileRoute("/tasks/")({
  head: () => ({ meta: [
    { title: "Daftar Micro-tugas — ProveWork" },
    { name: "description", content: "Jelajahi micro-tugas yang terbuka beserta rubrik penilaiannya." },
    { property: "og:title", content: "Daftar Micro-tugas — ProveWork" },
    { property: "og:description", content: "Micro-tugas dengan rubrik penilaian AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Tasks,
});

function Tasks() {
  const { ready, tasks, submissions, wallet, update } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "open" | "closed">("all");
  const [showForm, setShowForm] = useState(false);
  const isEmployer = wallet?.role === "employer";

  if (!ready) return <LoadingState />;
  const list = tasks.filter((t) => (status === "all" || t.status === status) && (t.title + t.description).toLowerCase().includes(q.toLowerCase()));
  const openCount = tasks.filter((t) => t.status === "open").length;

  return (
    <div>
      <PageHeader title="Micro-tugas" sub="Tugas kecil dengan rubrik penilaian yang jelas." action={isEmployer && <Button onClick={() => setShowForm((s) => !s)}><Plus className="h-4 w-4" />Terbitkan tugas</Button>} />
      {showForm && <TaskForm onDone={() => setShowForm(false)} />}
      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-3 text-sm">
        <span><strong className="font-display text-base">{tasks.length}</strong><span className="ml-1.5 text-muted-foreground">total tugas</span></span>
        <span><strong className="font-display text-base text-primary">{openCount}</strong><span className="ml-1.5 text-muted-foreground">dibuka</span></span>
        <span><strong className="font-display text-base">{submissions.length}</strong><span className="ml-1.5 text-muted-foreground">bukti masuk</span></span>
        <span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{list.length} hasil</span>
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Cari tugas" placeholder="Cari judul atau deskripsi…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" /></div>
        <div className="relative sm:w-48">
          <select aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-9 text-sm">
          <option value="all">Semua status</option><option value="open">Dibuka</option><option value="closed">Ditutup</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
        </div>
      </div>
      {list.length === 0 ? <EmptyState title="Tidak ada tugas" sub="Ubah filter atau terbitkan tugas baru." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => (
            <Card key={t.id} className="group flex min-h-60 flex-col p-4 transition-colors hover:border-primary/40 sm:p-5">
              <div className="flex items-start justify-between gap-3"><Link to="/tasks/$id" params={{ id: t.id }} className="min-w-0 font-semibold leading-snug hover:text-primary">{t.title}</Link><Badge tone={statusTone(t.status)}>{statusLabel(t.status)}</Badge></div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Diterbitkan {new Date(t.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</p>
              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{t.rubric.map((r) => <Badge key={r.criterion}>{r.criterion} · {r.weight}%</Badge>)}</div>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                <span>{submissions.filter((s) => s.taskId === t.id).length} bukti · {t.rubric.length} kriteria</span>
                <div className="flex gap-3">
                  {isEmployer && t.employer === wallet.address && (
                    <>
                      <Button variant="ghost" className="h-auto px-1.5 py-1 text-xs" onClick={() => update((s) => ({ ...s, tasks: s.tasks.map((x) => x.id === t.id ? { ...x, status: x.status === "open" ? "closed" : "open" } : x) }), { action: "task.toggle", target: t.id, detail: t.status === "open" ? "Ditutup" : "Dibuka" })}>{t.status === "open" ? "Tutup" : "Buka"}</Button>
                      <Button variant="ghost" aria-label="Hapus tugas" title="Hapus tugas" className="h-8 w-8 px-0 py-0 text-muted-foreground hover:text-destructive" onClick={() => { if (confirm("Hapus tugas ini?")) { update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }), { action: "task.delete", target: t.id, detail: t.title }); toast.success("Tugas dihapus"); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </>
                  )}
                  <Link to="/tasks/$id" params={{ id: t.id }} className="inline-flex items-center gap-1 font-semibold text-primary">Detail<ArrowRight className="h-3.5 w-3.5" /></Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskForm({ onDone }: { onDone: () => void }) {
  const { wallet, update } = useStore();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rubric, setRubric] = useState<RubricItem[]>([{ criterion: "", weight: 50 }, { criterion: "", weight: 50 }]);
  const [errors, setErrors] = useState<Partial<Record<"title" | "description" | "rubric" | "talentName" | "proofText" | "proofUrl", string>>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = taskSchema.safeParse({ title, description, rubric });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[String(i.path[0])] ??= i.message; });
      setErrors(errs as typeof errors); return;
    }
    setErrors({}); setBusy(true);
    try {
      const data = await validateTaskServer({ data: parsed.data });
      const id = uid("task");
      update((s) => ({ ...s, tasks: [{ id, ...data, employer: wallet!.address, status: "open", createdAt: new Date().toISOString() }, ...s.tasks] }), { action: "task.create", target: id, detail: data.title });
      toast.success("Micro-tugas diterbitkan"); onDone();
    } catch { toast.error("Validasi server gagal. Periksa input."); }
    finally { setBusy(false); }
  };

  const total = rubric.reduce((s, r) => s + (r.weight || 0), 0);
  return (
    <Card className="mb-6">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Judul tugas" error={errors.title}><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} /></Field>
        <Field label="Deskripsi" error={errors.description}><Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} /></Field>
        <div>
          <p className="mb-2 text-sm font-medium">Rubrik <span className={total === 100 ? "text-success" : "text-warning"}>(total {total}%)</span></p>
          <div className="space-y-2">
            {rubric.map((r, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Kriteria ${i + 1}`} placeholder="Kriteria" value={r.criterion} onChange={(e) => setRubric(rubric.map((x, j) => j === i ? { ...x, criterion: e.target.value } : x))} />
                <Input aria-label={`Bobot ${i + 1}`} type="number" min={1} max={100} className="w-24" value={r.weight} onChange={(e) => setRubric(rubric.map((x, j) => j === i ? { ...x, weight: Number(e.target.value) } : x))} />
                {rubric.length > 1 && <Button type="button" variant="ghost" aria-label="Hapus kriteria" onClick={() => setRubric(rubric.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>}
              </div>
            ))}
          </div>
          {errors.rubric && <p className="mt-1 text-xs text-destructive">{errors.rubric}</p>}
          {rubric.length < 6 && <Button type="button" variant="ghost" className="mt-2" onClick={() => setRubric([...rubric, { criterion: "", weight: 0 }])}><Plus className="h-4 w-4" />Kriteria</Button>}
        </div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onDone}>Batal</Button><Button loading={busy}>Terbitkan</Button></div>
      </form>
    </Card>
  );
}
