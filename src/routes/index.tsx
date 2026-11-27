import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Fingerprint, ShieldCheck, Wallet } from "lucide-react";
import { Card } from "@/components/kit";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ProveWork — Bukti pengalaman mikro terverifikasi" },
      { name: "description", content: "Terbitkan micro-tugas, nilai bukti dengan AI, dan verifikasi atestasi di Solana devnet tanpa data pribadi." },
      { property: "og:title", content: "ProveWork — Bukti pengalaman mikro terverifikasi" },
      { property: "og:description", content: "Pengalaman mikro pekerja baru, dinilai AI dan diatestasi di Solana devnet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const steps = [
  { icon: Wallet, t: "Hubungkan wallet", d: "Pilih peran: talenta, pemberi tugas, atau verifier. Tanpa private key." },
  { icon: Bot, t: "Kirim & nilai bukti", d: "Penilai AI berbasis rubrik memberi skor, pemberi tugas mengonfirmasi." },
  { icon: Fingerprint, t: "Atestasi on-chain", d: "Hanya hash, level, status, dan timestamp yang dicatat di devnet." },
  { icon: ShieldCheck, t: "Verifikasi publik", d: "Siapa pun dapat memeriksa atestasi lewat wallet atau kode." },
];

function Landing() {
  return (
    <div className="space-y-12">
      <section className="bg-hero -mx-4 rounded-2xl px-6 py-14 sm:mx-0 sm:px-10 sm:py-20">
        <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Prototype · Solana devnet · data dummy</span>
        <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">Pengalaman kecil, <span className="text-primary">bukti</span> yang nyata.</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">ProveWork membantu pekerja baru membuktikan pengalaman mikro. Bukti dinilai AI, dikonfirmasi pemberi tugas, lalu diatestasi tanpa membuka data pribadi.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/connect" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-glow">Mulai — hubungkan wallet</Link>
          <Link to="/verify" className="rounded-lg border border-border bg-secondary px-5 py-3 text-sm font-semibold">Verifikasi atestasi</Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: I, t, d }, i) => (
          <Card key={t}><div className="flex items-center gap-2 text-primary"><I className="h-5 w-5" /><span className="font-mono text-xs">0{i + 1}</span></div><h3 className="mt-3 font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></Card>
        ))}
      </section>
    </div>
  );
}
