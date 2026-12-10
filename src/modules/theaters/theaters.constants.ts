import type { TheaterStatus } from './types';

/** At most this many phones per theater (Main line, Box office, WhatsApp, …). */
export const MAX_PHONES = 10;

/** At most this many gallery photos per theater, to bound free-tier storage (spec Q5). */
export const MAX_GALLERY_PHOTOS = 20;

/** E.164: `+`, a country code and the number, 8 to 16 characters in all. */
export const PHONE_NUMBER_PATTERN = /^\+[1-9][0-9]{6,14}$/;

/**
 * An Egyptian postal code: 5 digits (#29, `chk_theaters_postal_code` of migration `0290_22`),
 * such as `11211`.
 */
export const POSTAL_CODE_PATTERN = /^[0-9]{5}$/;

export const POSTAL_CODE_MESSAGE = 'postalCode must be 5 digits, such as 11211';

export const WHATSAPP_MESSAGE = 'whatsapp must be in E.164 format, such as +201001234567';

/**
 * What `chk_theaters_email` (migration `0055_01`) stores: no space and exactly one `@`. `IsEmail`
 * alone also accepts a quoted local part such as `"front desk"@example.com`, which the CHECK
 * refuses, so the request DTOs apply both.
 */
export const STORED_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

/** Coordinates are `NUMERIC(9, 6)`: at most this many decimals. */
export const COORDINATE_DECIMALS = 6;

/** `nextOpensAt` looks this many cinema dates past the current one (home-page contract). */
export const OPEN_STATE_LOOKAHEAD_DAYS = 7;

/** `TheaterHoursService.hoursFor()` answers at most this many cinema dates per call. */
export const MAX_HOURS_RANGE_DAYS = 31;

/** Opening may be 06:00 (the start of the cinema day) at the earliest. */
export const MIN_OPENS_MINUTE = 360;

/** Opening is before midnight: an opening after midnight belongs to the next cinema date. */
export const MAX_OPENS_MINUTE = 1439;

/** A `closes` time at or before 06:00 is on the next calendar day. */
export const NEXT_DAY_CLOSING_LIMIT_MINUTE = 360;

/** The status changes `PATCH /admin/theaters/{id}` allows (spec "Decisions"). */
export const STATUS_TRANSITIONS: Readonly<Record<TheaterStatus, readonly TheaterStatus[]>> = {
  draft: ['active'],
  active: ['sales_paused'],
  sales_paused: ['active'],
};

/** The audit action of each allowed status change. */
export const STATUS_CHANGE_ACTIONS: Readonly<Record<string, string>> = {
  'draft>active': 'theater.published',
  'active>sales_paused': 'theater.sales_paused',
  'sales_paused>active': 'theater.sales_resumed',
};

/** The built-in publish requirements, always checked first (spec "Decisions"). */
export const BUILT_IN_PUBLISH_REQUIREMENTS = ['prices', 'hours'] as const;

/** Why a theater cannot be deleted, besides the registered deletion blockers. */
export const NOT_DRAFT_REASON = 'not_draft';

/** Text field limits, shared by the request DTOs and the CHECKs of migration `0055_01`. */
export const TEXT_LIMITS = {
  name: { min: 2, max: 100 },
  address: { min: 1, max: 200 },
  district: { min: 1, max: 80 },
  city: { min: 1, max: 80 },
  transitInfo: { min: 1, max: 500 },
  parkingInfo: { min: 1, max: 500 },
  email: { min: 3, max: 320 },
  phoneLabel: { min: 1, max: 40 },
  specialDateLabel: { min: 1, max: 80 },
  photoCaption: { min: 1, max: 120 },
} as const;

/**
 * The statuses customers can see a theater in: `active` (selling) and `sales_paused` (listed,
 * not selling). A draft is never public.
 */
export const PUBLISHED_THEATER_STATUSES: readonly TheaterStatus[] = ['active', 'sales_paused'];

/** The admin Theaters table's page-mode sort when none is sent (ADR 0005): newest first. */
export const DEFAULT_THEATER_SORT = 'createdAt';
