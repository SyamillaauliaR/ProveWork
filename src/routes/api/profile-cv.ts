import { createFileRoute } from "@tanstack/react-router";
import { buildProfileCv } from "@/lib/profile-pdf.server";
import { fetchPublicProfile } from "@/lib/profile.server";
import { publicProfileInputSchema } from "@/lib/profile-types";

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/profile-cv")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isSameOrigin(request)) {
          return Response.json({ error: "Permintaan harus berasal dari aplikasi ProveWork." }, { status: 403 });
        }
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
        }
        const parsed = publicProfileInputSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ error: "Alamat profil atau kode akses tidak valid." }, { status: 400 });
        }

        try {
          const result = await fetchPublicProfile(parsed.data.slug, parsed.data.accessCode);
          if (result.status === "not-found") {
            return Response.json({ error: "Profil tidak ditemukan." }, { status: 404 });
          }
          if (result.status !== "ok") {
            return Response.json({ error: "Kode akses diperlukan atau tidak cocok." }, { status: 403 });
          }

          const profileUrl = `${new URL(request.url).origin}/p/${result.profile.slug}`;
          const bytes = await buildProfileCv(result.profile, profileUrl);
          return new Response(bytes.buffer as ArrayBuffer, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `attachment; filename="provework-${result.profile.slug}-cv.pdf"`,
              "Cache-Control": "private, no-store",
            },
          });
        } catch {
          return Response.json({ error: "CV belum dapat dibuat. Coba beberapa saat lagi." }, { status: 500 });
        }
      },
    },
  },
});
