import { act, render, screen, waitFor } from "@testing-library/react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantConnectionStatus } from "@/lib/assistant-types";

// The conversation view renders <Link>, which needs a router; stub it so this test
// exercises the save effect instead of router plumbing.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
}));

const {
  AssistantConversation,
} = await import("@/components/assistant/assistant-conversation");
const {
  AssistantWorkspaceProvider,
} = await import("@/components/assistant/assistant-context");
const {
  ASSISTANT_THREADS_KEY,
  createAssistantThread,
  readAssistantThreads,
  saveAssistantThread,
} = await import("@/lib/assistant-storage");

// Mirrors how AssistantWorkspace holds state: every save re-reads storage, so the
// thread object identity changes on each write.
function Harness({ threadId }: { threadId: string }) {
  const [threads, setThreads] = useState(() => readAssistantThreads());
  const [connectionStatus, setConnectionStatus] = useState<AssistantConnectionStatus>({
    state: "checking",
    message: "Memeriksa koneksi Groq…",
  });
  const saveThread = useCallback((thread: Parameters<typeof saveAssistantThread>[0]) => {
    const saved = saveAssistantThread(thread);
    setThreads(readAssistantThreads());
    return saved;
  }, []);
  const value = useMemo(() => ({
    ready: true,
    threads,
    documents: [],
    tasks: [],
    connectionStatus,
    setConnectionStatus,
    createThread: () => null,
    saveThread,
    deleteThread: () => false,
    addDocument: () => false,
    deleteDocument: () => false,
  }), [threads, connectionStatus, saveThread]);

  return (
    <AssistantWorkspaceProvider value={value}>
      <AssistantConversation threadId={threadId} />
    </AssistantWorkspaceProvider>
  );
}

describe("Assistant conversation history", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("does not rewrite saved history while nothing changed", async () => {
    const thread = createAssistantThread("thread-1");
    saveAssistantThread(thread);

    const writes: string[] = [];
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      writes.push(key);
      return original.call(this, key, value);
    });

    await act(async () => {
      render(<Harness threadId="thread-1" />);
    });
    await waitFor(() => expect(screen.queryByText("Mulai percakapan")).not.toBeNull());
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    });

    const threadWrites = writes.filter((key) => key === ASSISTANT_THREADS_KEY).length;
    expect(threadWrites).toBe(0);
  });
});
