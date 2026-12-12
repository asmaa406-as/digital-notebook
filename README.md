# Personal Notebook (دفتري)

A personal digital notebook built as a Progressive Web App. Pages look like sheets of
ruled paper, and the interface is Arabic (right-to-left) and mobile-first.

## Status

Work in progress, built milestone by milestone.

- [x] Milestone 1: project foundation (app shell, paper design system, PWA setup)
- [x] Milestone 2: Supabase backend, email/password auth, row-level security, private image storage
- [x] Milestone 3: notebook organization (sections and pages: create, rename, color, reorder, delete with confirmation)

## Tech stack

- React + Vite, React Router
- Supabase (Postgres, Auth, Storage)
- vite-plugin-pwa (installable app, app shell cached for offline start)
- Fontsource (Tajawal, Aref Ruqaa)

## Features so far

- Email/password sign up and login, with protected routes.
- Every new account starts with six default sections (created by a database trigger).
- Manage sections: add, rename, change color, reorder, delete. Deleting a section also
  deletes its pages, so every delete asks for confirmation first.
- Pages inside each section: create, rename, delete.

## Security model

- Every user-owned row carries a `user_id`, and Row Level Security allows each user to
  read and change only their own rows (`sections`, `pages`, `profiles`).
- A page can only belong to a section owned by the same user (composite foreign key).
- Images live in a private Storage bucket, in a folder named after the user's id, with a
  5 MB limit and JPG/PNG/WebP only.
- The frontend only ever uses the public anon/publishable key. Never commit real keys.
- `scripts/rls-test.mjs` signs in as two users and checks that none of them can read,
  change or delete the other's data or files.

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

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.
