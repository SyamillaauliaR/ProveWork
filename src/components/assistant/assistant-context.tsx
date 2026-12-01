import { createContext, useContext, type ReactNode } from "react";
import type { Task } from "@/lib/types";
import type { AssistantConnectionStatus, AssistantDocument, AssistantThread } from "@/lib/assistant-types";

export interface AssistantWorkspaceValue {
  ready: boolean;
  threads: AssistantThread[];
  documents: AssistantDocument[];
  tasks: Task[];
  connectionStatus: AssistantConnectionStatus;
  setConnectionStatus: (status: AssistantConnectionStatus) => void;
  createThread: (initialPrompt?: string) => AssistantThread | null;
  saveThread: (thread: AssistantThread) => boolean;
  deleteThread: (id: string) => boolean;
  addDocument: (document: AssistantDocument) => boolean;
  deleteDocument: (id: string) => boolean;
}

const AssistantWorkspaceContext = createContext<AssistantWorkspaceValue | null>(null);

export function AssistantWorkspaceProvider({
  value,
  children,
}: {
  value: AssistantWorkspaceValue;
  children: ReactNode;
}) {
  return (
    <AssistantWorkspaceContext.Provider value={value}>
      {children}
    </AssistantWorkspaceContext.Provider>
  );
}

export function useAssistantWorkspace(): AssistantWorkspaceValue {
  const value = useContext(AssistantWorkspaceContext);
  if (!value) throw new Error("Assistant workspace is not available");
  return value;
}