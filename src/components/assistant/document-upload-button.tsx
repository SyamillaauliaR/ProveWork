import { useRef, useState } from "react";
import { toast } from "sonner";
import { Paperclip, Upload } from "lucide-react";
import { Button } from "@/components/kit";
import { extractAssistantDocument } from "@/lib/assistant-storage";
import { useAssistantWorkspace } from "./assistant-context";

export function DocumentUploadButton({ compact = false }: { compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { addDocument } = useAssistantWorkspace();

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let added = 0;
    for (const file of Array.from(files)) {
      try {
        const document = await extractAssistantDocument(file);
        if (!addDocument(document)) {
          toast.error("Penyimpanan browser penuh. Hapus dokumen lama lalu coba lagi.");
          break;
        }
        added += 1;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Dokumen tidak dapat dibaca.");
      }
    }
    if (added > 0) toast.success(`${added} dokumen ditambahkan ke pencarian.`);
    setBusy(false);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md,.markdown,.csv,.json"
        multiple
        className="sr-only"
        aria-label="Pilih dokumen untuk pencarian"
        onChange={(event) => {
          void handleFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
      <Button
        type="button"
        variant="secondary"
        className={compact ? "h-9 px-3" : "w-full justify-start"}
        loading={busy}
        onClick={() => inputRef.current?.click()}
        aria-label="Tambah dokumen"
      >
        {compact ? <Paperclip className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
        {!compact && "Tambah dokumen"}
      </Button>
    </>
  );
}