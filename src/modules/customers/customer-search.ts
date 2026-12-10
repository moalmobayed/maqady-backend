import type { SortTerms } from '../../common/pagination/types';
import { cinemaDayBounds } from '../../common/time/time';
import { EGYPT_COUNTRY_CODE, EGYPT_LOCAL_MOBILE_PATTERN } from './customers.constants';
import type {
  AdminCustomerFilter,
  AdminCustomerSort,
  CustomerSearch,
  CustomerSqlCondition,
} from './types';

/**
 * The `ORDER BY` of each page-mode sort of `GET /admin/customers` (ADR 0005), on live rows, each
 * then `id` in the same direction: `createdAt` on `idx_customers_created_at`, `name` on
 * `idx_customers_full_name`, `email` on `uq_customers_email_live`.
 */
export const ADMIN_CUSTOMER_SORT_TERMS: SortTerms<AdminCustomerSort> = {
  createdAt: [{ sql: 'created_at' }],
  name: [{ sql: 'full_name' }],
  email: [{ sql: 'email' }],
};

/**
 * What an admin customer search looks for (PRD A7 "Name, email or phone"): a case-insensitive
 * substring of the name, email or phone. An Egyptian mobile typed locally (`01012345678`) also
 * matches its stored E.164 form (`+201012345678`).
 */
export function customerSearchOf(q: string): CustomerSearch {
  const trimmed = q.trim();
  return {
    pattern: containsPattern(trimmed),
    phonePattern: EGYPT_LOCAL_MOBILE_PATTERN.test(trimmed)
      ? containsPattern(`${EGYPT_COUNTRY_CODE}${trimmed.slice(1)}`)
      : null,
  };
}

/**
 * A `LIKE` pattern matching `text` anywhere: `%`, `_` and the escape character `\` in the text
 * are escaped, so a search for `50%` finds "50%", never everything.
 */
export function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

/**
 * The conditions of `GET /admin/customers`, ANDed by the repository on `customers`, after the
 * live-row condition (`deleted_at IS NULL`). Every value is bound; column names are code
 * constants. The search runs on the trigram indexes of migration 0160_01; `email` is CITEXT, so
 * it is cast to text as its index is.
 */
export function customerListConditions(filter: AdminCustomerFilter): CustomerSqlCondition[] {
  const conditions: CustomerSqlCondition[] = [];
  if (filter.q !== undefined) {
    const search = customerSearchOf(filter.q);
    const phone = search.phonePattern === null ? '' : ' OR phone ILIKE ?';
    conditions.push({
      sql: `(full_name ILIKE ? OR email::text ILIKE ? OR phone ILIKE ?${phone})`,
      bindings: [
        search.pattern,
        search.pattern,
        search.pattern,
        ...(search.phonePattern === null ? [] : [search.phonePattern]),
      ],
    });
  }
  if (filter.status !== undefined) {
    conditions.push({ sql: 'status = ?', bindings: [filter.status] });
  }
  // Sign-up cinema dates (06:00 to 06:00 Cairo time, design §8), idx_customers_created_at.
  if (filter.dateFrom !== undefined) {
    conditions.push({
      sql: 'created_at >= ?',
      bindings: [cinemaDayBounds(filter.dateFrom).startsAt],
    });
  }
  if (filter.dateTo !== undefined) {
    conditions.push({ sql: 'created_at < ?', bindings: [cinemaDayBounds(filter.dateTo).endsAt] });
  }
  return conditions;
}
