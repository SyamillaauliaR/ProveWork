import type { UIMessage } from "ai";

export type AssistantMode = "qa" | "rag" | "agent";
export type AssistantSourceKind = "guide" | "task" | "document";

export interface AssistantDocument {
  id: string;
  name: string;
  mediaType: string;
  text: string;
  addedAt: string;
}

export interface AssistantCitation {
  id: string;
  title: string;
  excerpt: string;
  kind: AssistantSourceKind;
}

export interface AssistantActivity {
  id: string;
  toolName: "search_knowledge" | "find_tasks";
  mode: AssistantMode;
  query: string;
  results: AssistantCitation[];
}

export interface AssistantThread {
  id: string;
  title: string;
  updatedAt: string;
  mode: AssistantMode;
  messages: UIMessage[];
  activities: Record<string, AssistantActivity>;
}

export type AssistantConnectionState = "checking" | "connected" | "missing" | "error";

export interface AssistantConnectionStatus {
  state: AssistantConnectionState;
  message: string;
}

export interface GroqMessage {
  role: "user" | "assistant";
  content: string;
}

export interface GroqSource {
  title: string;
  excerpt: string;
  kind: AssistantSourceKind;
}

export interface GroqChatInput {
  mode: AssistantMode;
  messages: GroqMessage[];
  sources: GroqSource[];
}