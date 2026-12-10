import { MIGRATIONS } from '../../../src/common/database/migration-list';
import { createTestApp } from '../../support/test-app';
import type { TestApp } from '../../support/types';

const INDEXES = ['idx_bookings_total_amount', 'idx_customers_full_name', 'idx_payments_amount'];

/** Migration 0310_01 (ADR 0005): the indexes of the admin tables' page-mode sorts. */
describe('admin page sorts migration (integration)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp({ resetData: false });
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('is in the static migration list the deployment runs', () => {
    expect(MIGRATIONS.map((migration) => migration.name)).toContain(
      '0310_01_add_admin_page_sort_indexes',
    );
  });

  it('creates the three indexes with a comment naming the query each serves', async () => {
    const { rows } = await testApp.knex.raw<{
      rows: { indexname: string; indexdef: string; comment: string | null }[];
    }>(
      `SELECT i.indexname, i.indexdef,
              obj_description(format('%I.%I', i.schemaname, i.indexname)::regclass) AS comment
       FROM pg_indexes i
       WHERE i.schemaname = current_schema() AND i.indexname = ANY(?)
       ORDER BY i.indexname`,
      [INDEXES],
    );
    expect(rows.map((row) => row.indexname)).toEqual(INDEXES);
    expect(rows[1]!.indexdef).toContain('WHERE (deleted_at IS NULL)');
    for (const row of rows) {
      expect(row.comment).toMatch(
        /^The .* \(GET \/admin\/(bookings|payments|customers) in page mode, sort=\w+\)\.$/,
      );
    }
  });

  it('serves each sorted page from its index, in both directions', async () => {
    const plans = await testApp.knex.transaction(async (trx) => {
      await trx.raw('SET LOCAL enable_seqscan = off');
      await trx.raw('SET LOCAL enable_sort = off');
      const explain = async (sql: string) => {
        const { rows } = await trx.raw<{ rows: { 'QUERY PLAN': string }[] }>(`EXPLAIN ${sql}`);
        return rows.map((row) => row['QUERY PLAN']).join('\n');
      };
      return {
        total: await explain(
          'SELECT id FROM bookings ORDER BY total_amount DESC, id DESC LIMIT 25 OFFSET 25',
        ),
        amount: await explain('SELECT id FROM payments ORDER BY amount ASC, id ASC LIMIT 25'),
        name: await explain(
          'SELECT id FROM customers WHERE deleted_at IS NULL ORDER BY full_name DESC, id DESC LIMIT 25',
        ),
      };
    });
    expect(plans.total).toContain('idx_bookings_total_amount');
    expect(plans.amount).toContain('idx_payments_amount');
    expect(plans.name).toContain('idx_customers_full_name');
  });
});
