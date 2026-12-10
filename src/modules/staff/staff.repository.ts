import { Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { TransactionContext } from '../../common/database/transaction-context';
import { AppError } from '../../common/errors/app-error';
import { isPageNumberRequest } from '../../common/pagination/numbered-page';
import { orderedPage } from '../../common/database/ordered-page';
import type { ListRequest, SortTerms } from '../../common/pagination/types';
import { ADMIN_CREATE_LOCK_KEY } from './staff.constants';
import type {
  NewStaffUserRow,
  StaffListFilter,
  StaffPasswordUpdate,
  StaffPrincipalRow,
  StaffSort,
  StaffUserRow,
  StaffUserUpdate,
} from './types';

const STAFF_COLUMNS = [
  'id',
  'email',
  'full_name',
  'role',
  'status',
  'password_hash',
  'last_sign_in_at',
  'created_at',
  'updated_at',
] as const;

/**
 * The `ORDER BY` of each page-mode sort of `GET /admin/staff` (ADR 0005), then `id` in the same
 * direction. `staff_users` holds one cinema's team, a few dozen rows, so each sorts the filtered
 * rows; `email` reads its unique index.
 */
const STAFF_SORT_TERMS: SortTerms<StaffSort> = {
  createdAt: [{ sql: 'created_at' }],
  name: [{ sql: 'full_name' }],
  email: [{ sql: 'email' }],
  role: [{ sql: 'role' }],
  status: [{ sql: 'status' }],
  lastSignInAt: [{ sql: 'last_sign_in_at', nullable: true }],
};

/** `staff_users` (design §6.2). */
@Injectable()
export class StaffRepository {
  constructor(private readonly db: TransactionContext) {}

  async findById(id: number): Promise<StaffUserRow | undefined> {
    return this.staff().select<StaffUserRow[]>(STAFF_COLUMNS).where({ id }).first();
  }

  /** These members, in id order; unknown ids are absent (U14: note authors, the activity log). */
  async findByIds(ids: readonly number[]): Promise<StaffUserRow[]> {
    if (ids.length === 0) return [];
    return this.staff()
      .select<StaffUserRow[]>(STAFF_COLUMNS)
      .whereIn('id', [...new Set(ids)])
      .orderBy('id');
  }

  /**
   * The member's row, locked until the transaction ends. `FOR NO KEY UPDATE`, not `FOR UPDATE`:
   * the foreign-key checks of rows that point at the member (a refresh inserting the next session
   * row, an audit event naming them as actor) take `FOR KEY SHARE`, which `FOR UPDATE` would block,
   * deadlocking with a revocation that waits on the session row that refresh holds.
   */
  async findByIdForUpdate(id: number): Promise<StaffUserRow | undefined> {
    return this.staff()
      .select<StaffUserRow[]>(STAFF_COLUMNS)
      .where({ id })
      .forNoKeyUpdate()
      .first();
  }

  /** By email, case-insensitively (`CITEXT`). */
  async findByEmail(email: string): Promise<StaffUserRow | undefined> {
    return this.staff().select<StaffUserRow[]>(STAFF_COLUMNS).where({ email }).first();
  }

  /**
   * Locks every active admin row, in id order, until the transaction ends, and returns their ids
   * (the last-admin rule, design §10.1). Every staff change takes this lock first, so concurrent
   * changes queue here and each sees the set as the previous one left it. `FOR NO KEY UPDATE`, so
   * foreign-key checks against these rows are not blocked (see `findByIdForUpdate`).
   */
  async lockActiveAdmins(): Promise<number[]> {
    const rows = await this.staff()
      .select<{ id: number }[]>('id')
      .where({ role: 'admin', status: 'active' })
      .orderBy('id')
      .forNoKeyUpdate();
    return rows.map((row) => row.id);
  }

  async anyActiveAdminExists(): Promise<boolean> {
    const row = await this.staff()
      .select<{ id: number }[]>('id')
      .where({ role: 'admin', status: 'active' })
      .first();
    return row !== undefined;
  }

  /**
   * Cursor mode: up to `limit + 1` members after the cursor, by full name then id. Page mode
   * (ADR 0005): `pageSize` members at the page's offset in the sort's order, then id
   * (`STAFF_SORT_TERMS`).
   */
  async list(filter: StaffListFilter, page: ListRequest<StaffSort>): Promise<StaffUserRow[]> {
    const columns = this.filtered(filter).select<StaffUserRow[]>(STAFF_COLUMNS);
    if (isPageNumberRequest(page)) return orderedPage(columns, page, STAFF_SORT_TERMS, 'id');
    const query = columns
      .orderBy([
        { column: 'full_name', order: 'asc' },
        { column: 'id', order: 'asc' },
      ])
      .limit(page.limit + 1);
    if (page.after) {
      query.whereRaw('(full_name, id) > (?, ?)', [page.after.sortKey, page.after.id]);
    }
    return query;
  }

  async count(filter: StaffListFilter): Promise<number> {
    const row = await this.filtered(filter).count<{ count: number }[]>({ count: 'id' }).first();
    return row?.count ?? 0;
  }

  /** Inserts a member; undefined when the email is taken (no error, so the transaction lives on). */
  async insert(row: NewStaffUserRow): Promise<StaffUserRow | undefined> {
    const [inserted] = await this.staff()
      .insert(row)
      .onConflict('email')
      .ignore()
      .returning<StaffUserRow[]>(STAFF_COLUMNS);
    return inserted;
  }

  async update(id: number, changes: StaffUserUpdate): Promise<StaffUserRow> {
    const [updated] = await this.staff()
      .update(changes)
      .where({ id })
      .returning<StaffUserRow[]>(STAFF_COLUMNS);
    if (!updated) throw new AppError('INTERNAL', 'The staff member to update is gone.');
    return updated;
  }

  /** Sets a member's password and status (a password setup, U2b); the row as it now is. */
  async setPassword(id: number, changes: StaffPasswordUpdate): Promise<StaffUserRow> {
    const [updated] = await this.staff()
      .update(changes)
      .where({ id })
      .returning<StaffUserRow[]>(STAFF_COLUMNS);
    if (!updated) throw new AppError('INTERNAL', 'The staff member to update is gone.');
    return updated;
  }

  /**
   * Records a sign-in of an active member whose password hash is still the one the password was
   * checked against, and returns the row as it now is; undefined when the member is no longer
   * active or their password changed meanwhile. The update waits for a staff change or password
   * setup in flight and re-checks both against its result.
   */
  async recordSignIn(
    id: number,
    checkedPasswordHash: string,
    signedInAt: Date,
  ): Promise<StaffUserRow | undefined> {
    const [row] = await this.staff()
      .update({ last_sign_in_at: signedInAt, updated_at: signedInAt })
      .where({ id, status: 'active', password_hash: checkedPasswordHash })
      .returning<StaffUserRow[]>(STAFF_COLUMNS);
    return row;
  }

  /**
   * The per-request check (design §10.3): the `sid` session and its staff member, by the session's
   * primary key and the member's. Undefined when the session is gone or isn't a staff session.
   */
  async findPrincipalBySession(sessionId: number): Promise<StaffPrincipalRow | undefined> {
    return this.db
      .executor()('sessions as s')
      .join('staff_users as u', 'u.id', 's.staff_user_id')
      .select<StaffPrincipalRow[]>(
        's.staff_user_id',
        's.revoked_at',
        's.expires_at',
        'u.role',
        'u.status',
      )
      .where('s.id', sessionId)
      .first();
  }

  /** Serializes `npm run admin:create` runs until the transaction ends. */
  async takeAdminCreateLock(): Promise<void> {
    await this.db
      .executor()
      .raw('SELECT pg_advisory_xact_lock(hashtext(?))', [ADMIN_CREATE_LOCK_KEY]);
  }

  private staff(): Knex.QueryBuilder {
    return this.db.executor()('staff_users');
  }

  private filtered(filter: StaffListFilter): Knex.QueryBuilder {
    const query = this.staff();
    if (filter.role !== undefined) query.where({ role: filter.role });
    if (filter.status !== undefined) query.where({ status: filter.status });
    return query;
  }
}
