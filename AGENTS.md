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

## Project rules

- **Ported legacy core.** `src/lib/bhxh/bhxhCore.server.js` (business logic) and `src/lib/bhxh/bhxhClient.js` (screens, plain DOM) are ports of the original Google Apps Script app. Change behaviour there in place; do not rewrite them into React or split them. Why: they are the verified source of every BHXH calculation and report.
- **Core runs synchronously.** Core API methods must stay synchronous and run only through `runInContext()` in `gasShim.server.ts`. Why: the request context and the core's memo variables are module-level and are only safe without `await` inside a call.
- **Data layer.** All app data lives in `bhxh_sheets` / `bhxh_properties`, read and written only by `store.server.ts` through the `bhxh_load` / `bhxh_save` database functions (versioned, atomic). The browser never queries these tables. Why: one consistent snapshot per request and no lost updates between users.
- **Single server entry.** Every UI operation goes through the `bhxhRpc` server function, which takes the caller's email only from the verified sign-in token. Why: roles are checked in the core against the "Phân quyền" list by email.
- **Access rules are data.** The Super Dev email and the allowed email domains are the `ownerEmail` and `allowedDomains` rows of `bhxh_properties`, enforced in `gate_()` in the core; uninvited allowed-domain emails are stored as "Chờ duyệt". Why: these values change without a code change.
- **Roles live in the "Phân quyền" sheet**, not in a `user_roles` table. Why: the ported permission matrix and its admin screen are built on it; it is server-only data.
- **PDF export is drawn in the browser** (`pdfReport.ts`, fonts in `public/fonts`); the server only returns the report data. Why: the server runtime has no file system or system fonts.
- **Errors shown to users** are returned as `{ ok: false, error }`, not thrown; a refused call saves nothing unless the error carries `bhxhPersist`. Why: the legacy client shows the message, and refused calls must not leave partial writes.
