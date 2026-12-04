# IMR Movie Catalog

A full-stack web portal for the **Internet Movies Rental Company (IMR)** to browse and maintain its movie database. Built with **Next.js 15 (App Router, TypeScript)**, **Supabase** (Postgres, Auth, Row Level Security), **Tailwind CSS**, and **Zod**.

| | |
|---|---|
| Live site | https://imr-marvel-portal-u99n.vercel.app |
| Repository | https://github.com/Enxvinity/imr-marvel-portal |
| Course | Full-Stack Web Applications |
| Team | Hardy Ahuja (000978668), Micah Grace Ramos (000861299), Millie Julianne Padua (000730113) |

---

## 1. Features

- **Movies list page (`/`)** showing every movie's **title, list of actors, and release year**, plus poster artwork and a franchise tag, in a 2 to 5 column poster grid.
- **Add, Edit, and Delete** movies through a slide-over drawer (`components/MovieFormDrawer.tsx`) that keeps the grid visible behind it.
- **Movie detail modal**: click any poster to see the full poster, year, franchise, full cast, and synopsis. Step to the previous or next film with the arrow buttons or Left/Right keys, click a cast name to show all of that actor's films, and keyboard focus stays inside the dialog until it closes.
- **Search and filters**: search by title or actor, filter by franchise, decade (quick filter buttons), and year, and sort by year or title.
- **Role-based authentication** with two roles (`admin` and `user`) plus unauthenticated guests.
- **Restore Default Catalog** (admins only) reloads the 69-film Marvel catalog from `data/marvel-default.json` in a single database transaction, so the catalog can be reset before grading.
- **Custom static navbar** with IMR branding, active link, role badge and role hint, Sign in / Sign out, and a mobile menu that closes on Escape.
- **Footer** with IMR company details, address, phone, email, hours, quick links, a Back to top button, and copyright.
- **Login page (`/login`)** with email and password sign in, account creation, and **one-click demo logins** for both roles.

## 2. Demo accounts

| Role | Email | Password | Can do |
|---|---|---|---|
| Admin | `admin@imr.ca` | `Admin1234!` | Browse, search, view details, **add, edit, delete, restore** |
| Member | `user@imr.ca` | `User1234!` | Browse, search, view details (read only) |
| Guest | _not signed in_ | | Browse, search, view details (read only) |

The login page has one-click buttons for both demo accounts.

## 3. Why Add, Edit, and Delete are restricted to admins

The assignment asks for "different authentications for different users". IMR's catalog is the company's shared inventory record, so it must stay accurate for every customer. We therefore separate **who can read** from **who can change**:

1. **Role-based authentication.** Every account has a row in `public.profiles` with a `role` of `admin` or `user`. New sign-ups are always created as `user` by a database trigger, and there is no policy that lets anyone change their own role. Only a trusted server process (the seed script using the secret key) can promote an account to `admin`.
2. **Database integrity.** If any signed-in visitor could edit or delete movies, a single mistake or a malicious user could wipe or corrupt the catalog that everyone relies on. Restricting writes to admins keeps one accountable group in charge of the data.
3. **Defence in depth.** The rule is enforced in three independent places, so bypassing one layer is not enough:
   - **UI:** Add, Edit, Delete, and Restore controls are only rendered for admins.
   - **Server actions:** `app/actions/movies.ts` calls `requireAdmin()` before every write and re-validates the data with Zod.
   - **Database (Row Level Security):** Postgres policies on `public.movies` allow `SELECT` for everyone but `INSERT`, `UPDATE`, and `DELETE` only when `private.is_admin()` is true. Even a hand-crafted API request with a valid member token is rejected with error `42501`.

## 4. Validation and testing

### Validation layers

All movie data passes the same Zod schema (`lib/validation/movieSchema.ts`) on **both** the client and the server, and the database repeats the key rules as `CHECK` constraints.

| Field | Rule |
|---|---|
| `title` | Required, trimmed, 1 to 150 characters |
| `release_year` | Required whole number from 1944 to 2030 |
| `actors` | Required; comma-separated input is split, trimmed, de-duplicated, and must contain at least one name (max 30) |
| `poster_url` | Optional; when present must be a valid `http` or `https` URL. Broken images fall back to a designed placeholder |
| `franchise` | Required, trimmed, 1 to 60 characters |
| `synopsis` | Optional, up to 2000 characters |

Errors appear next to the field that caused them (on blur and on submit). Database and network errors are translated into friendly messages, so the page never crashes on bad input.

### Test log

These checks were run against the live Supabase project and a production build (`npm run build && npm start`):

| # | Scenario | Expected | Result |
|---|---|---|---|
| 1 | Guest opens `/` | 69 movies with title, actors, year; no admin controls | Pass |
| 2 | Guest clicks a poster | Detail modal opens without Edit or Delete | Pass |
| 3 | Search "Hugh Jackman" | Only his films remain (8) | Pass |
| 4 | Member demo login | Role badge "Member", no admin toolbar | Pass |
| 5 | Wrong password | Inline "not recognised" message | Pass |
| 6 | Admin submits empty title, year 1900, blank actors, `ftp://` poster | Four field-level errors, nothing saved | Pass |
| 7 | Admin adds a valid movie with messy actor input | Saved with trimmed, cleaned actor list | Pass |
| 8 | Admin edits year to 2031 | "2030 or earlier" error; 2025 saves | Pass |
| 9 | Admin deletes a movie (two-step confirm) | Removed from grid and database | Pass |
| 10 | Admin restores default catalog | Catalog reset to 69 films | Pass |
| 11 | Direct API insert/update/delete as guest and as member | Rejected by RLS (`42501` or 0 rows) | Pass |
| 12 | Member tries to set own `role = 'admin'` | Rejected by RLS | Pass |
| 13 | Direct insert with year 1900 as admin | Rejected by `CHECK` constraint (`23514`) | Pass |
| 14 | Click the "2000s" decade button | Only 2000 to 2009 films remain; Year list narrows; Reset clears it | Pass |
| 15 | Open a poster, press Right / Left arrow | Modal steps through the filtered list; Tab stays inside; Esc returns focus to the poster | Pass |
| 16 | Click a cast name in the modal | Modal closes; grid shows only that actor's films | Pass |
| 17 | Phone-width screen (390 px) | Menu button opens the mobile menu; Escape closes it | Pass |
| 18 | `npx tsc --noEmit`, `npm run lint`, `npm run build` (with and without Supabase variables) | Zero errors or warnings | Pass |

## 5. Getting started

### Prerequisites
- Node.js 20 or newer
- A Supabase project and a TMDB API read access token

### 1. Install
```bash
npm install
```

### 2. Environment variables
Copy `.env.example` to `.env.local` and fill in your values:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...           # seed script only
TMDB_READ_ACCESS_TOKEN=...                  # seed script only
```
`.env.local` is git-ignored. Never commit real keys.

### 3. Create the database
Open the Supabase dashboard, go to **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it. The script is idempotent, so running it again is safe. Then check **Authentication > Sign In / Providers > Email** and make sure **Confirm email** is turned off so new accounts can sign in immediately.

### 4. Seed accounts and movies
```bash
npm run seed
```
This recreates both demo accounts, fetches the Marvel catalog from TMDB, writes `data/marvel-default.json`, and upserts every movie into `public.movies`.

### 5. Run
```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## 6. Deploying to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Add **only** these two environment variables in the Vercel project settings:
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   The secret key and TMDB token are only needed locally for `npm run seed`.
3. Deploy. No other configuration is required.

## 7. Project structure

```
app/
  actions/auth.ts        Sign in, sign up, demo login, sign out (server actions)
  actions/movies.ts      Create, update, delete, restore (server actions)
  login/page.tsx         Login page shell
  login/LoginPanel.tsx   Interactive login form and demo buttons
  layout.tsx             Root layout with Navbar and Footer
  page.tsx               Movies list page
  error.tsx, loading.tsx, not-found.tsx
components/
  Navbar.tsx             Static navbar and mobile menu (Micah)
  Footer.tsx             Company footer and quick links (Micah)
  MovieDetailModal.tsx   Detail dialog (Millie)
  MovieFilterBar.tsx     Search, filters, and decades (Millie)
  MovieFormDrawer.tsx    Add and edit drawer
  MovieCatalog.tsx       Page orchestration and state
  MovieCard.tsx, PosterImage.tsx, AdminToolbar.tsx
lib/
  auth.ts                Current user and admin guard
  movies.ts              Catalog query
  movieFilters.ts        Pure search, filter, sort helpers
  company.ts             IMR company details
  validation/movieSchema.ts  Shared Zod schema
  supabase/              Browser, server, and middleware clients
types/movie.ts           Shared TypeScript types
middleware.ts            Session refresh on every request
supabase/schema.sql      Tables, trigger, functions, RLS policies
scripts/seed-marvel.ts   Account and catalog seed script
data/marvel-default.json Restorable catalog snapshot
```

## 8. Team and version control

Each member worked on a feature branch and merged it into `main` through a pull request.

| Member | Student ID | Branch and PR | Area |
|---|---|---|---|
| Hardy Ahuja | 000978668 | `feat/core-crud-auth` (PR #1) | Architecture, database schema and RLS, auth, server actions, validation, seed script, catalog grid, form drawer |
| Millie Julianne Padua | 000730113 | `feat/movie-modal-filters` (PR #2) | Movie detail modal (previous/next, actor filter, focus trap) and filter bar (decade quick filters) |
| Micah Grace Ramos | 000861299 | `feat/navbar-footer` (PR #3) | Navbar (mobile menu, role hint) and footer (quick links, Back to top) |

Each file's header comment names the member who wrote it.

## 9. Credits

Movie metadata and poster images are provided by [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB. Marvel titles and artwork belong to their respective owners and are used here for an educational project only.
