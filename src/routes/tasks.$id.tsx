import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Check, X } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingState, PageHeader, Textarea, statusLabel, statusTone } from "@/components/kit";
import { randomB58, short, uid, useStore } from "@/lib/store";
import { levelFor, proofSchema, type Submission, type Task } from "@/lib/types";
import { sha256Hex, simulateAiScore } from "@/lib/ai";
import { computeAttestationHash } from "@/lib/attest.functions";

export const Route = createFileRoute("/tasks/$id")({
  head: () => ({ meta: [
    { title: "Detail Tugas & Bukti — ProveWork" },
    { name: "description", content: "Rubrik tugas, bukti kerja, skor AI, dan konfirmasi pemberi tugas." },
    { property: "og:title", content: "Detail Tugas & Bukti — ProveWork" },
    { property: "og:description", content: "Lihat rubrik dan status bukti kerja." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Detail,
});

function Detail() {
  const { id } = Route.useParams();
  const { ready, tasks, submissions, wallet } = useStore();
  if (!ready) return <LoadingState />;
  const task = tasks.find((t) => t.id === id);
  if (!task) return <ErrorState title="Tugas tidak ditemukan" action={<Link to="/tasks" className="text-sm text-primary underline">Kembali ke daftar</Link>} />;
  const isOwner = wallet?.role === "employer" && wallet.address === task.employer;
  const subs = submissions.filter((s) => s.taskId === id);
  const mine = wallet?.role === "talent" ? subs.filter((s) => s.talent === wallet.address) : [];

  return (
    <div>
      <Link to="/tasks" className="text-sm text-muted-foreground hover:text-foreground">← Semua tugas</Link>
      <PageHeader title={task.title} sub={`Diterbitkan oleh ${short(task.employer)} · ${new Date(task.createdAt).toLocaleDateString("id-ID")}`} action={<Badge tone={statusTone(task.status)}>{statusLabel(task.status)}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1 h-fit">
          <p className="text-sm text-muted-foreground">{task.description}</p>
          <h3 className="mt-5 text-sm font-semibold">Rubrik</h3>
          <ul className="mt-2 space-y-2">{task.rubric.map((r) => <li key={r.criterion} className="flex justify-between text-sm"><span>{r.criterion}</span><span className="font-mono text-primary">{r.weight}%</span></li>)}</ul>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          {isOwner ? (
            subs.length ? subs.map((s) => <ReviewCard key={s.id} task={task} sub={s} />) : <EmptyState title="Belum ada bukti" sub="Bukti yang dikirim talenta akan muncul di sini." />
          ) : wallet?.role === "talent" ? (
            <>
              {mine.map((s) => <MyCard key={s.id} sub={s} />)}
              {task.status === "open" && !mine.some((s) => s.status !== "rejected") && <ProofForm task={task} />}
              {task.status === "closed" && !mine.length && <EmptyState title="Tugas ditutup" sub="Tugas ini tidak menerima bukti baru." />}
            </>
          ) : (
            <Card><p className="text-sm text-muted-foreground">Bukti kerja bersifat privat. {wallet ? "Hanya talenta pengirim dan pemberi tugas yang dapat melihatnya." : "Hubungkan wallet sebagai talenta untuk mengirim bukti."}</p>{!wallet && <Link to="/connect" className="mt-2 inline-block text-sm font-semibold text-primary">Hubungkan wallet →</Link>}</Card>
          )}
        </div>
      </div>
    </div>
  );
}

function ProofForm({ task }: { task: Task }) {
  const { wallet, update } = useStore();
  const [f, setF] = useState({ talentName: "", proofText: "", proofUrl: "" });
  const [err, setErr] = useState<Partial<Record<"title" | "description" | "rubric" | "talentName" | "proofText" | "proofUrl", string>>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = proofSchema.safeParse(f);
    if (!p.success) { const x: Record<string, string> = {}; p.error.issues.forEach((i) => { x[String(i.path[0])] ??= i.message; }); setErr(x as typeof err); return; }
    const id = uid("sub");
    update((s) => ({ ...s, submissions: [{ id, taskId: task.id, talent: wallet!.address, ...p.data, status: "submitted", createdAt: new Date().toISOString() }, ...s.submissions] }), { action: "submission.create", target: id, detail: task.title });
    toast.success("Bukti terkirim");
  };
  return (
    <Card>
      <h3 className="mb-4 font-semibold">Kirim bukti kerja (dummy)</h3>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama tampilan (privat)" error={err.talentName}><Input value={f.talentName} maxLength={60} onChange={(e) => setF({ ...f, talentName: e.target.value })} /></Field>
        <Field label="Deskripsi bukti" error={err.proofText}><Textarea value={f.proofText} maxLength={2000} onChange={(e) => setF({ ...f, proofText: e.target.value })} placeholder="Jelaskan apa yang dikerjakan dan bagaimana memenuhi tiap kriteria rubrik…" /></Field>
        <Field label="Tautan bukti (opsional)" error={err.proofUrl}><Input value={f.proofUrl} onChange={(e) => setF({ ...f, proofUrl: e.target.value })} placeholder="https://…" /></Field>
        <p className="text-xs text-muted-foreground">Bukti mentah dan nama tidak pernah dicatat di blockchain.</p>
        <Button>Kirim bukti</Button>
      </form>
    </Card>
  );
}

function AiPanel({ sub }: { sub: Submission }) {
  if (!sub.ai) return null;
  return (
    <div className="mt-4 rounded-lg bg-background p-4">
      <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-semibold"><Bot className="h-4 w-4 text-primary" />Skor AI (simulasi)</span><span className="font-display text-2xl font-bold text-primary">{sub.ai.score}</span></div>
      <p className="mt-1 text-xs text-muted-foreground">{sub.ai.summary} · Level: {levelFor(sub.ai.score) ?? "tidak memenuhi"}</p>
      <div className="mt-3 space-y-2">{sub.ai.breakdown.map((b) => (
        <div key={b.criterion}><div className="flex justify-between text-xs"><span>{b.criterion}</span><span className="font-mono">{b.score}</span></div><div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${b.score}%` }} /></div></div>
      ))}</div>
    </div>
  );
}

function MyCard({ sub }: { sub: Submission }) {
  return <Card><div className="flex justify-between"><h3 className="font-semibold">Bukti Anda</h3><Badge tone={statusTone(sub.status)}>{statusLabel(sub.status)}</Badge></div><p className="mt-2 text-sm text-muted-foreground">{sub.proofText}</p><AiPanel sub={sub} /></Card>;
}

function ReviewCard({ task, sub }: { task: Task; sub: Submission }) {
  const { update, attestations } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const att = attestations.find((a) => a.submissionId === sub.id);

  const score = async () => {
    setBusy("ai");
    try {
      const ai = await simulateAiScore(task.rubric, sub.proofText, sub.proofUrl);
      update((s) => ({ ...s, submissions: s.submissions.map((x) => x.id === sub.id ? { ...x, ai, status: "scored" } : x) }), { action: "submission.ai_score", target: sub.id, detail: `Skor ${ai.score}` });
    } catch { toast.error("Penilaian AI gagal, coba lagi."); }
    finally { setBusy(null); }
  };

  const approve = async () => {
    const level = sub.ai && levelFor(sub.ai.score);
    if (!sub.ai || !level) { toast.error("Skor di bawah ambang (55). Tidak dapat diatestasi."); return; }
    setBusy("ok");
    try {
      const proofDigest = await sha256Hex(sub.proofText + sub.proofUrl);
      const { hash } = await computeAttestationHash({ data: { submissionId: sub.id, talent: sub.talent, taskId: task.id, score: sub.ai.score, level, proofDigest } });
      const code = "PW-" + randomB58(6).toUpperCase();
      update((s) => ({
        ...s,
        submissions: s.submissions.map((x) => x.id === sub.id ? { ...x, status: "approved" } : x),
        attestations: [{ code, submissionId: sub.id, talent: sub.talent, taskTitle: task.title, level, hash, status: "valid", timestamp: new Date().toISOString(), txSig: "sim" + randomB58(40) }, ...s.attestations],
        audit: [{ id: uid("ev"), at: new Date().toISOString(), actor: task.employer, action: "attestation.issue", target: code, detail: `Level ${level} dicatat (simulasi devnet)` }, ...s.audit],
      }), { action: "submission.approve", target: sub.id, detail: `Skor AI ${sub.ai.score} dikonfirmasi` });
      toast.success(`Atestasi ${code} diterbitkan`);
    } catch { toast.error("Gagal menerbitkan atestasi."); }
    finally { setBusy(null); }
  };

  const reject = () => update((s) => ({ ...s, submissions: s.submissions.map((x) => x.id === sub.id ? { ...x, status: "rejected" } : x) }), { action: "submission.reject", target: sub.id, detail: task.title });

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{sub.talentName}</p><p className="font-mono text-xs text-muted-foreground">{short(sub.talent)}</p></div><Badge tone={statusTone(sub.status)}>{statusLabel(sub.status)}</Badge></div>
      <p className="mt-3 text-sm">{sub.proofText}</p>
      {sub.proofUrl && <a href={sub.proofUrl} target="_blank" rel="noreferrer noopener" className="mt-1 inline-block text-xs text-info underline">{sub.proofUrl}</a>}
      <AiPanel sub={sub} />
      {att && <p className="mt-3 text-xs text-success">Atestasi <span className="font-mono">{att.code}</span> · {att.level}</p>}
      {sub.status !== "approved" && sub.status !== "rejected" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={score} loading={busy === "ai"}><Bot className="h-4 w-4" />{sub.ai ? "Nilai ulang" : "Nilai dengan AI"}</Button>
          <Button onClick={approve} loading={busy === "ok"} disabled={!sub.ai}><Check className="h-4 w-4" />Setujui & atestasi</Button>
          <Button variant="danger" onClick={reject}><X className="h-4 w-4" />Tolak</Button>
        </div>
      )}
    </Card>
  );
}
