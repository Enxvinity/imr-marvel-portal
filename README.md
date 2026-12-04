# IMR Marvel Movie Portal

A full-stack web portal for the **Internet Movies Rental Company (IMR)**. Anyone can browse, search, and filter the company's Marvel catalog, and administrators can add, edit, delete, and restore movies.

| | |
|---|---|
| Live site | https://imr-marvel-portal-u99n.vercel.app |
| Repository | https://github.com/Enxvinity/imr-marvel-portal |
| Course | Fall 2026 Web Development 2 (CPRG-306-B) |

## 1. Team

Each member built their part on a feature branch and merged it into `main` through a pull request. Every source file's header comment names the member who wrote it.

| Member | Student ID | Branch (PR) | Responsibilities |
|---|---|---|---|
| Hardy Ahuja | 000978668 | `feat/core-crud-auth` (#1) | Architecture, database schema and RLS, authentication, server actions, validation, seed script, catalog grid, add/edit drawer |
| Millie Julianne Padua | 000730113 | `feat/movie-modal-filters` (#2) | Movie detail modal (previous/next, actor filter, focus trap) and filter bar (decade quick filters) |
| Micah Grace Ramos | 000861299 | `feat/navbar-footer` (#3) | Navbar (mobile menu, role badge and hint) and footer (company details, quick links, Back to top) |

## 2. Features

- **Movies list (`/`)**: every movie's **title, list of actors, and release year**, with poster art and a franchise tag, in a responsive poster grid.
- **Search and filters**: search by title or actor; filter by franchise, decade (quick filter buttons), and year; sort by year or title.
- **Movie detail modal**: full poster, cast, and synopsis. Arrow buttons or the Left/Right keys move between films, a cast name shows that actor's films, and keyboard focus stays inside the dialog.
- **Admin tools**: add and edit movies in a slide-over drawer, delete with a two-step confirm, and **Restore Default Catalog** to reload the 69-film Marvel snapshot (`data/marvel-default.json`) in one database transaction.
- **Navbar**: IMR branding, active link, role badge, Sign in / Sign out, and a mobile menu.
- **Footer**: company details, address, phone, email, hours, quick links, and Back to top.
- **Login page (`/login`)**: email and password sign in, account creation, and one-click demo logins.

## 3. Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Server Components, Server Actions), React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4 |
| Database and auth | Supabase PostgreSQL, Supabase Auth, Row Level Security, `@supabase/ssr` cookie sessions |
| Validation | Zod (shared by the browser form and the server) |
| Catalog data | TMDB API (used once by the seed script) |
| Hosting | Vercel |

## 4. Roles and access control

| Role | Demo login | Can do |
|---|---|---|
| Admin | `admin@imr.ca` / `Admin1234!` | Browse, search, view details, **add, edit, delete, restore** |
| Member | `user@imr.ca` / `User1234!` | Browse, search, view details (read only) |
| Guest | not signed in | Browse, search, view details (read only) |

The login page has one-click buttons for both demo accounts. New sign-ups are always created as members.

**Why only admins can change movies.** The catalog is IMR's shared inventory, so reading is open to everyone but changing it is limited to one accountable role. Each account's role is stored in `public.profiles.role`. A database trigger creates every new account as `user`, and no policy lets anyone change their own role. The rule is enforced in three independent layers, so bypassing one is not enough:

1. **UI**: Add, Edit, Delete, and Restore controls only render for admins.
2. **Server actions** (`app/actions/movies.ts`): `requireAdmin()` runs before every write, and the data is validated again with Zod.
3. **Database (RLS)**: policies on `public.movies` allow `SELECT` for everyone but `INSERT`, `UPDATE`, and `DELETE` only when `private.is_admin()` is true. A hand-crafted API request with a member's token is rejected with error `42501`.

## 5. Input validation

The same Zod schema (`lib/validation/movieSchema.ts`) checks every add and edit in the browser (on blur and on submit) and again on the server. Postgres `CHECK` constraints repeat the key rules. Errors appear under the field that caused them, and database or network errors become friendly messages, so the page never crashes.

| Field | Rule |
|---|---|
| Title | Required, trimmed, 1 to 150 characters |
| Release year | Required whole number from 1944 to 2030 |
| Actors | Required; comma-separated input is split, trimmed, and de-duplicated; 1 to 30 names |
| Poster URL | Optional; must be a valid `http` or `https` link; a broken image shows a placeholder |
| Franchise | Required, 1 to 60 characters |
| Synopsis | Optional, up to 2000 characters |

## 6. Testing

Run against a production build (`npm run build && npm start`) and the live Supabase project.

| # | Scenario | Expected | Result |
|---|---|---|---|
| 1 | Guest opens `/` | 69 movies with title, actors, and year; no admin controls | Pass |
| 2 | Guest opens a poster | Detail modal without Edit or Delete | Pass |
| 3 | Search "Hugh Jackman"; click "2000s" | 8 films; then only 2000 to 2009 films, Year list narrows, Reset clears all | Pass |
| 4 | Right / Left arrow in the modal; click a cast name | Steps through the filtered list; actor click shows that actor's films | Pass |
| 5 | Member demo login | "Member" badge, "Read only" hint, no admin tools | Pass |
| 6 | Wrong password | Inline "not recognised" message | Pass |
| 7 | Admin submits an empty form, year 1900, blank actors, `ftp://` poster | Field-level errors, nothing saved | Pass |
| 8 | Admin adds a movie with messy actor input | Saved with a cleaned actor list | Pass |
| 9 | Admin edits year to 2031, then 2025 | "2030 or earlier" error; 2025 saves | Pass |
| 10 | Admin deletes a movie (two-step confirm) | Removed from grid and database | Pass |
| 11 | Admin restores the default catalog | Catalog reset to 69 films | Pass |
| 12 | Direct API insert/update/delete as guest and as member | Rejected by RLS (`42501` or 0 rows) | Pass |
| 13 | Member tries to set their own role to admin | Rejected by RLS | Pass |
| 14 | Phone-width screen (390 px) | Mobile menu opens, Escape closes it | Pass |
| 15 | `npx tsc --noEmit`, `npm run lint`, `npm run build` | Zero errors or warnings | Pass |

## 7. Local setup

Requires Node.js 20 or newer, a Supabase project, and a TMDB read access token (for seeding only).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
   SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxx            # seed script only
   TMDB_READ_ACCESS_TOKEN=your-tmdb-read-access-token  # seed script only
   ```
3. In the Supabase dashboard, open **SQL Editor**, run `supabase/schema.sql` (safe to re-run), and under **Authentication > Sign In / Providers > Email** turn **Confirm email** off.
4. Create the demo accounts and load the catalog:
   ```bash
   npm run seed
   ```
5. Start the app at http://localhost:3000:
   ```bash
   npm run dev
   ```

The service role key is used only by `npm run seed`. **Restore Default Catalog** runs as the signed-in admin and does not need it.

## 8. Deploying to Vercel

1. Import the GitHub repository in Vercel (the Next.js preset is detected automatically).
2. Under **Settings > Environment Variables**, add only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then deploy.
3. In Supabase **Authentication > URL Configuration**, set **Site URL** to the Vercel domain and add `https://<your-domain>.vercel.app/**` and `http://localhost:3000/**` to **Redirect URLs**.

## 9. Project structure

```
app/
  actions/auth.ts          Sign in, sign up, demo login, sign out (server actions)
  actions/movies.ts        Add, edit, delete, restore (server actions)
  login/                   Login page and form
  layout.tsx, page.tsx     Root layout and movies list page
  error.tsx, loading.tsx, not-found.tsx
components/
  Navbar.tsx, Footer.tsx                     Site navigation and company footer
  MovieCatalog.tsx                           Catalog state and orchestration
  MovieFilterBar.tsx, MovieDetailModal.tsx   Filters and detail dialog
  MovieFormDrawer.tsx, AdminToolbar.tsx      Admin add/edit drawer and tools
  MovieCard.tsx, PosterImage.tsx             Poster tile and image fallback
lib/
  auth.ts, movies.ts, movieFilters.ts, company.ts
  validation/movieSchema.ts                  Shared Zod schema
  supabase/                                  Server and middleware clients
types/movie.ts               Shared TypeScript types
middleware.ts                Session refresh on every request
supabase/schema.sql          Tables, triggers, functions, RLS policies
scripts/seed-marvel.ts       Demo accounts and catalog seed
data/marvel-default.json     Restorable catalog snapshot
```

## 10. Credits

Movie data and posters are provided by [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB. Marvel titles and artwork belong to their respective owners and are used here for an educational project only.
