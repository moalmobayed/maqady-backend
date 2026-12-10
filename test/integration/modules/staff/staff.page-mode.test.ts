import type { Response } from 'supertest';
import { TestClock } from '../../../support/clock';
import { createStaffMember, staffSession } from '../../../support/staff-auth';
import { createTestApp } from '../../../support/test-app';
import type { StaffSession, TestApp } from '../../../support/types';

jest.setTimeout(60_000);

const STAFF = '/api/v1/admin/staff';

interface Member {
  id: number;
  fullName: string;
  email: string;
}

function expectError(response: Response, status: number, code: string): void {
  expect({ status: response.status, code: response.body?.error?.code }).toEqual({ status, code });
}

const ids = (response: Response): number[] =>
  (response.body.items as Member[]).map((item) => item.id);

/** Page paging of `GET /admin/staff` (ADR 0005), beside the unchanged cursor mode. */
describe('Staff list, page mode (integration)', () => {
  let testApp: TestApp;
  let admin: StaffSession;
  const clock = new TestClock(new Date('2026-10-10T10:00:00+03:00'));
  /** Every member, as stored: id, name and creation time. */
  let members: { id: number; full_name: string; created_at: Date }[];

  beforeAll(async () => {
    testApp = await createTestApp({ clock });
    await testApp.knex.raw(
      'TRUNCATE TABLE one_time_tokens, sessions, audit_events, idempotency_keys, staff_users RESTART IDENTITY CASCADE',
    );
    admin = await staffSession(testApp, 'admin', { fullName: 'Zeina Admin' });
    // Two members with the same name, so a name sort needs the id tie-break.
    for (const fullName of ['Badr Hassan', 'Amal Samir', 'Badr Hassan', 'Dina Fawzy']) {
      clock.advance({ minutes: 1 });
      await createStaffMember(testApp, { role: 'box_office', fullName });
    }
    const gone = await createStaffMember(testApp, { role: 'box_office', fullName: 'Omar Gone' });
    await testApp.knex('staff_users').update({ status: 'deactivated' }).where({ id: gone.id });
    members = await testApp
      .knex('staff_users')
      .select<typeof members>('id', 'full_name', 'created_at')
      .orderBy('id');
    expect(members).toHaveLength(6);
  });

  afterAll(async () => {
    await testApp.close();
  });

  const list = (query: Record<string, string | number>) =>
    testApp.http().get(STAFF).query(query).set('Authorization', admin.authorization);

  const byName = (order: 'asc' | 'desc'): number[] => {
    const sign = order === 'asc' ? 1 : -1;
    return [...members]
      .sort((a, b) =>
        a.full_name === b.full_name
          ? (a.id - b.id) * sign
          : (a.full_name < b.full_name ? -1 : 1) * sign,
      )
      .map((member) => member.id);
  };

  it('answers page 1 and page 2 with total and totalPages, newest first by default', async () => {
    const newestFirst = [...members].sort((a, b) => b.id - a.id).map((member) => member.id);
    const first = await list({ page: 1, pageSize: 4 });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ page: 1, pageSize: 4, total: 6, totalPages: 2 });
    expect(first.body.nextCursor).toBeNull();
    expect(ids(first)).toEqual(newestFirst.slice(0, 4));

    const second = await list({ page: 2, pageSize: 4 });
    expect(second.body).toMatchObject({ page: 2, pageSize: 4, total: 6, totalPages: 2 });
    expect(ids(second)).toEqual(newestFirst.slice(4));
  });

  it('sorts by name ascending and descending, ties broken by id', async () => {
    for (const order of ['asc', 'desc'] as const) {
      const response = await list({ page: 1, pageSize: 10, sort: 'name', order });
      expect(response.status).toBe(200);
      expect(ids(response)).toEqual(byName(order));
    }
  });

  it('pages a sorted list with the filters applied to total', async () => {
    const response = await list({
      page: 2,
      pageSize: 2,
      sort: 'name',
      order: 'asc',
      status: 'active',
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    const activeByName = byName('asc').filter(
      (id) => id !== members.find((member) => member.full_name === 'Omar Gone')!.id,
    );
    expect(ids(response)).toEqual(activeByName.slice(2, 4));
  });

  it('answers a page past the end with no items and the real total', async () => {
    const response = await list({ page: 5, pageSize: 4 });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      items: [],
      page: 5,
      pageSize: 4,
      total: 6,
      totalPages: 2,
    });
  });

  it('refuses page with cursor, and sort without page', async () => {
    const cursor = (await list({ limit: 1 })).body.nextCursor as string;
    expectError(await list({ page: 1, cursor }), 400, 'VALIDATION_FAILED');
    expectError(await list({ sort: 'name' }), 400, 'VALIDATION_FAILED');
    expectError(await list({ page: 1, sort: 'password' }), 400, 'VALIDATION_FAILED');
  });

  it('keeps cursor mode unchanged: by name, no page fields', async () => {
    const response = await list({ limit: 10 });
    expect(response.status).toBe(200);
    expect(Object.keys(response.body).sort()).toEqual(['items', 'nextCursor', 'total']);
    expect(ids(response)).toEqual(byName('asc'));
  });
});
