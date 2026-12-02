# IMR Team Tasks

The app already runs end to end. These two tracks are **self-contained UI enhancements** so that every member makes real, meaningful commits for the Version Control criterion (20 marks: "All group members committed at least once").

**Micah Grace Ramos** and **Millie Julianne Padua**: each pick **one** track (talk to each other first so you do not pick the same one).

## Ground rules

- Only edit the files listed in your track. **Do not touch** `app/`, `lib/`, `supabase/`, `scripts/`, `types/`, `middleware.ts`, or `components/MovieFormDrawer.tsx`. Those hold the database, auth, and validation logic.
- Keep the existing **props interfaces** working (you may add optional props, but do not remove or rename existing ones) so the rest of the app keeps compiling.
- Keep the palette: background `#0B0D10`, surfaces `#14181E`, 1px borders, amber and crimson accents. Use the Tailwind tokens already defined in `app/globals.css` (`bg-ink`, `bg-surface`, `border-line`, `text-amber`, `text-crimson`, `text-muted`, ...). No emojis, no purple or blue gradients, no em-dashes in text or comments.
- **Update the header comment** at the top of every file you edit:
  1. Replace `[Teammate Name: Micah Grace Ramos or Millie Julianne Padua]` with **your full name**.
  2. Replace `[Student ID]` with **your student ID**.
  3. Keep the `Date:` line and keep the **4 to 5 sentence Description** that explains the file's inputs, processing, and outputs. If your changes add new behaviour, update the description so it stays accurate.
- Before every commit, run `npx tsc --noEmit` and `npm run build`. Both must finish with zero errors.

## Track 1: Navbar and Footer (`feat/navbar-footer`)

**Files:** `components/Navbar.tsx`, `components/Footer.tsx`

Current state: both work. `Navbar` receives `user: SessionUser | null` and `signOutAction`. `Footer` receives `company: CompanyInfo` and `currentYear: number`.

Suggested enhancements (pick at least two):

1. **Mobile menu** for the navbar: below the `sm` breakpoint, collapse the links and account area into a menu button that toggles a panel (use `useState`, close it on route change with `usePathname`, and support the Escape key).
2. **Role-aware helper text**: when `user.role === "admin"`, show a small "Editing enabled" hint next to the badge; for members show "Read only".
3. **Footer social / quick links column**: add a fourth column with links such as "Catalog" (`/`) and "Sign in" (`/login`), and a "Back to top" button.
4. **Accessibility pass**: a "Skip to content" link as the first focusable element in the navbar that jumps to `<main>`, and visible focus styles on every link.

## Track 2: Movie Detail Modal and Filter Bar (`feat/movie-modal-filters`)

**Files:** `components/MovieDetailModal.tsx`, `components/MovieFilterBar.tsx`

Current state: both work and operate purely on `Movie` / `Movie[]` props. `MovieDetailModal` receives `movie`, `canManage`, `isDeleting`, `onClose`, `onEdit`, `onDelete`. `MovieFilterBar` receives `movies`, `filters`, `resultCount`, `onFiltersChange`.

Suggested enhancements (pick at least two):

1. **Previous / next navigation** inside the modal using the Left and Right arrow keys (add optional `onPrevious` and `onNext` props; the modal must still work if they are not provided).
2. **Focus trap**: keep Tab and Shift+Tab inside the modal while it is open, and return focus to the poster that opened it after closing.
3. **Decade quick filters**: add chip buttons (2000s, 2010s, 2020s) to the filter bar that set the year filter or a new decade range. Keep the logic inside the component and derive the options from the `movies` prop.
4. **Actor chips that filter**: clicking a cast name in the modal could call a new optional `onActorSelect(actorName)` prop. (Ask Hardy to wire it into `MovieCatalog.tsx` after your PR is merged.)

## Exact Git workflow

Run these from the project folder. Replace the branch name with your track's branch.

```bash
# 1. Get the latest main
git checkout main
git pull origin main

# 2. Create your feature branch
git checkout -b feat/navbar-footer          # Track 1
# or
git checkout -b feat/movie-modal-filters    # Track 2

# 3. Install and run locally (ask Hardy for the .env.local values; never commit them)
npm install
npm run dev

# 4. Make a first small commit: update the header comment with your name and ID
git add components/Navbar.tsx components/Footer.tsx
git commit -m "docs(navbar,footer): add author name and student ID to file headers"

# 5. Build your enhancements, committing after each working step
npx tsc --noEmit
npm run build
git add components/Navbar.tsx
git commit -m "feat(navbar): add mobile menu with Escape key support"

# 6. Push the branch and open a pull request into main on GitHub
git push -u origin feat/navbar-footer
```

Then on GitHub: **Pull requests > New pull request**, base `main`, compare your branch. In the description, list what you changed and how you tested it. Ask another member to review, then **Merge** (squash or merge commit both count as your commits).

### Good commit messages

Use the format `type(scope): short summary`, for example:

- `feat(filters): add decade quick filter chips`
- `fix(modal): return focus to the opening poster on close`
- `style(footer): align contact column on small screens`
- `docs(modal): update header description for keyboard navigation`

Avoid messages like "update", "changes", or "final".

## Checklist before opening your PR

- [ ] Header comment shows your full name and student ID, and the Description still has 4 to 5 sentences covering inputs, processing, and outputs.
- [ ] Section comments explain any new code blocks.
- [ ] `npx tsc --noEmit` passes.
- [ ] `npm run build` passes.
- [ ] Tested as guest, member (`user@imr.ca`), and admin (`admin@imr.ca`).
- [ ] No files outside your track were changed (`git status` before committing).
