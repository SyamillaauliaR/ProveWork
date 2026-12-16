import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Card, LoadingState } from "@/components/kit";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Menyelesaikan Masuk — ProveWork" },
      { name: "description", content: "Menyelesaikan sesi masuk ProveWork dengan aman." },
      { property: "og:title", content: "Menyelesaikan Masuk — ProveWork" },
      { property: "og:description", content: "Menyelesaikan sesi masuk ProveWork." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || !user) return;
    const stored = sessionStorage.getItem("provework:auth-redirect") ?? "/profile";
    const destination = stored.startsWith("/") && !stored.startsWith("//") ? stored : "/profile";
    sessionStorage.removeItem("provework:auth-redirect");
    void navigate({ to: destination, replace: true });
  }, [loading, user, navigate]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="text-center">
          <h1 className="text-xl font-semibold">Sesi masuk tidak ditemukan</h1>
          <p className="mt-2 text-sm text-muted-foreground">Kembali ke halaman masuk dan coba lagi.</p>
          <Link to="/auth" className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Kembali ke halaman masuk</Link>
        </Card>
      </div>
    );
  }
  return <LoadingState label="Menyelesaikan masuk…" />;
}
