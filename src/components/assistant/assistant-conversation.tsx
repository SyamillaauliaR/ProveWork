import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { ChatStatus, UIMessage } from "ai";
import { ArrowLeft, BookOpen, Bot, FileText, MessageCircle, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, LoadingState } from "@/components/kit";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import logoIcon from "@/assets/logo-icon-a.png";
import { buildAssistantSources, searchAssistantSources, shouldFindTasks } from "@/lib/assistant-search";
import { consumeAssistantDraft, createTextMessage, readAssistantThreads } from "@/lib/assistant-storage";
import type { AssistantActivity, AssistantCitation, AssistantMode, GroqChatInput } from "@/lib/assistant-types";
import { sendGroqChat } from "@/lib/groq-client";
import { useAssistantWorkspace } from "./assistant-context";
import { DocumentUploadButton } from "./document-upload-button";

const modes: { id: AssistantMode; label: string; icon: typeof MessageCircle }[] = [
  { id: "qa", label: "Tanya jawab", icon: MessageCircle },
  { id: "rag", label: "RAG", icon: BookOpen },
  { id: "agent", label: "Agent", icon: Workflow },
];

export function AssistantConversation({ threadId }: { threadId: string }) {
  const { ready, threads, tasks, documents, saveThread, connectionStatus, setConnectionStatus } = useAssistantWorkspace();
  const thread = threads.find((item) => item.id === threadId);
  const [loaded, setLoaded] = useState(false);
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [activities, setActivities] = useState<Record<string, AssistantActivity>>({});
  const [mode, setMode] = useState<AssistantMode>("qa");
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [requestError, setRequestError] = useState<string | null>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const storageWarningShown = useRef(false);
  const sources = useMemo(() => buildAssistantSources(tasks, documents), [tasks, documents]);

  useEffect(() => {
    if (!ready) return;
    const saved = readAssistantThreads().find((item) => item.id === threadId);
    if (saved) {
      setMessages(saved.messages);
      setActivities(saved.activities);
      setMode(saved.mode);
    } else {
      setMessages([]);
      setActivities({});
      setMode("qa");
    }
    setLoaded(true);
  }, [threadId, ready]);

  useEffect(() => () => requestControllerRef.current?.abort(), []);

  useEffect(() => {
    if (!loaded || !thread) return;
    const current = readAssistantThreads().find((item) => item.id === threadId);
    if (!current) return;
    const unchanged =
      current.mode === mode
      && JSON.stringify(current.messages) === JSON.stringify(messages)
      && JSON.stringify(current.activities) === JSON.stringify(activities);
    if (unchanged) return;
    const saved = saveThread({
      ...current,
      mode,
      messages,
      activities,
      updatedAt: new Date().toISOString(),
    });
    if (!saved && !storageWarningShown.current) {
      storageWarningShown.current = true;
      toast.error("Riwayat tidak dapat disimpan. Ruang browser mungkin penuh.");
    }
  }, [activities, loaded, messages, mode, saveThread, thread, threadId]);

  const submitPrompt = useCallback(async (rawText: string) => {
    const text = rawText.trim();
    if (!text || status === "submitted" || !loaded) return;
    if (text.length > 8_000) {
      const message = "Pertanyaan terlalu panjang. Batasnya 8.000 karakter.";
      setRequestError(message);
      toast.error(message);
      return;
    }

    const latestThread = readAssistantThreads().find((item) => item.id === threadId);
    if (!latestThread) return;

    const userMessage = createTextMessage("user", text, `msg-${crypto.randomUUID()}`);
    const nextMessages = [...messages, userMessage];
    const title = latestThread.messages.length === 0 ? text.slice(0, 52) : latestThread.title;
    const started = saveThread({
      ...latestThread,
      title,
      mode,
      messages: nextMessages,
      updatedAt: new Date().toISOString(),
    });
    if (!started) {
      toast.error("Pertanyaan tidak dapat disimpan di browser ini.");
      return;
    }

    setMessages(nextMessages);
    setRequestError(null);
    setStatus("submitted");
    composerRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    const controller = new AbortController();
    requestControllerRef.current = controller;

    try {
      const hits = searchAssistantSources(text, sources, mode === "agent" ? 5 : 3);
      const chatInput: GroqChatInput = {
        mode,
        messages: nextMessages.flatMap((message) => {
          if (message.role !== "user" && message.role !== "assistant") return [];
          const content = message.parts.reduce(
            (combined, part) => part.type === "text" ? `${combined}${combined ? "\n" : ""}${part.text}` : combined,
            "",
          ).trim();
          return content ? [{ role: message.role, content: content.slice(-8_000) }] : [];
        }).slice(-16),
        sources: hits.map(({ title, excerpt, kind }) => ({ title, excerpt, kind })),
      };
      const answer = await sendGroqChat(chatInput, controller.signal);
      if (controller.signal.aborted) return;

      const assistantMessage = createTextMessage("assistant", answer, `msg-${crypto.randomUUID()}`);
      const activity: AssistantActivity = {
        id: assistantMessage.id,
        toolName: mode === "agent" && shouldFindTasks(text) ? "find_tasks" : "search_knowledge",
        mode,
        query: text,
        results: hits.map(({ id, title: sourceTitle, excerpt, kind }) => ({ id, title: sourceTitle, excerpt, kind })),
      };
      const latest = readAssistantThreads().find((item) => item.id === threadId) ?? {
        ...latestThread,
        title,
      };
      const completedMessages = [...nextMessages, assistantMessage];
      const completedActivities = { ...latest.activities, [assistantMessage.id]: activity };
      const saved = saveThread({
        ...latest,
        title,
        mode,
        messages: completedMessages,
        activities: completedActivities,
        updatedAt: new Date().toISOString(),
      });
      if (saved) {
        setMessages(completedMessages);
        setActivities(completedActivities);
        setConnectionStatus({ state: "connected", message: "Permintaan percakapan berhasil dijawab oleh Groq." });
      } else {
        const message = "Jawaban diterima, tetapi riwayat tidak dapat disimpan di browser ini.";
        setRequestError(message);
        toast.error(message);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menghubungi Groq. Coba lagi.";
      setRequestError(message);
      setConnectionStatus({ state: "error", message });
      toast.error(message);
    } finally {
      if (requestControllerRef.current === controller) requestControllerRef.current = null;
      setStatus("ready");
    }
  }, [loaded, messages, mode, saveThread, setConnectionStatus, sources, status, threadId]);

  useEffect(() => {
    if (!loaded) return;
    const draft = consumeAssistantDraft(threadId);
    if (draft) submitPrompt(draft);
  }, [loaded, submitPrompt, threadId]);

  useEffect(() => {
    if (status !== "ready" || !loaded) return;
    const timer = window.setTimeout(() => {
      composerRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loaded, status, threadId]);

  const stop = () => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    setStatus("ready");
  };

  const changeMode = (nextMode: AssistantMode) => {
    setMode(nextMode);
    const latest = readAssistantThreads().find((item) => item.id === threadId);
    if (latest) saveThread({ ...latest, mode: nextMode, updatedAt: new Date().toISOString() });
  };

  if (!ready || !loaded) return <LoadingState label="Memuat percakapan…" />;
  if (!thread) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 text-center">
        <h2 className="font-semibold">Percakapan tidak ditemukan</h2>
        <Link to="/assistant" className="text-sm font-semibold text-primary">Kembali ke Asisten</Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] min-w-0 flex-1 flex-col lg:min-h-0">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3 sm:px-5">
        <Link to="/assistant" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground lg:hidden">
          <ArrowLeft className="h-4 w-4" />Riwayat
        </Link>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{thread.title}</h2>
          <p className="text-xs text-muted-foreground">{documents.length} dokumen tersedia</p>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Mode asisten">
          {modes.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              variant={mode === id ? "secondary" : "ghost"}
              className="h-9 gap-1.5 px-2 sm:px-3"
              aria-pressed={mode === id}
              onClick={() => changeMode(id)}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </Button>
          ))}
        </div>
        <DocumentUploadButton compact />
      </header>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
          {messages.length === 0 && (
            <ConversationEmptyState
              title="Mulai percakapan"
              description="Ajukan pertanyaan, cari isi dokumen, atau telusuri tugas."
              icon={<img src={logoIcon} alt="" width={40} height={40} className="h-10 w-10 rounded-md" />}
            />
          )}
          {messages.map((message) => {
            const textParts = message.parts.filter((part) => part.type === "text");
            const activity = activities[message.id];
            return (
              <Message key={message.id} from={message.role} className="max-w-full">
                <div className={message.role === "assistant" ? "flex items-start gap-3" : "flex flex-col items-end gap-1"}>
                  {message.role === "assistant" && <img src={logoIcon} alt="ProveWork" width={26} height={26} className="mt-1 h-6 w-6 shrink-0 rounded-sm" />}
                  <div className="min-w-0 max-w-full">
                    <MessageContent className="group-[.is-user]:rounded-lg group-[.is-user]:bg-primary group-[.is-user]:px-4 group-[.is-user]:py-3 group-[.is-user]:text-primary-foreground">
                      {textParts.map((part, index) => part.type === "text" ? (
                        <MessageResponse key={`${message.id}-${index}`}>{part.text}</MessageResponse>
                      ) : null)}
                    </MessageContent>
                    {activity?.mode === "agent" ? <AgentActivityCard activity={activity} /> : activity && activity.results.length > 0 ? <CitationList citations={activity.results} /> : null}
                  </div>
                </div>
              </Message>
            );
          })}
          {status === "submitted" && (
            <Message from="assistant" className="max-w-full">
              <div className="flex items-start gap-3">
                <img src={logoIcon} alt="ProveWork" width={26} height={26} className="mt-1 h-6 w-6 shrink-0 rounded-sm" />
                <MessageContent><Shimmer>Menelusuri sumber…</Shimmer></MessageContent>
              </div>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div ref={composerRef} className="border-t border-border p-3 sm:p-4">
        <div className="mx-auto w-full max-w-3xl">
          <PromptInput
            onSubmit={({ text }) => submitPrompt(text)}
            className="border-border bg-background"
            onError={({ message: errorMessage }) => toast.error(errorMessage)}
          >
            <PromptInputTextarea
              autoFocus
              placeholder="Tanyakan tentang tugas, bukti, atestasi, atau dokumen…"
              className="min-h-14"
              disabled={status === "submitted"}
            />
            <PromptInputFooter className="justify-between px-2 pb-2">
              <Badge tone={connectionStatus.state === "connected" ? "success" : connectionStatus.state === "error" ? "danger" : "muted"}>
                {connectionStatus.state === "connected" ? "Groq aktif" : connectionStatus.state === "checking" ? "Memeriksa Groq…" : "Groq belum siap"}
              </Badge>
              <PromptInputSubmit status={status} onStop={stop} aria-label={status === "submitted" ? "Hentikan" : "Kirim pertanyaan"} />
            </PromptInputFooter>
          </PromptInput>
          {requestError && (
            <p role="alert" className="mt-2 border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {requestError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function AgentActivityCard({ activity }: { activity: AssistantActivity }) {
  const title = activity.toolName === "find_tasks" ? "Telusuri tugas" : "Cari pengetahuan";
  const output = {
    jumlah: activity.results.length,
    sumber: activity.results.map((result) => ({ judul: result.title, kutipan: result.excerpt })),
  };

  return (
    <div className="mt-2">
      <Tool defaultOpen={false}>
        <ToolHeader type="dynamic-tool" toolName={activity.toolName} state="output-available" title={title} />
        <ToolContent>
          <ToolInput input={{ pertanyaan: activity.query }} />
          <ToolOutput output={output} errorText={undefined} />
        </ToolContent>
      </Tool>
      {activity.results.length > 0 && <CitationList citations={activity.results} />}
    </div>
  );
}

function CitationList({ citations }: { citations: AssistantCitation[] }) {
  if (citations.length === 0) return null;
  return (
    <div className="mt-3 border-t border-border pt-2">
      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <FileText className="h-3.5 w-3.5" />Sumber
      </p>
      <ul className="space-y-1.5">
        {citations.map((citation) => {
          const taskId = citation.kind === "task" ? citation.id.replace(/^task-/, "") : null;
          return (
            <li key={citation.id} className="text-xs">
              {taskId ? (
                <Link to="/tasks/$id" params={{ id: taskId }} className="font-semibold text-primary hover:underline">{citation.title}</Link>
              ) : (
                <span className="font-semibold">{citation.title}</span>
              )}
              <p className="mt-0.5 text-muted-foreground">{citation.excerpt}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}