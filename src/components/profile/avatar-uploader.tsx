import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card } from "@/components/kit";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { updateProfileAvatar } from "@/lib/profile.functions";
import type { OwnProfile } from "@/lib/profile-types";

export function AvatarUploader({ profile, onUpdated }: { profile: OwnProfile; onUpdated: (profile: OwnProfile) => void }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const updateAvatar = useServerFn(updateProfileAvatar);
  const mutation = useMutation({ mutationFn: updateAvatar, onSuccess: onUpdated });

  const upload = async (file: File | undefined) => {
    if (!file || !user) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Gunakan foto JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }

    setBusy(true);
    try {
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${user.id}/avatar.${extension}`;
      const uploaded = await supabase.storage.from("profile-photos").upload(path, file, { upsert: true, contentType: file.type });
      if (uploaded.error) throw new Error("Foto tidak dapat diunggah. Coba lagi.");
      const previousPath = profile.avatarPath;
      await mutation.mutateAsync({ data: { path } });
      if (previousPath && previousPath !== path) await supabase.storage.from("profile-photos").remove([previousPath]);
      toast.success("Foto profil diperbarui");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Foto tidak dapat diperbarui.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const previousPath = profile.avatarPath;
      await mutation.mutateAsync({ data: { path: null } });
      if (previousPath) await supabase.storage.from("profile-photos").remove([previousPath]);
      toast.success("Foto profil dihapus");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Foto tidak dapat dihapus.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex items-center gap-4">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="Foto profil saat ini" width={80} height={80} className="h-20 w-20 rounded-2xl border border-border object-cover" />
        ) : (
          <div className="grid h-20 w-20 place-items-center rounded-2xl bg-primary/10 text-primary"><Camera className="h-7 w-7" /></div>
        )}
        <div><h2 className="font-semibold">Foto profil</h2><p className="mt-1 text-xs text-muted-foreground">JPG, PNG, atau WebP. Maksimal 5 MB.</p></div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm font-semibold">
          <Camera className="h-4 w-4" />{busy ? "Memproses…" : "Pilih & unggah foto"}
          <input type="file" aria-label="Pilih foto profil" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        </label>
        {profile.avatarUrl && <Button type="button" variant="ghost" disabled={busy} onClick={() => void remove()}><Trash2 className="h-4 w-4" />Hapus foto</Button>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </Card>
  );
}
