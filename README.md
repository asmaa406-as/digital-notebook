# Personal Notebook (دفتري)

A personal digital notebook built as a Progressive Web App. Pages look like sheets of
ruled paper, and the interface is Arabic (right-to-left) and mobile-first.

## Status

Work in progress, built milestone by milestone.

- [x] Milestone 1: project foundation (app shell, paper design system, PWA setup)
- [x] Milestone 2: Supabase backend, email/password auth, row-level security, private image storage
- [x] Milestone 3: notebook organization (sections and pages: create, rename, color, reorder, delete with confirmation)
- [x] Milestone 4: page editor with text, checklist, image and link blocks
- [x] Milestone 5: auto-save, conflict protection and offline handling
- [ ] Milestone 6: deployment and polish

## Tech stack

- React + Vite, React Router
- Tiptap (rich text editor) and DOMPurify (HTML sanitizing)
- Supabase (Postgres, Auth, Storage)
- vite-plugin-pwa (installable app, app shell cached for offline start)
- Fontsource (Tajawal, Aref Ruqaa)

## Features so far

- Email/password sign up and login, with protected routes.
- Every new account starts with six default sections (created by a database trigger).
- Manage sections: add, rename, change color, reorder, delete. Deleting a section also
  deletes its pages, so every delete asks for confirmation first.
- Pages inside each section: create, rename, delete.
- Page editor with four block types: rich text (headings, bold, italic, lists, links),
  checklist, image, and link/video. Blocks can be reordered and deleted (with confirmation).
- Auto-save while typing, with a status that only says "saved" after the database confirms it.
- Safe against lost work: changes made offline or during a failed save stay on screen and are
  retried; a page changed in another tab or device is never silently overwritten (the user
  picks the newer version or keeps their own); leaving the page with unsaved changes is blocked.
- Offline banner, a friendly error screen, and a mobile-first layout.

## Security model

- Every user-owned row carries a `user_id`, and Row Level Security allows each user to
  read and change only their own rows (`sections`, `pages`, `profiles`).
- A page can only belong to a section owned by the same user (composite foreign key).
- Images live in a private Storage bucket, in a folder named after the user's id, with a
  5 MB limit and JPG/PNG/WebP only.
- Rich text is stored as HTML and sanitized with DOMPurify every time it is rendered,
  with a small tag allow-list and http/https links only.
- Links must be http(s); `javascript:`, `data:` and other schemes are rejected.
- Uploaded images are checked by their real file signature (JPG/PNG/WebP), not by file
  name, and shown through short-lived signed URLs.
- Video previews support YouTube only and load only after the user clicks to play.
- The frontend only ever uses the public anon/publishable key. Never commit real keys.
- `scripts/rls-test.mjs` signs in as two users and checks that none of them can read,
  change or delete the other's data or files.

## How auto-save works

The save logic lives in `src/services/saveController.js`, separate from React so it can be
tested on its own:

- changes are debounced, and at most one save request is in flight, so an older request can
  never finish after (and overwrite) a newer one;
- every request carries the latest content;
- failed or offline saves stay pending and are retried with backoff;
- the page's `updated_at` is used as a version check, so a save only applies if the page was
  not changed elsewhere in the meantime.

## Getting started

1. Create a Supabase project.
2. Run the SQL files in `supabase/migrations/` in order, in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon/publishable key.
4. Install and run:

```bash
npm install
npm run dev
```

To run the isolation test, register two throwaway accounts, add their credentials to
`.env.local` (see `.env.test.example`) and run:

```bash
node --env-file=.env.local scripts/rls-test.mjs
```

Unit tests (auto-save logic, content validation, URL and image checks):

```bash
npm test
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.