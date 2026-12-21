<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

HRPF frontend guides are installed at `frontend/node_modules/next/dist/docs/`. Resolve the managed block above from the frontend package directory. Backend work remains independent in `backend/`.

## HRPF frontend work

- Use `development` for interface changes. Production merges and deployments require explicit approval.
- Follow `DESIGN.md`. Preserve public content, branding, media and routes. Preserve admin field order, validation, uploads, actions, permissions and API contracts.
- Verify shared component changes on the public site and admin dashboard. Include narrow-screen reflow, keyboard focus, reduced motion and the existing English and Urdu flows in relevant checks.
- Use local fixtures or authorised staging records for form submissions, publishing and other data writes.
