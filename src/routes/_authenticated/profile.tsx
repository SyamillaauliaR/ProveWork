import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Award, CheckCircle2, Eye, EyeOff, Globe2, Lock, LogOut, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AvatarUploader } from "@/components/profile/avatar-uploader";
import { ProfileQrCard } from "@/components/profile/profile-qr-card";
import { Badge, Button, Card, ErrorState, Field, Input, LoadingState, PageHeader, Textarea } from "@/components/kit";
import { useAuth } from "@/hooks/use-auth";
import { badgeTone } from "@/lib/profile-badge";
import { privateProfileNeedsNewCode, validateNewAccessCode } from "@/lib/profile-privacy";
import { addSkill, removeSkill, updateOwnProfile } from "@/lib/profile.functions";
import { ownProfileQueryOptions } from "@/lib/profile-queries";
import { profileInputSchema, type OwnProfile, type ProfileVisibility } from "@/lib/profile-types";

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(ownProfileQueryOptions()),
  pendingComponent: () => <LoadingState label="Memuat profil Anda…" />,
  errorComponent: ProfileError,
  notFoundComponent: () => <ErrorState title="Profil tidak ditemukan" />,
  head: () => ({
    meta: [
      { title: "Profil & Berbagi — ProveWork" },
      { name: "description", content: "Kelola profil terverifikasi, privasi, QR Code, keterampilan, foto, dan CV ProveWork." },
      { property: "og:title", content: "Profil & Berbagi — ProveWork" },
      { property: "og:description", content: "Kelola profil terverifikasi dan cara Anda membagikannya." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ProfilePage,
});

function ProfileError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState title="Profil belum dapat dimuat" sub={error instanceof Error ? error.message : "Coba muat ulang halaman."} action={<Button onClick={() => { void router.invalidate(); reset(); }}>Coba lagi</Button>} />;
}

function ProfilePage() {
  const { data: profile } = useSuspenseQuery(ownProfileQueryOptions());
  return <ProfileEditor profile={profile} />;
}

const visibilityOptions: { value: ProfileVisibility; title: string; description: string; icon: typeof Globe2 }[] = [
  { value: "public", title: "Publik", description: "Siapa pun dapat membuka dan menemukan profil.", icon: Globe2 },
  { value: "unlisted", title: "Tidak terdaftar", description: "Hanya orang dengan tautan langsung.", icon: EyeOff },
  { value: "private", title: "Privat", description: "Tautan dan kode akses diperlukan.", icon: Lock },
];

function messageFor(error: unknown) {
  return error instanceof Error ? error.message : "Perubahan belum tersimpan. Coba lagi.";
}

function ProfileEditor({ profile }: { profile: OwnProfile }) {
  const queryClient = useQueryClient();
  const { signOut } = useAuth();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [location, setLocation] = useState(profile.location);
  const [walletAddress, setWalletAddress] = useState(profile.walletAddress);
  const [visibility, setVisibility] = useState<ProfileVisibility>(profile.visibility);
  const [accessCode, setAccessCode] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const saveProfile = useServerFn(updateOwnProfile);
  const addProfileSkill = useServerFn(addSkill);
  const removeProfileSkill = useServerFn(removeSkill);
  const updateCache = (updated: OwnProfile) => queryClient.setQueryData(["own-profile"], updated);

  const saveMutation = useMutation({
    mutationFn: saveProfile,
    onSuccess: (updated) => {
      updateCache(updated);
      setAccessCode("");
      setSaved(true);
      setError("");
      toast.success("Profil dan privasi berhasil disimpan");
    },
    onError: (cause) => { setError(messageFor(cause)); setSaved(false); },
  });
  const addMutation = useMutation({
    mutationFn: addProfileSkill,
    onSuccess: (updated) => { updateCache(updated); setNewSkill(""); toast.success("Keterampilan ditambahkan"); },
    onError: (cause) => setError(messageFor(cause)),
  });
  const removeMutation = useMutation({
    mutationFn: removeProfileSkill,
    onSuccess: (updated) => updateCache(updated),
    onError: (cause) => setError(messageFor(cause)),
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaved(false);
    setError("");
    const parsed = profileInputSchema.safeParse({ displayName, headline, bio, location, walletAddress, visibility, accessCode });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali isian profil.");
      return;
    }
    const codeError = validateNewAccessCode(accessCode);
    if (codeError) { setError(codeError); return; }
    if (privateProfileNeedsNewCode(visibility, profile.hasAccessCode, accessCode)) {
      setError("Tambahkan kode akses minimal 6 karakter untuk profil privat.");
      return;
    }
    await saveMutation.mutateAsync({ data: parsed.data }).catch(() => undefined);
  };

  const submitSkill = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newSkill.trim().length < 2) { setError("Keterampilan minimal 2 karakter."); return; }
    setError("");
    await addMutation.mutateAsync({ data: { name: newSkill } }).catch(() => undefined);
  };

  return (
    <div>
      <PageHeader title="Profil terverifikasi" sub="Bagikan pengalaman yang sudah dikonfirmasi, dengan privasi yang Anda kendalikan." action={<Button type="button" variant="secondary" onClick={() => void signOut()}><LogOut className="h-4 w-4" />Keluar</Button>} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <AvatarUploader profile={profile} onUpdated={updateCache} />

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-semibold">Reputasi saat ini</h2><p className="mt-1 text-xs text-muted-foreground">Dihitung hanya dari atestasi valid.</p></div>
              {profile.badge ? <Badge tone={badgeTone(profile.badge.name)}><Award className="mr-1 h-3.5 w-3.5" />{profile.badge.name}</Badge> : <Badge>Belum berbadge</Badge>}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{profile.badge ? `${profile.badge.attestationCount} atestasi valid · rata-rata skor ${profile.badge.averageScore}/100` : "Lengkapi pengalaman dan dapatkan atestasi valid untuk membuka badge."}</p>
          </Card>

          <Card>
            <h2 className="font-semibold">Informasi profil</h2>
            <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
              <Field label="Nama tampilan"><Input value={displayName} maxLength={60} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" /></Field>
              <Field label="Headline"><Input value={headline} maxLength={120} onChange={(event) => setHeadline(event.target.value)} placeholder="mis. Desainer UI untuk UMKM" /></Field>
              <Field label="Ringkasan profesional"><Textarea value={bio} maxLength={1200} onChange={(event) => setBio(event.target.value)} placeholder="Ceritakan keahlian, cara kerja, dan pengalaman yang ingin Anda kembangkan…" className="min-h-32" /></Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Lokasi (opsional)"><Input value={location} maxLength={80} onChange={(event) => setLocation(event.target.value)} placeholder="mis. Jakarta, Indonesia" /></Field>
                <Field label="Wallet Solana publik (opsional)"><Input value={walletAddress} maxLength={44} onChange={(event) => setWalletAddress(event.target.value)} className="font-mono text-xs" autoComplete="off" spellCheck={false} /></Field>
              </div>

              <fieldset>
                <legend className="text-sm font-medium">Privasi profil</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {visibilityOptions.map(({ value, title, description, icon: Icon }) => (
                    <label key={value} className={`cursor-pointer rounded-xl border p-3 transition ${visibility === value ? "border-primary bg-primary/10" : "border-border bg-background"}`}>
                      <input type="radio" name="visibility" value={value} checked={visibility === value} onChange={() => setVisibility(value)} className="sr-only" />
                      <Icon className={`h-4 w-4 ${visibility === value ? "text-primary" : "text-muted-foreground"}`} />
                      <span className="mt-2 block text-sm font-semibold">{title}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {visibility === "private" && (
                <Field label="Kode akses baru">
                  <Input aria-label="Kode akses baru" type="password" value={accessCode} maxLength={64} onChange={(event) => setAccessCode(event.target.value)} autoComplete="new-password" placeholder="Minimal 6 karakter" />
                  <span className="block text-xs text-muted-foreground">{profile.hasAccessCode ? "Kode sudah aktif. Kosongkan jika tidak ingin menggantinya." : "Wajib diisi sekali untuk membuka profil privat. Kode disimpan sebagai hash."}</span>
                </Field>
              )}

              {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
              {saved && <p role="status" className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"><CheckCircle2 className="h-4 w-4" />Perubahan tersimpan. QR dan tautan tetap sama.</p>}
              <Button type="submit" loading={saveMutation.isPending}>Simpan profil & privasi</Button>
            </form>
          </Card>

          <Card>
            <h2 className="font-semibold">Keterampilan</h2>
            <p className="mt-1 text-xs text-muted-foreground">Tambahkan keterampilan yang ingin ditampilkan pada profil dan CV.</p>
            <form onSubmit={submitSkill} className="mt-4 flex gap-2">
              <Input aria-label="Keterampilan baru" value={newSkill} maxLength={60} onChange={(event) => setNewSkill(event.target.value)} placeholder="mis. Desain UI" />
              <Button type="submit" variant="secondary" loading={addMutation.isPending} aria-label="Tambah keterampilan"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Tambah</span></Button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.skills.length ? profile.skills.map((skill) => (
                <span key={skill.id} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                  {skill.name}<button type="button" aria-label={`Hapus ${skill.name}`} disabled={removeMutation.isPending} onClick={() => void removeMutation.mutateAsync({ data: { skillId: skill.id } }).catch(() => undefined)} className="rounded-full p-0.5 hover:text-destructive"><X className="h-3 w-3" /></button>
                </span>
              )) : <p className="text-sm text-muted-foreground">Belum ada keterampilan.</p>}
            </div>
          </Card>
        </div>

        <div className="lg:sticky lg:top-6">
          <ProfileQrCard slug={profile.slug} name={profile.displayName} visibility={profile.visibility} hasAccessCode={profile.hasAccessCode} />
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground"><Eye className="mt-0.5 h-3.5 w-3.5 shrink-0" />Simpan perubahan terlebih dahulu agar profil publik dan CV menggunakan informasi terbaru.</p>
        </div>
      </div>
    </div>
  );
}
