import { Download, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/kit";
import { deliverFile } from "@/lib/download";

export function CvDownloadButton({ slug, accessCode }: { slug: string; accessCode?: string }) {
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const filename = `provework-${slug}-cv.pdf`;

  const prepare = async () => {
    setPreparing(true);
    setError("");
    try {
      const response = await fetch("/api/profile-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, ...(accessCode ? { accessCode } : {}) }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(payload?.error ?? "CV belum dapat dibuat.");
      }
      setPdf(await response.blob());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "CV belum dapat dibuat. Coba lagi.");
    } finally {
      setPreparing(false);
    }
  };

  return (
    <div>
      {pdf ? (
        <Button type="button" onClick={() => void deliverFile(pdf, filename)}><Download className="h-4 w-4" />Unduh CV PDF</Button>
      ) : (
        <Button type="button" variant="secondary" disabled={preparing} onClick={() => void prepare()}>
          {preparing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
          {preparing ? "Menyiapkan CV…" : "Siapkan CV PDF"}
        </Button>
      )}
      {pdf && <p role="status" className="mt-2 text-xs text-success">CV siap. Tekan tombol untuk menyimpan atau membagikannya.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
