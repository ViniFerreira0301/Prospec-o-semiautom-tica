<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep private prospecting pages in the authenticated layout and read workspace data through React Query; this isolates sessions and centralizes refreshes.
- Use authenticated TanStack server functions for model calls and transactional database functions for send reservations; this protects keys and enforces opt-out and daily limits across tabs.
- Keep reusable prospecting rules and UI in src/features/prospector; separate route files provide navigation and page metadata.
- Keep remote agent tools read-only in src/lib/mcp with OAuth client-token verification and caller-scoped RLS clients; private publication requires transport and discovery under /api/public.
- Preserve canonical local OAuth return paths through every login method; authorization must resume at the same consent request.
- Register read-only browser agent tools in the workspace view through useWebMCP with static telemetry; return only records rendered by the current view and never expose send/delete controls.
