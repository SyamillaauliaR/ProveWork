import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card, LoadingState, PageHeader } from "@/components/kit";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk ke ProveWork" },
      { name: "description", content: "Masuk untuk mengelola profil terverifikasi, privasi, QR Code, dan CV ProveWork Anda." },
      { property: "og:title", content: "Masuk ke ProveWork" },
      { property: "og:description", content: "Kelola profil terverifikasi Anda dengan aman." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"google" | "lovable" | null>(null);
  const [error, setError] = useState("");

  const signIn = async (provider: "google" | "lovable") => {
    setBusy(provider);
    setError("");
    sessionStorage.setItem("provework:auth-redirect", "/profile");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth/callback`,
    });
    if (result.error) {
      const message = "Masuk belum berhasil. Coba lagi atau gunakan pilihan lain.";
      setError(message);
      toast.error(message);
      setBusy(null);
      return;
    }
    if (!result.redirected) await navigate({ to: "/profile" });
  };

  if (loading) return <LoadingState label="Memeriksa sesi akun…" />;
  if (user) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-primary" />
          <h1 className="mt-3 text-xl font-semibold">Anda sudah masuk</h1>
          <p className="mt-2 text-sm text-muted-foreground">Lanjutkan untuk mengelola profil terverifikasi dan privasi Anda.</p>
          <Link to="/profile" className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Buka profil saya</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Masuk ke ProveWork" sub="Satu akun untuk profil terverifikasi, privasi, QR Code, dan CV Anda." />
      <Card>
        <div className="space-y-3">
          <Button
            type="button"
            variant="secondary"
            className="h-11 w-full font-medium"
            style={{ backgroundColor: "#131314", borderColor: "#8E918F", color: "#E3E3E3" }}
            loading={busy === "google"}
            disabled={busy !== null}
            onClick={() => void signIn("google")}
          >
            <GoogleMark />Lanjutkan dengan Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-11 w-full font-medium"
            loading={busy === "lovable"}
            disabled={busy !== null}
            onClick={() => void signIn("lovable")}
          >
            <LovableMark className="h-[18px] w-[18px]" />Lanjutkan dengan Lovable
          </Button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Dengan melanjutkan, akun baru akan dibuat bila Anda belum terdaftar. ProveWork tidak pernah meminta private key atau seed phrase.</p>
      </Card>
    </div>
  );
}
