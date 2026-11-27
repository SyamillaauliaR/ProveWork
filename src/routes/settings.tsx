import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { z } from "zod";
import { Button, Card, Field, Input, PageHeader, RequireRole } from "@/components/kit";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "Pengaturan Profil — ProveWork" },
    { name: "description", content: "Perbarui nama tampilan dan alamat wallet publik Anda di ProveWork." },
    { property: "og:title", content: "Pengaturan Profil — ProveWork" },
    { property: "og:description", content: "Ubah alias dan alamat wallet publik tanpa private key." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <RequireRole roles={["talent", "employer", "verifier"]}><Settings /></RequireRole>,
});

export const profileSchema = z.object({
  alias: z.string().trim().min(3, "Alias minimal 3 karakter").max(40, "Alias maksimal 40 karakter"),
  address: z.string().trim().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "Alamat wallet harus base58, 32–44 karakter"),
});

type Errors = Partial<Record<"alias" | "address", string>>;

function Settings() {
  const { wallet, updateProfile } = useStore();
  const [alias, setAlias] = useState(wallet?.alias ?? "");
  const [address, setAddress] = useState(wallet?.address ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "saving" | "success" | "error">("idle");

  useEffect(() => {
    if (status !== "success") return undefined;
    const t = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(t);
  }, [status]);
  if (!wallet) return null;

  const cancel = () => { setAlias(wallet.alias ?? ""); setAddress(wallet.address); setErrors({}); setStatus("idle"); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = profileSchema.safeParse({ alias, address });
    if (!p.success) {
      const x: Errors = {};
      p.error.issues.forEach((i) => { const k = i.path[0] as keyof Errors; x[k] ??= i.message; });
      setErrors(x); setStatus("error"); return;
    }
    setErrors({}); setStatus("saving");
    await new Promise((r) => setTimeout(r, 700));
    updateProfile(p.data.alias, p.data.address);
    setStatus("success");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Pengaturan Profil" sub="Perbarui nama tampilan dan alamat wallet publik Anda. Tidak ada private key yang disimpan." />
      <Card className="p-6">
        <form onSubmit={save} className="space-y-5" noValidate>
          <Field label="Nama tampilan (alias)" error={errors.alias}>
            <Input value={alias} maxLength={40} onChange={(e) => setAlias(e.target.value)} placeholder="mis. Rina P." aria-invalid={!!errors.alias} />
          </Field>
          <Field label="Alamat wallet publik (Solana)" error={errors.address}>
            <Input value={address} maxLength={44} onChange={(e) => setAddress(e.target.value)} className="font-mono" autoComplete="off" spellCheck={false} aria-invalid={!!errors.address} />
            <span className="block break-all font-mono text-xs text-muted-foreground">Saat ini: {wallet.address}</span>
          </Field>
          <p className="flex items-start gap-2 text-xs text-muted-foreground"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />Hanya alamat publik. ProveWork tidak pernah meminta private key atau seed phrase.</p>

          {status === "success" && <p role="status" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary"><CheckCircle2 className="h-4 w-4" />Profil berhasil disimpan.</p>}
          {status === "error" && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">Periksa kembali isian yang ditandai.</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={cancel} disabled={status === "saving"}>Batal</Button>
            <Button loading={status === "saving"}>Simpan</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
