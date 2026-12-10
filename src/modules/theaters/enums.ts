/**
 * A theater's status (design §9, PRD "Theaters and movies"). Mirrored by `chk_theaters_status`.
 *
 * - `draft`: being set up, hidden from customers; the only status that can be deleted.
 * - `active`: on the site and selling.
 * - `sales_paused`: hidden from customers; existing tickets stay valid.
 */
export const THEATER_STATUSES = ['draft', 'active', 'sales_paused'] as const;

/**
 * Facilities a theater can list (PRD A4), in display order. Mirrored by
 * `chk_theater_facilities_facility` and the home-page contract's `Facility`. `prayer_room` was
 * added by #29 (migration `0290_21`), appended so the earlier order stays.
 */
export const FACILITIES = [
  'wheelchair_access',
  'free_parking',
  'valet_parking',
  'street_parking',
  'cafe_bar',
  'food_court',
  'kids_room',
  'prayer_room',
] as const;

/** What an uploaded theater photo becomes: the cover, or one more gallery photo. */
export const PHOTO_USAGES = ['cover', 'gallery'] as const;

/** Where a cinema date's hours come from: a special date, the weekly hours, or nowhere. */
export const HOURS_SOURCES = ['special', 'weekly', 'none'] as const;

/**
 * What the admin Theaters table sorts by in page mode (ADR 0005): when the theater was added, its
 * name, its city, its status.
 */
export const THEATER_SORTS = ['createdAt', 'name', 'city', 'status'] as const;
