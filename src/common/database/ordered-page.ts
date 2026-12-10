import type { Knex } from 'knex';
import type { PageNumberRequest, SortTerms } from '../pagination/types';

/**
 * Page mode (ADR 0005), the repository side: orders `query` by the request's sort key (nulls
 * last), then `idColumn`, both in the request's direction, and takes its page with `LIMIT` /
 * `OFFSET`. Every SQL fragment comes from `terms`, code constants; the request only picks one by
 * its validated key.
 */
export function orderedPage<S extends string, TRecord extends object, TResult>(
  query: Knex.QueryBuilder<TRecord, TResult>,
  request: PageNumberRequest<S>,
  terms: SortTerms<S>,
  idColumn: string,
): Knex.QueryBuilder<TRecord, TResult> {
  const direction = request.order === 'asc' ? 'ASC' : 'DESC';
  for (const term of terms[request.sort]) {
    const nulls = term.nullable ? ' NULLS LAST' : '';
    query.orderByRaw(`${term.sql} ${direction}${nulls}`, [...(term.bindings ?? [])]);
  }
  return query.orderByRaw(`${idColumn} ${direction}`).limit(request.limit).offset(request.offset);
}
