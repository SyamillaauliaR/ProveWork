import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("serves the assistant workspace and a conversation thread", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const workspace = router.matchRoutes("/assistant");
    const thread = router.matchRoutes("/assistant/thread-123");

    expect(workspace.at(-1)?.routeId).toBe("/assistant");
    expect(thread.at(-1)?.routeId).toBe("/assistant/$threadId");
  });

  it("serves sign-in, the protected profile editor, and stable public profile links", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/auth").at(-1)?.routeId).toBe("/auth");
    expect(router.matchRoutes("/profile").at(-1)?.routeId).toBe("/_authenticated/profile");
    expect(router.matchRoutes("/p/rina-pratama").at(-1)?.routeId).toBe("/p/$slug");
  });
});
