import type { HallFormat, HallLayoutInput, HallStatus } from './types';

/**
 * Row letters, front to back: A to P without I (PRD "Halls and seat maps" 1). Index 0 is the row
 * nearest the screen. Mirrored by `chk_hall_rows_row_label`.
 */
export const ROW_LABELS = 'ABCDEFGHJKLMNOP';

/** Grid limits (PRD "Halls and seat maps" 1), mirrored by the CHECKs of migration `0060_01`. */
export const MIN_ROWS = 4;
export const MAX_ROWS = ROW_LABELS.length;
export const MIN_SEATS_PER_ROW = 8;
export const MAX_SEATS_PER_ROW = 20;

/** Aisles fall after this many seats from each end of a row (PRD "Halls and seat maps" 3). */
export const AISLE_OFFSET = 4;

/** At most one mark per cell of the largest grid. */
export const MAX_SEAT_MARKS = MAX_ROWS * MAX_SEATS_PER_ROW;

/** Hall names: 1 to 40 characters after trimming (`chk_halls_name`). */
export const HALL_NAME_LIMITS = { min: 1, max: 40 } as const;

/** A new hall's format when the admin sends none, and every hall's before #29. */
export const DEFAULT_HALL_FORMAT: HallFormat = 'standard';

/**
 * A screen side in metres (#29 P4): 1 m to 50 m with at most 2 decimals, stored as whole
 * centimetres, so `chk_halls_screen_width_cm` and `chk_halls_screen_height_cm` hold 100 to 5000.
 */
export const SCREEN_METERS_LIMITS = { min: 1, max: 50 } as const;
export const SCREEN_METERS_DECIMALS = 2;

/**
 * A new hall's layout (PRD A4 "New halls start as a standard 12 × 16 layout"): rows A–C front,
 * D–H middle, J–M back, no marks, 192 seats.
 */
export const DEFAULT_LAYOUT: HallLayoutInput = {
  rowCount: 12,
  seatsPerRow: 16,
  rowZones: [
    'front',
    'front',
    'front',
    'middle',
    'middle',
    'middle',
    'middle',
    'middle',
    'back',
    'back',
    'back',
    'back',
  ],
  seatMarks: [],
};

/** The status changes `PATCH /admin/halls/{id}` allows (spec "Decisions"); `retired` is final. */
export const HALL_STATUS_TRANSITIONS: Readonly<Record<HallStatus, readonly HallStatus[]>> = {
  draft: ['active', 'retired'],
  active: ['retired'],
  retired: ['active'],
};

/** The audit action of each allowed status change. */
export const HALL_STATUS_ACTIONS: Readonly<Record<string, string>> = {
  'draft>active': 'hall.activated',
  'draft>retired': 'hall.retired',
  'active>retired': 'hall.retired',
  'retired>active': 'hall.activated',
};

/** `HALL_IN_USE` lists at most this many blocking showtimes, the soonest first. */
export const MAX_BLOCKING_SHOWTIMES = 20;

/** The publish requirement this unit registers with `TheaterLifecycleRegistry` (design §9). */
export const ACTIVE_HALL_REQUIREMENT = 'active_hall';

/** The halls a theater's capacity counts on the admin theater list: every one not retired. */
export const IN_USE_HALL_STATUSES: readonly HallStatus[] = ['draft', 'active'];
