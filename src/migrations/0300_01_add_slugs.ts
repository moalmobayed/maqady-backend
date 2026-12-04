import type { Knex } from 'knex';
import type { MigrationContext } from '../common/database/types';
import { firstFreeSlug, slugify } from '../common/slugs/slugify';
import type { SlugKind } from '../common/slugs/types';

const KINDS: readonly {
  kind: SlugKind;
  table: string;
  name: string;
  alias: string;
  owner: string;
}[] = [
  { kind: 'movie', table: 'movies', name: 'title', alias: 'movie_slug_aliases', owner: 'movie_id' },
  {
    kind: 'person',
    table: 'people',
    name: 'full_name',
    alias: 'person_slug_aliases',
    owner: 'person_id',
  },
  {
    kind: 'theater',
    table: 'theaters',
    name: 'name',
    alias: 'theater_slug_aliases',
    owner: 'theater_id',
  },
];

/**
 * Slugs: movies, people and theaters get a `slug`, the address of their public page
 * (`/movies/{slug}`), and a table of their old slugs, so a link from before a rename still finds
 * the row. Existing rows get the slug of their name, the oldest row first, `-2`, `-3`… on a
 * clash (the same rule as `SlugService`).
 *
 * Expand only: `slug` is nullable, so the previous release, which never writes it, still
 * inserts beside this one (design §6.1). Every write of this release sets it; a later release
 * makes it NOT NULL.
 */
export async function up(knex: Knex): Promise<void> {
  for (const { kind, table, name, alias, owner } of KINDS) {
    await knex.raw(`ALTER TABLE ${table} ADD COLUMN slug VARCHAR(120) NULL`);
    await knex.raw(
      `COMMENT ON COLUMN ${table}.slug IS 'Address of the public page: lowercase words joined by hyphens, never digits only; follows the name, old ones kept in ${alias}.'`,
    );

    const rows = await knex(table)
      .select<{ id: number; label: string }[]>({ id: 'id', label: name })
      .orderBy('id');
    const taken = new Set<string>();
    const slugs = rows.map((row) => {
      const slug = firstFreeSlug(slugify(row.label, kind), taken);
      taken.add(slug);
      return slug;
    });
    if (rows.length > 0) {
      await knex.raw(
        `UPDATE ${table} AS t SET slug = v.slug
           FROM unnest(?::bigint[], ?::text[]) AS v(id, slug)
          WHERE t.id = v.id`,
        [rows.map((row) => row.id), slugs],
      );
    }

    // Public page by slug (GET /movies/{slug}, /theaters/{slug}) and the free-slug search.
    await knex.raw(`CREATE UNIQUE INDEX uq_${table}_slug ON ${table} (slug text_pattern_ops)`);
    await knex.raw(
      `COMMENT ON INDEX uq_${table}_slug IS 'Public page by slug: WHERE slug = ? (and WHERE slug IN (...) for the people filter); the free-slug search: slug = ? OR slug LIKE ''base-%''.'`,
    );

    await knex.raw(`
      CREATE TABLE ${alias} (
        id BIGSERIAL PRIMARY KEY,
        ${owner} BIGINT NOT NULL,
        slug VARCHAR(120) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        CONSTRAINT fk_${alias}_${owner} FOREIGN KEY (${owner}) REFERENCES ${table} (id) ON DELETE CASCADE
      )
    `);
    // Like every table: the API reaches it as the table owner; other roles see nothing.
    await knex.raw(`ALTER TABLE ${alias} ENABLE ROW LEVEL SECURITY`);
    await knex.raw(
      `COMMENT ON TABLE ${alias} IS 'Old slugs of ${table}, kept on a rename so old links still find the row.'`,
    );
    // An old link (GET /movies/{old slug}) and the free-slug search.
    await knex.raw(`CREATE UNIQUE INDEX uq_${alias}_slug ON ${alias} (slug text_pattern_ops)`);
    await knex.raw(
      `COMMENT ON INDEX uq_${alias}_slug IS 'An old link: WHERE slug = ? (or IN (...)); the free-slug search: slug = ? OR slug LIKE ''base-%''.'`,
    );
    // Covers the FK: a rename taking back its own old slug, and the cascade on delete.
    await knex.raw(`CREATE INDEX idx_${alias}_${owner} ON ${alias} (${owner})`);
    await knex.raw(
      `COMMENT ON INDEX idx_${alias}_${owner} IS 'Covers fk_${alias}_${owner}: WHERE ${owner} = ? AND slug = ? (a rename taking back its old slug) and the delete cascade.'`,
    );
  }
}

export async function down(knex: Knex, { schema }: MigrationContext): Promise<void> {
  for (const { table, alias } of [...KINDS].reverse()) {
    await knex.raw('DROP TABLE IF EXISTS ??.??', [schema, alias]);
    await knex.raw('ALTER TABLE ??.?? DROP COLUMN IF EXISTS slug', [schema, table]);
  }
}
