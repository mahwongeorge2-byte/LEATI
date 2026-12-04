# LEATI

LEATI is an anonymous-message page prototype. Users can create a page, share a username link, receive messages, and manage their inbox.

## Stack
- Static HTML, CSS, and JavaScript
- Supabase Auth and Postgres
- Vercel hosting (not connected yet)

## Current status
- Supabase project and initial database schema exist.
- `index.html` is the first frontend prototype.
- GitHub repository is created; Vercel project/deployment is still pending.
- This is not production-ready. Server-side rate limiting, bot protection, abuse reporting, moderation workflows, and privacy review are still required.

## Run locally
Serve this folder with any static web server and open the local URL. Supabase email confirmation settings may need adjustment for local development.

## Security notes
- The browser uses only the Supabase publishable key. Never put a Supabase secret or service-role key in frontend code.
- Public anonymous message submission can be abused. Add server-side controls before sharing widely.
- Do not promise users absolute anonymity or confidentiality.
- Message content is rendered as text, not HTML.
