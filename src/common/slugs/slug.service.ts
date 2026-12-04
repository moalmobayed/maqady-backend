import { Injectable } from '@nestjs/common';
import { AppError } from '../errors/app-error';
import { Clock } from '../time/clock';
import { firstFreeSlug, slugify } from './slugify';
import { SlugsRepository } from './slugs.repository';
import type { SlugKind } from './types';

/**
 * Slugs of movies, people and theaters: their public pages' addresses (`/movies/{slug}`).
 *
 * - A new row gets the slug of its name, made unique with `-2`, `-3`… against every current
 *   and old slug of the kind.
 * - A renamed row gets the slug of its new name, and its old slug is kept as an alias, so old
 *   links still find it (the API answers the current slug; the website redirects).
 * - A path segment of digits is an id; anything else is a current or an old slug.
 *
 * Callers run inside a transaction: the picking is serialised per kind by an advisory lock.
 */
@Injectable()
export class SlugService {
  constructor(
    private readonly slugs: SlugsRepository,
    private readonly clock: Clock,
  ) {}

  /** The slug for a new row named `name`. */
  async forNew(kind: SlugKind, name: string): Promise<string> {
    await this.slugs.lockKind(kind);
    const base = slugify(name, kind);
    return firstFreeSlug(base, await this.slugs.takenLike(kind, base, null));
  }

  /**
   * The slug for a row renamed to `name`, or null when it keeps `currentSlug`. A new slug keeps
   * the current one as an alias; a slug the row once had is taken back from its aliases.
   */
  async forRename(
    kind: SlugKind,
    ownerId: number,
    currentSlug: string | null,
    name: string,
  ): Promise<string | null> {
    await this.slugs.lockKind(kind);
    const base = slugify(name, kind);
    const next = firstFreeSlug(base, await this.slugs.takenLike(kind, base, ownerId));
    if (next === currentSlug) return null;
    await this.slugs.removeAlias(kind, ownerId, next);
    if (currentSlug !== null) {
      await this.slugs.addAlias(kind, ownerId, currentSlug, this.clock.now());
    }
    return next;
  }

  /**
   * The id a path segment names: digits are an id, else a current slug, else an old one; null
   * when nothing matches.
   */
  async resolve(kind: SlugKind, idOrSlug: string): Promise<number | null> {
    if (/^[0-9]+$/.test(idOrSlug)) {
      const id = Number(idOrSlug);
      return Number.isSafeInteger(id) && id > 0 ? id : null;
    }
    const current = await this.slugs.findIdBySlug(kind, idOrSlug);
    if (current !== undefined) return current;
    return (await this.slugs.findIdByAlias(kind, idOrSlug)) ?? null;
  }

  /** `resolve`, or `NOT_FOUND` when nothing matches. */
  async require(kind: SlugKind, idOrSlug: string): Promise<number> {
    const id = await this.resolve(kind, idOrSlug);
    if (id === null) throw new AppError('NOT_FOUND');
    return id;
  }

  /**
   * The ids of a filter's values, in order: an id stays, a slug (current or old) becomes its
   * row's id. An unknown slug is `VALIDATION_FAILED` on `field`. Two queries at most.
   */
  async requireAll(
    kind: SlugKind,
    values: readonly (number | string)[],
    field: string,
  ): Promise<number[]> {
    const slugs = [
      ...new Set(values.filter((value): value is string => typeof value === 'string')),
    ];
    const found = await this.slugs.findIdsBySlugs(kind, slugs);
    const missing = slugs.filter((slug) => !found.has(slug));
    if (missing.length > 0) {
      for (const [slug, id] of await this.slugs.findIdsByAliases(kind, missing))
        found.set(slug, id);
    }
    const unknown = slugs.filter((slug) => !found.has(slug));
    if (unknown.length > 0) {
      throw new AppError('VALIDATION_FAILED', undefined, {
        fields: [{ field, messages: [`unknown: ${unknown.join(', ')}`] }],
      });
    }
    return [
      ...new Set(values.map((value) => (typeof value === 'number' ? value : found.get(value)!))),
    ];
  }
}
