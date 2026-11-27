# Polish the main work screens

## Scope
- Refresh the task list, public verification, and audit screens with clearer hierarchy and more useful at-a-glance details.
- Preserve existing task, search, filter, verification, and audit behaviors; leave the assistant workspace unchanged.
- Improve narrow-screen navigation so the audit screen remains reachable without crowding the layout.

## Implementation
- Refine the three screens using the existing semantic design system and shared UI components.
- Adjust the app shell’s responsive navigation only as needed for those screens.
- Keep the work in presentation code; do not change data rules, storage, or backend behavior.

## Validation
- Check existing tests and the latest preview diagnostics.
- Exercise task search/filter, verification success and no-match states, and audit search/filter in the preview at desktop and narrow widths.
- Confirm page titles and descriptions remain specific to each screen.

## Technical details
- Likely files: `src/routes/tasks.index.tsx`, `src/routes/verify.tsx`, `src/routes/audit.tsx`, and `src/components/AppShell.tsx`.
- Reuse existing route structure, Lucide icons, and semantic tokens; avoid hardcoded colors.