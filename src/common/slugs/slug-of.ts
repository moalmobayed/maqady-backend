/**
 * The slug a response carries: the row's, or its id as text for a row a release before slugs
 * wrote (`/movies/42` still finds it).
 */
export function slugOf(row: { readonly id: number; readonly slug: string | null }): string {
  return row.slug ?? String(row.id);
}
