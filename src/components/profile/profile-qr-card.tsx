import QRCode from "qrcode";
import { Download, QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Badge, Card } from "@/components/kit";
import { ProfileShareButtons } from "./profile-share-buttons";
import type { ProfileVisibility } from "@/lib/profile-types";

const visibilityCopy = {
  public: { label: "Publik", description: "Dapat ditemukan dan dibuka siapa pun." },
  unlisted: { label: "Tidak terdaftar", description: "Hanya dibuka melalui tautan langsung." },
  private: { label: "Privat", description: "Tautan langsung dan kode akses diperlukan." },
};

export function ProfileQrCard({ slug, name, visibility, hasAccessCode }: { slug: string; name: string; visibility: ProfileVisibility; hasAccessCode: boolean }) {
  const [profileUrl, setProfileUrl] = useState("");
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    const url = `${window.location.origin}/p/${slug}`;
    setProfileUrl(url);
    let active = true;
    void QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: "H" }).then((dataUrl) => {
      if (active) setQrUrl(dataUrl);
    });
    return () => { active = false; };
  }, [slug]);

  const copy = visibilityCopy[visibility];
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="flex items-center gap-2 font-semibold"><QrCode className="h-5 w-5 text-primary" />QR & berbagi</h2><p className="mt-1 text-xs text-muted-foreground">Alamat tetap, meski nama profil berubah.</p></div>
        <Badge tone={visibility === "public" ? "success" : visibility === "private" ? "warning" : "muted"}>{copy.label}</Badge>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{copy.description}{visibility === "private" && hasAccessCode ? " Kode akses sudah aktif." : ""}</p>
      <div className="mx-auto mt-5 aspect-square w-full max-w-64 rounded-xl bg-background p-4">
        {qrUrl ? <img src={qrUrl} alt={`QR Code menuju profil ${name}`} width={1024} height={1024} className="h-full w-full" fetchPriority="high" /> : <div role="status" className="grid h-full place-items-center text-sm text-muted-foreground">Membuat QR…</div>}
      </div>
      {profileUrl && <p className="mt-3 break-all rounded-lg bg-background p-3 font-mono text-xs text-primary">{profileUrl}</p>}
      <div className="mt-4 flex flex-col gap-2">
        <Link to="/p/$slug" params={{ slug }} className="inline-flex justify-center rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm font-semibold">Buka profil publik</Link>
        {qrUrl && <a href={qrUrl} download={`provework-${slug}-qr.png`} className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm font-semibold"><Download className="h-4 w-4" />Unduh QR PNG</a>}
      </div>
      {profileUrl && <div className="mt-4"><ProfileShareButtons profileUrl={profileUrl} name={name} /></div>}
    </Card>
  );
}
