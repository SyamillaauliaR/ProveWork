import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock } from "lucide-react";
import { useState } from "react";
import { PublicProfileView } from "@/components/profile/public-profile-view";
import { Button, Card, EmptyState, ErrorState, Field, Input, LoadingState } from "@/components/kit";
import { getPublicProfile } from "@/lib/profile.functions";
import { publicProfileQueryOptions } from "@/lib/profile-queries";
import type { PublicProfileResult } from "@/lib/profile-types";

export const Route = createFileRoute("/p/$slug")({
  loader: ({ params, context }) => context.queryClient.ensureQueryData(publicProfileQueryOptions(params.slug.toLowerCase())),
  pendingComponent: () => <LoadingState label="Memuat profil terverifikasi…" />,
  errorComponent: PublicProfileError,
  notFoundComponent: () => <EmptyState title="Profil tidak ditemukan" />,
  head: ({ loaderData }) => {
    const profile = loaderData?.status === "ok" ? loaderData.profile : null;
    const title = profile ? `${profile.displayName} — Profil Terverifikasi ProveWork` : "Profil Terverifikasi — ProveWork";
    const description = profile?.headline || "Lihat pengalaman mikro dan atestasi valid di ProveWork.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(profile?.visibility === "public" ? [] : [{ name: "robots", content: "noindex,nofollow" }]),
      ],
    };
  },
  component: PublicProfilePage,
});

function PublicProfileError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <ErrorState title="Profil belum dapat dimuat" sub={error instanceof Error ? error.message : "Coba lagi."} action={<Button onClick={() => { void router.invalidate(); reset(); }}>Coba lagi</Button>} />;
}

function PublicProfilePage() {
  const { slug } = Route.useParams();
  const normalizedSlug = slug.toLowerCase();
  const { data } = useSuspenseQuery(publicProfileQueryOptions(normalizedSlug));
  const [unlocked, setUnlocked] = useState<{ slug: string; result: PublicProfileResult; accessCode: string } | null>(null);
  const result = unlocked?.slug === normalizedSlug ? unlocked.result : data;
  const accessCode = unlocked?.slug === normalizedSlug ? unlocked.accessCode : undefined;

  if (result.status === "not-found") {
    return <EmptyState title="Profil tidak ditemukan" sub="Periksa kembali tautan yang Anda terima atau minta tautan terbaru kepada pemilik profil." action={<Link to="/verify" className="text-sm font-semibold text-primary underline">Verifikasi kode atestasi</Link>} />;
  }
  if (result.status === "private" || result.status === "invalid-code") {
    return <PrivateProfileGate slug={normalizedSlug} invalid={result.status === "invalid-code"} onUnlock={(next, code) => setUnlocked({ slug: normalizedSlug, result: next, accessCode: code })} />;
  }
  if (result.status === "ok") {
    return <PublicProfileView profile={result.profile} {...(accessCode ? { accessCode } : {})} />;
  }
  return null;
}

function PrivateProfileGate({ slug, invalid, onUnlock }: { slug: string; invalid: boolean; onUnlock: (result: PublicProfileResult, accessCode: string) => void }) {
  const [accessCode, setAccessCode] = useState("");
  const unlockProfile = useServerFn(getPublicProfile);
  const mutation = useMutation({
    mutationFn: unlockProfile,
    onSuccess: (result) => onUnlock(result, accessCode),
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accessCode.trim()) return;
    await mutation.mutateAsync({ data: { slug, accessCode } }).catch(() => undefined);
  };

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Lock className="h-5 w-5" /></span>
        <h1 className="mt-4 text-2xl font-bold">Profil privat</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Pemilik membatasi profil ini. Masukkan kode akses untuk melihat informasi dan CV tanpa membuat akun.</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Kode akses"><Input type="password" value={accessCode} maxLength={64} onChange={(event) => setAccessCode(event.target.value)} autoComplete="off" autoFocus /></Field>
          {(invalid || mutation.isError) && <p role="alert" className="text-sm text-destructive">{invalid ? "Kode akses tidak cocok. Periksa lalu coba lagi." : "Profil belum dapat dibuka. Coba lagi."}</p>}
          <Button type="submit" loading={mutation.isPending} disabled={!accessCode.trim()} className="w-full">Buka profil</Button>
        </form>
      </Card>
    </div>
  );
}
