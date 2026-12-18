<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules

- Assistant history writes must skip a save when the stored thread already matches
  the in-memory state: the workspace re-reads storage after every write, so an
  unconditional save re-triggers its own effect and the page hangs.
- Keep the narrow-screen bar focused on core work screens and expose remaining routes from the header menu so navigation stays reachable without crowding.
- Keep provider calls and secret access in server-only helpers, so credentials never enter browser code.
- Keep full profiles owner-readable in Cloud and expose shareable profile DTOs only after server-side privacy checks; this prevents access-code hashes and raw evidence leaking through direct reads.
