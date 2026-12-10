/** Lists return 20 items unless asked otherwise, and never more than 100 (design §11). */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** A cursor is short; anything longer is refused before decoding. */
export const MAX_CURSOR_LENGTH = 512;

export const INVALID_CURSOR_MESSAGE = 'cursor is not valid; pass nextCursor from the previous page';

/**
 * Page mode (ADR 0005, admin tables only): 25 rows unless asked otherwise, never more than
 * `MAX_PAGE_SIZE`, newest first unless asked otherwise. `MAX_PAGE_NUMBER` keeps `OFFSET` a safe
 * integer; a page past the last one simply has no items.
 */
export const DEFAULT_PAGE_NUMBER_SIZE = 25;
export const DEFAULT_SORT_ORDER = 'desc';
export const MAX_PAGE_NUMBER = 1_000_000;
