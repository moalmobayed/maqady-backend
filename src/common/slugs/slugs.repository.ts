import { Injectable } from '@nestjs/common';
import { TransactionContext } from '../database/transaction-context';
import { SLUG_TABLES } from './slugs.constants';
import type { SlugKind } from './types';

/**
 * The `slug` column of movies, people and theaters and their old-slug tables
 * (`*_slug_aliases`, migration 0300_01).
 */
@Injectable()
export class SlugsRepository {
  constructor(private readonly db: TransactionContext) {}

  /**
   * Serialises slug picking per kind until the transaction ends, so two writers never pick the
   * same free slug.
   */
  async lockKind(kind: SlugKind): Promise<void> {
    await this.db.executor().raw('SELECT pg_advisory_xact_lock(hashtext(?))', [`slugs:${kind}`]);
  }

  /**
   * The slugs `base` and `base-<n>` held by another row of the kind, now or before (an old slug
   * of another row stays reserved, so its links keep working). Index paths: `uq_<table>_slug`
   * and `uq_<alias table>_slug`, as prefix ranges.
   */
  async takenLike(kind: SlugKind, base: string, ownerId: number | null): Promise<Set<string>> {
    const { table, aliasTable, ownerColumn } = SLUG_TABLES[kind];
    const executor = this.db.executor();
    const pattern = `${escapeLike(base)}-%`;
    const current = executor(table)
      .select<{ slug: string }[]>('slug')
      .whereRaw('(slug = ? OR slug LIKE ?)', [base, pattern]);
    const old = executor(aliasTable)
      .select<{ slug: string }[]>('slug')
      .whereRaw('(slug = ? OR slug LIKE ?)', [base, pattern]);
    if (ownerId !== null) {
      current.whereNot('id', ownerId);
      old.whereNot(ownerColumn, ownerId);
    }
    const rows = [...(await current), ...(await old)];
    return new Set(rows.map((row) => row.slug));
  }

  /** Keeps `slug` as an old slug of the row. */
  async addAlias(kind: SlugKind, ownerId: number, slug: string, at: Date): Promise<void> {
    const { aliasTable, ownerColumn } = SLUG_TABLES[kind];
    await this.db
      .executor()(aliasTable)
      .insert({ [ownerColumn]: ownerId, slug, created_at: at })
      .onConflict('slug')
      .ignore();
  }

  /** Drops an old slug of the row that is its current slug again. */
  async removeAlias(kind: SlugKind, ownerId: number, slug: string): Promise<void> {
    const { aliasTable, ownerColumn } = SLUG_TABLES[kind];
    await this.db
      .executor()(aliasTable)
      .where({ [ownerColumn]: ownerId, slug })
      .delete();
  }

  /** The row whose current slug this is. Index path: `uq_<table>_slug`. */
  async findIdBySlug(kind: SlugKind, slug: string): Promise<number | undefined> {
    const row = await this.db
      .executor()(SLUG_TABLES[kind].table)
      .first<{ id: number } | undefined>('id')
      .where({ slug });
    return row?.id;
  }

  /** The row this was an old slug of. Index path: `uq_<alias table>_slug`. */
  async findIdByAlias(kind: SlugKind, slug: string): Promise<number | undefined> {
    const { aliasTable, ownerColumn } = SLUG_TABLES[kind];
    const row = await this.db
      .executor()(aliasTable)
      .first<{ id: number } | undefined>({ id: ownerColumn })
      .where({ slug });
    return row?.id;
  }

  /** Slug → id of the rows whose current slug is one of these. Index path: `uq_<table>_slug`. */
  async findIdsBySlugs(kind: SlugKind, slugs: readonly string[]): Promise<Map<string, number>> {
    if (slugs.length === 0) return new Map();
    const rows = await this.db
      .executor()(SLUG_TABLES[kind].table)
      .select<{ id: number; slug: string }[]>('id', 'slug')
      .whereIn('slug', [...slugs]);
    return new Map(rows.map((row) => [row.slug, row.id]));
  }

  /** Old slug → id of its row. Index path: `uq_<alias table>_slug`. */
  async findIdsByAliases(kind: SlugKind, slugs: readonly string[]): Promise<Map<string, number>> {
    if (slugs.length === 0) return new Map();
    const { aliasTable, ownerColumn } = SLUG_TABLES[kind];
    const rows = await this.db
      .executor()(aliasTable)
      .select<{ id: number; slug: string }[]>({ id: ownerColumn, slug: 'slug' })
      .whereIn('slug', [...slugs]);
    return new Map(rows.map((row) => [row.slug, row.id]));
  }
}

/** `base` with LIKE's wildcards and escape character taken literally. */
function escapeLike(base: string): string {
  return base.replace(/[\\%_]/g, (char) => `\\${char}`);
}
