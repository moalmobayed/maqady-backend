/** The admin `npm run seed` signs in as; the frontend developer can sign in with it too. */
export const SEED_ADMIN_EMAIL = 'seed-admin@maqady.local';
export const SEED_ADMIN_NAME = 'Seed Admin';

/** Overrides the seed admin's password; it must meet the password policy. */
export const SEED_ADMIN_PASSWORD_VARIABLE = 'SEED_ADMIN_PASSWORD';

/** `npm run seed:remote`: the deployed API's base URL, ending in `/api/v1`. */
export const SEED_API_URL_VARIABLE = 'SEED_API_URL';

/** `npm run seed:remote`: an admin that already exists on that deployment. */
export const SEED_REMOTE_ADMIN_EMAIL_VARIABLE = 'SEED_ADMIN_EMAIL';

/** The development-only default, documented in the README; the seed refuses production. */
export const DEFAULT_SEED_ADMIN_PASSWORD = 'Maqady-seed-2026';

/** The loopback hosts a seeded database may be on (besides a socket or a single-label host). */
export const LOCAL_DATABASE_HOSTS: readonly string[] = ['localhost', '127.0.0.1', '[::1]', '::1'];

/** Placeholder image sizes: each at or above its kind's minimum (design §9). */
export const SEED_IMAGE_SIZES = {
  poster: { width: 800, height: 1200 },
  backdrop: { width: 1920, height: 1080 },
  still: { width: 1920, height: 1080 },
  person: { width: 800, height: 800 },
  gallery: { width: 1600, height: 1067 },
} as const;

/** The seed's theater prices per zone, in piastres (EGP 150, 190, 230). */
export const SEED_PRICES = {
  front: { amount: 15000, currency: 'EGP' },
  middle: { amount: 19000, currency: 'EGP' },
  back: { amount: 23000, currency: 'EGP' },
} as const;

/** The admin lists the seed reads to find what exists, one page of the maximum size. */
export const SEED_LIST_LIMIT = 100;

/** The hall the seed adds to each theater it publishes (the standard 12 × 16 layout). */
export const SEED_HALL_NAME = 'Hall 1';

/** How long one picture download of a real dataset may take. */
export const SEED_IMAGE_TIMEOUT_MS = 60_000;

/**
 * How often a picture download is tried when the host answers `429` or `5xx` (Wikimedia
 * rate-limits bursts of thumbnail requests from one address), and how long to wait between
 * tries: the longer of the response's `Retry-After` and `SEED_IMAGE_RETRY_MS` times the attempt,
 * capped at `SEED_IMAGE_MAX_RETRY_WAIT_MS`.
 */
export const SEED_IMAGE_ATTEMPTS = 6;
export const SEED_IMAGE_RETRY_MS = 5_000;
export const SEED_IMAGE_MAX_RETRY_WAIT_MS = 30_000;

/** Sent with picture downloads; some image hosts refuse requests without a browser-like agent. */
export const SEED_IMAGE_USER_AGENT = 'Mozilla/5.0 (compatible; MaqadySeed/1.0)';

/** Picks the dataset `npm run seed` and `npm run seed:remote` load (`SEED_DATASETS`). */
export const SEED_DATASET_VARIABLE = 'SEED_DATASET';

/**
 * Facilities #29 added (`prayer_room`, migration `0290_21`). A theater seeded before them, whose
 * facilities are exactly the dataset's without these, gets the dataset's list on the next run.
 */
export const SEED_BACKFILL_FACILITIES: readonly string[] = ['prayer_room'];

/** The seed schedules showtimes on today's cinema date and the 6 after. */
export const SEED_SHOWTIME_DAYS = 7;

/**
 * The `sales` step sells at most this many of each theater's showtimes today, spread over the day,
 * each to a share between these percentages. A staff member has one counter hold at a time, so
 * sales go one after another; the cap keeps a remote run within minutes.
 */
export const SEED_SALES_SHOWTIMES_PER_THEATER = 8;
export const SEED_SALES_PERCENT = { min: 40, max: 85 } as const;

/** One sale in this many is paid on the card terminal; the others in cash. */
export const SEED_CARD_TERMINAL_EVERY = 3;

/** A rate-limited (`429`) seed call is retried this many times, waiting this long at least. */
export const SEED_RATE_LIMIT_ATTEMPTS = 8;
export const SEED_RATE_LIMIT_WAIT_MS = 5_000;
