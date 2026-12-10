import type { Knex } from 'knex';
import type { MigrationContext } from '../common/database/types';

/**
 * Page paging of the admin tables (ADR 0005): the sorts that would otherwise read and sort a whole
 * large table get an index. Indexes only, so the previous release runs beside them (design §6.1).
 *
 * The other sorts already have one: bookings by `created_at` (`idx_bookings_created_at`) and by
 * reference (`uq_bookings_reference`), payments by `occurredAt` (`idx_payments_occurred_at`),
 * customers by `created_at` (`idx_customers_created_at`) and email (`uq_customers_email_live`),
 * the Activity log (`idx_audit_events_occurred_at`) and the Message log (`idx_messages_created_at`).
 * Movies, people, staff and theaters are small tables. Bookings by the status shown depend on the
 * clock, so no index can serve them.
 */
const INDEXES: [name: string, definition: string, comment: string][] = [
  [
    'idx_bookings_total_amount',
    'CREATE INDEX idx_bookings_total_amount ON bookings (total_amount, id)',
    'The admin Bookings table by total: ORDER BY total_amount, id (either direction) LIMIT n OFFSET m (GET /admin/bookings in page mode, sort=total).',
  ],
  [
    'idx_payments_amount',
    'CREATE INDEX idx_payments_amount ON payments (amount, id)',
    'The Payments table by amount: ORDER BY amount, id (either direction) LIMIT n OFFSET m (GET /admin/payments in page mode, sort=amount).',
  ],
  [
    'idx_customers_full_name',
    'CREATE INDEX idx_customers_full_name ON customers (full_name, id) WHERE deleted_at IS NULL',
    'The admin Customers table by name, live accounts only: WHERE deleted_at IS NULL ORDER BY full_name, id (either direction) LIMIT n OFFSET m (GET /admin/customers in page mode, sort=name).',
  ],
];

export async function up(knex: Knex): Promise<void> {
  for (const [name, definition, comment] of INDEXES) {
    await knex.raw(definition);
    // COMMENT takes no bind parameters, so the literal is quoted here (constant text only, with no
    // `?`, which Knex would read as a binding).
    await knex.raw(`COMMENT ON INDEX ${name} IS '${comment.replace(/'/g, "''")}'`);
  }
}

export async function down(knex: Knex, { schema }: MigrationContext): Promise<void> {
  for (const [name] of [...INDEXES].reverse()) {
    await knex.raw('DROP INDEX IF EXISTS ??.??', [schema, name]);
  }
}
