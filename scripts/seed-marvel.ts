/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This command line script prepares a fresh Supabase project for
 * grading by creating the two demo accounts and loading the default Marvel
 * catalog. Its inputs are the Supabase URL, the Supabase secret key, and the
 * TMDB read access token from .env.local, plus the curated list of theatrical
 * Marvel titles defined below. It processes that input by recreating the admin
 * and standard user accounts through the Supabase Admin API, assigning the admin
 * role, and looking up each title on TMDB to collect its poster, release year,
 * top billed cast, and overview. The outputs are the data/marvel-default.json
 * snapshot used by the "Restore Default Catalog" button and an upsert of every
 * movie into public.movies, with a progress log printed to the terminal.
 */

import { config as loadEnv } from "dotenv";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { validateMovieInput } from "../lib/validation/movieSchema";
import type { MovieSeedRecord, UserRole } from "../types/movie";

loadEnv({ path: ".env.local" });

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const SUPABASE_URL = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
// The service role (secret) key may be stored under either name.
const SUPABASE_SECRET_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
const TMDB_READ_ACCESS_TOKEN = requireEnv("TMDB_READ_ACCESS_TOKEN");

const TMDB_API_BASE = "https://api.themoviedb.org/3";
const TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w500";
const ACTORS_PER_MOVIE = 6;
const SNAPSHOT_PATH = path.join(process.cwd(), "data", "marvel-default.json");

interface DemoAccount {
  email: string;
  password: string;
  role: UserRole;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: "admin@imr.ca", password: "Admin1234!", role: "admin" },
  { email: "user@imr.ca", password: "User1234!", role: "user" },
];

interface CatalogEntry {
  title: string;
  year: number;
  franchise: string;
}

// Curated theatrical releases. The year narrows the TMDB search so remakes and
// same-named films resolve to the correct record.
const MARVEL_CATALOG: CatalogEntry[] = [
  // Legacy Marvel
  { title: "Blade", year: 1998, franchise: "Blade" },
  { title: "Blade II", year: 2002, franchise: "Blade" },
  { title: "Blade: Trinity", year: 2004, franchise: "Blade" },
  { title: "Hulk", year: 2003, franchise: "Legacy Marvel" },
  { title: "Daredevil", year: 2003, franchise: "Legacy Marvel" },
  { title: "Ghost Rider", year: 2007, franchise: "Legacy Marvel" },
  { title: "Fantastic Four", year: 2005, franchise: "Fantastic Four" },
  { title: "Fantastic Four: Rise of the Silver Surfer", year: 2007, franchise: "Fantastic Four" },
  // X-Men and Deadpool
  { title: "X-Men", year: 2000, franchise: "X-Men" },
  { title: "X2", year: 2003, franchise: "X-Men" },
  { title: "X-Men: The Last Stand", year: 2006, franchise: "X-Men" },
  { title: "X-Men Origins: Wolverine", year: 2009, franchise: "X-Men" },
  { title: "X-Men: First Class", year: 2011, franchise: "X-Men" },
  { title: "The Wolverine", year: 2013, franchise: "X-Men" },
  { title: "X-Men: Days of Future Past", year: 2014, franchise: "X-Men" },
  { title: "Deadpool", year: 2016, franchise: "X-Men" },
  { title: "X-Men: Apocalypse", year: 2016, franchise: "X-Men" },
  { title: "Logan", year: 2017, franchise: "X-Men" },
  { title: "Deadpool 2", year: 2018, franchise: "X-Men" },
  { title: "Dark Phoenix", year: 2019, franchise: "X-Men" },
  // Sony Spider-Man, Spider-Verse, and Venom
  { title: "Spider-Man", year: 2002, franchise: "Sony Spider-Man" },
  { title: "Spider-Man 2", year: 2004, franchise: "Sony Spider-Man" },
  { title: "Spider-Man 3", year: 2007, franchise: "Sony Spider-Man" },
  { title: "The Amazing Spider-Man", year: 2012, franchise: "Sony Spider-Man" },
  { title: "The Amazing Spider-Man 2", year: 2014, franchise: "Sony Spider-Man" },
  { title: "Spider-Man: Into the Spider-Verse", year: 2018, franchise: "Spider-Verse" },
  { title: "Spider-Man: Across the Spider-Verse", year: 2023, franchise: "Spider-Verse" },
  { title: "Venom", year: 2018, franchise: "Venom" },
  { title: "Venom: Let There Be Carnage", year: 2021, franchise: "Venom" },
  { title: "Venom: The Last Dance", year: 2024, franchise: "Venom" },
  // Marvel Cinematic Universe
  { title: "Iron Man", year: 2008, franchise: "Marvel Cinematic Universe" },
  { title: "The Incredible Hulk", year: 2008, franchise: "Marvel Cinematic Universe" },
  { title: "Iron Man 2", year: 2010, franchise: "Marvel Cinematic Universe" },
  { title: "Thor", year: 2011, franchise: "Marvel Cinematic Universe" },
  { title: "Captain America: The First Avenger", year: 2011, franchise: "Marvel Cinematic Universe" },
  { title: "The Avengers", year: 2012, franchise: "Marvel Cinematic Universe" },
  { title: "Iron Man 3", year: 2013, franchise: "Marvel Cinematic Universe" },
  { title: "Thor: The Dark World", year: 2013, franchise: "Marvel Cinematic Universe" },
  { title: "Captain America: The Winter Soldier", year: 2014, franchise: "Marvel Cinematic Universe" },
  { title: "Guardians of the Galaxy", year: 2014, franchise: "Marvel Cinematic Universe" },
  { title: "Avengers: Age of Ultron", year: 2015, franchise: "Marvel Cinematic Universe" },
  { title: "Ant-Man", year: 2015, franchise: "Marvel Cinematic Universe" },
  { title: "Captain America: Civil War", year: 2016, franchise: "Marvel Cinematic Universe" },
  { title: "Doctor Strange", year: 2016, franchise: "Marvel Cinematic Universe" },
  { title: "Guardians of the Galaxy Vol. 2", year: 2017, franchise: "Marvel Cinematic Universe" },
  { title: "Spider-Man: Homecoming", year: 2017, franchise: "Marvel Cinematic Universe" },
  { title: "Thor: Ragnarok", year: 2017, franchise: "Marvel Cinematic Universe" },
  { title: "Black Panther", year: 2018, franchise: "Marvel Cinematic Universe" },
  { title: "Avengers: Infinity War", year: 2018, franchise: "Marvel Cinematic Universe" },
  { title: "Ant-Man and the Wasp", year: 2018, franchise: "Marvel Cinematic Universe" },
  { title: "Captain Marvel", year: 2019, franchise: "Marvel Cinematic Universe" },
  { title: "Avengers: Endgame", year: 2019, franchise: "Marvel Cinematic Universe" },
  { title: "Spider-Man: Far From Home", year: 2019, franchise: "Marvel Cinematic Universe" },
  { title: "Black Widow", year: 2021, franchise: "Marvel Cinematic Universe" },
  { title: "Shang-Chi and the Legend of the Ten Rings", year: 2021, franchise: "Marvel Cinematic Universe" },
  { title: "Eternals", year: 2021, franchise: "Marvel Cinematic Universe" },
  { title: "Spider-Man: No Way Home", year: 2021, franchise: "Marvel Cinematic Universe" },
  { title: "Doctor Strange in the Multiverse of Madness", year: 2022, franchise: "Marvel Cinematic Universe" },
  { title: "Thor: Love and Thunder", year: 2022, franchise: "Marvel Cinematic Universe" },
  { title: "Black Panther: Wakanda Forever", year: 2022, franchise: "Marvel Cinematic Universe" },
  { title: "Ant-Man and the Wasp: Quantumania", year: 2023, franchise: "Marvel Cinematic Universe" },
  { title: "Guardians of the Galaxy Vol. 3", year: 2023, franchise: "Marvel Cinematic Universe" },
  { title: "The Marvels", year: 2023, franchise: "Marvel Cinematic Universe" },
  { title: "Deadpool & Wolverine", year: 2024, franchise: "Marvel Cinematic Universe" },
  { title: "Captain America: Brave New World", year: 2025, franchise: "Marvel Cinematic Universe" },
  { title: "Thunderbolts*", year: 2025, franchise: "Marvel Cinematic Universe" },
  { title: "The Fantastic Four: First Steps", year: 2025, franchise: "Marvel Cinematic Universe" },
  { title: "Spider-Man: Brand New Day", year: 2026, franchise: "Marvel Cinematic Universe" },
  { title: "Avengers: Doomsday", year: 2026, franchise: "Marvel Cinematic Universe" },
];

// ---------------------------------------------------------------------------
// TMDB response shapes (only the fields this script reads)
// ---------------------------------------------------------------------------
interface TmdbSearchResult {
  id: number;
  title: string;
  release_date?: string;
  popularity?: number;
}

interface TmdbMovieDetails {
  id: number;
  title: string;
  release_date?: string;
  overview?: string;
  poster_path?: string | null;
  credits?: { cast?: Array<{ name: string; order: number }> };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function requireEnv(...variableNames: string[]): string {
  for (const variableName of variableNames) {
    const value = process.env[variableName];
    if (value) return value;
  }
  throw new Error(`Missing ${variableNames.join(" or ")}. Add it to .env.local before running the seed.`);
}

async function tmdbGet<TResponse>(endpoint: string, params: Record<string, string> = {}): Promise<TResponse> {
  const requestUrl = new URL(`${TMDB_API_BASE}${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    requestUrl.searchParams.set(key, value);
  }
  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${TMDB_READ_ACCESS_TOKEN}`, Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`TMDB ${endpoint} failed with status ${response.status}`);
  }
  return (await response.json()) as TResponse;
}

/** Replaces long dashes and collapses whitespace so stored text stays plain. */
function sanitizeText(text: string): string {
  return text
    .replace(/\s*[\u2013\u2014]\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lowercases and strips punctuation so "Thunderbolts*" matches "Thunderbolts". */
function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Finds the best TMDB match for a catalog entry, preferring exact title and year. */
async function findTmdbMovie(entry: CatalogEntry): Promise<TmdbSearchResult> {
  const searchAttempts: Record<string, string>[] = [
    { query: entry.title, primary_release_year: String(entry.year) },
    { query: entry.title, year: String(entry.year) },
    { query: entry.title },
  ];

  for (const params of searchAttempts) {
    const searchResponse = await tmdbGet<{ results: TmdbSearchResult[] }>("/search/movie", {
      include_adult: "false",
      language: "en-US",
      ...params,
    });
    const candidates = searchResponse.results ?? [];
    const wantedTitle = normalizeTitle(entry.title);
    const exactMatch = candidates.find(
      (candidate) =>
        normalizeTitle(candidate.title) === wantedTitle &&
        candidate.release_date?.startsWith(String(entry.year)),
    );
    const sameYearMatch = candidates.find((candidate) => candidate.release_date?.startsWith(String(entry.year)));
    const chosen = exactMatch ?? sameYearMatch;
    if (chosen) return chosen;
  }
  throw new Error(`No TMDB match for "${entry.title}" (${entry.year})`);
}

/** Fetches details and credits, then shapes them into a validated seed record. */
async function buildSeedRecord(entry: CatalogEntry): Promise<MovieSeedRecord> {
  const match = await findTmdbMovie(entry);
  const details = await tmdbGet<TmdbMovieDetails>(`/movie/${match.id}`, {
    append_to_response: "credits",
    language: "en-US",
  });

  const topBilledActors = (details.credits?.cast ?? [])
    .slice()
    .sort((first, second) => first.order - second.order)
    .map((castMember) => sanitizeText(castMember.name))
    .filter((name) => name.length > 0)
    .slice(0, ACTORS_PER_MOVIE);

  const releaseYear = details.release_date ? Number(details.release_date.slice(0, 4)) : entry.year;

  const candidate = {
    title: entry.title,
    actors: topBilledActors.length > 0 ? topBilledActors : ["Cast to be announced"],
    release_year: Number.isInteger(releaseYear) && releaseYear > 0 ? releaseYear : entry.year,
    franchise: entry.franchise,
    poster_url: details.poster_path ? `${TMDB_POSTER_BASE}${details.poster_path}` : null,
    synopsis: sanitizeText(details.overview ?? "").slice(0, 2000),
  };

  // The same Zod schema the web form uses guards the seed data too.
  const validation = validateMovieInput(candidate);
  if (!validation.success) {
    throw new Error(`Seed record for "${entry.title}" failed validation: ${JSON.stringify(validation.fieldErrors)}`);
  }
  return { tmdb_id: details.id, ...validation.data };
}

// ---------------------------------------------------------------------------
// Step 1: demo accounts
// ---------------------------------------------------------------------------
async function findUserIdByEmail(adminClient: SupabaseClient, email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const existingUser = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (existingUser) return existingUser.id;
    if (data.users.length < 200) break;
  }
  return null;
}

async function recreateDemoAccounts(adminClient: SupabaseClient): Promise<void> {
  for (const account of DEMO_ACCOUNTS) {
    const existingUserId = await findUserIdByEmail(adminClient, account.email);
    if (existingUserId) {
      const { error: deleteError } = await adminClient.auth.admin.deleteUser(existingUserId);
      if (deleteError) throw deleteError;
      console.log(`  removed previous ${account.email}`);
    }

    const { data, error } = await adminClient.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
    });
    if (error || !data.user) throw error ?? new Error(`Could not create ${account.email}`);

    // The on_auth_user_created trigger inserts the profile; upsert keeps this
    // step safe even if the trigger was missing when the user was created.
    const { error: profileError } = await adminClient
      .from("profiles")
      .upsert({ id: data.user.id, email: account.email, role: account.role }, { onConflict: "id" });
    if (profileError) throw profileError;

    console.log(`  created ${account.email} with role "${account.role}"`);
  }
}

// ---------------------------------------------------------------------------
// Step 2 and 3: fetch catalog, write snapshot, upsert movies
// ---------------------------------------------------------------------------
async function fetchCatalog(): Promise<MovieSeedRecord[]> {
  const records: MovieSeedRecord[] = [];
  for (const entry of MARVEL_CATALOG) {
    const record = await buildSeedRecord(entry);
    records.push(record);
    console.log(`  ${String(records.length).padStart(2, "0")}. ${record.title} (${record.release_year})`);
  }
  return records.sort((first, second) => first.release_year - second.release_year || first.title.localeCompare(second.title));
}

async function main(): Promise<void> {
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log("Step 1/3: recreating demo accounts");
  await recreateDemoAccounts(adminClient);

  console.log(`Step 2/3: fetching ${MARVEL_CATALOG.length} movies from TMDB`);
  const catalog = await fetchCatalog();
  await mkdir(path.dirname(SNAPSHOT_PATH), { recursive: true });
  await writeFile(SNAPSHOT_PATH, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
  console.log(`  wrote ${catalog.length} records to data/marvel-default.json`);

  console.log("Step 3/3: upserting movies into public.movies");
  const { error: upsertError } = await adminClient.from("movies").upsert(catalog, { onConflict: "tmdb_id" });
  if (upsertError) throw upsertError;

  const { count, error: countError } = await adminClient.from("movies").select("id", { count: "exact", head: true });
  if (countError) throw countError;
  console.log(`Done. public.movies now holds ${count ?? 0} movies.`);
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
