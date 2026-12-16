import { Copy, Linkedin, Mail, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/kit";

async function copyText(value: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

export function ProfileShareButtons({ profileUrl, name }: { profileUrl: string; name: string }) {
  const shareText = `Lihat profil terverifikasi ${name} di ProveWork.`;
  const copy = async () => {
    await copyText(profileUrl);
    toast.success("Tautan profil disalin");
  };
  const share = async () => {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: `${name} — ProveWork`, text: shareText, url: profileUrl });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Tautan belum dapat dibagikan.");
    }
  };

  const externalClass = "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm font-semibold transition hover:bg-muted";
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Button type="button" onClick={() => void share()}><Share2 className="h-4 w-4" />Bagikan profil</Button>
      <Button type="button" variant="secondary" onClick={() => void copy()}><Copy className="h-4 w-4" />Salin tautan</Button>
      <a className={externalClass} href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${profileUrl}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
      <a className={externalClass} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(profileUrl)}`} target="_blank" rel="noopener noreferrer"><Linkedin className="h-4 w-4" />LinkedIn</a>
      <a className={`${externalClass} sm:col-span-2`} href={`mailto:?subject=${encodeURIComponent(`Profil terverifikasi ${name}`)}&body=${encodeURIComponent(`${shareText}\n\n${profileUrl}`)}`}><Mail className="h-4 w-4" />Kirim melalui email</a>
    </div>
  );
}
