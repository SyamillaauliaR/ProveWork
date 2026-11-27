import { createFileRoute } from "@tanstack/react-router";
import { AssistantConversation } from "@/components/assistant/assistant-conversation";

export const Route = createFileRoute("/assistant/$threadId")({
  head: () => ({ meta: [
    { title: "Percakapan Asisten — ProveWork" },
    { name: "description", content: "Lanjutkan percakapan dengan asisten ProveWork." },
    { property: "og:title", content: "Percakapan Asisten ProveWork" },
    { property: "og:description", content: "Percakapan dengan asisten ProveWork." },
  ] }),
  component: AssistantThread,
});

function AssistantThread() {
  const { threadId } = Route.useParams();
  return <AssistantConversation threadId={threadId} />;
}
