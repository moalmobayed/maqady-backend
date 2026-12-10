---
title: 0005 — Page-number paging for the admin tables; cursor paging everywhere else
status: Accepted
date: 2026-12-10
owner: Mohamed Tarek
last_verified: 2026-12-10
tags: [api, pagination, admin, exception]
---

# 0005 — Page-number paging for the admin tables; cursor paging everywhere else

## Context
`CLAUDE.md` requires cursor-based pagination on every list endpoint. Every admin list answers
`{ items, nextCursor, total }`, which only walks forward, one page at a time, in one fixed order.

The admin dashboard is moving every table to the usual data-table controls: first and last page,
jump to page N, a page-size picker, a total count, and a click on a column header to sort by it,
ascending or descending. A cursor can't do any of that: it can't reach page 7 without reading
pages 1 to 6, and it is tied to the one order the list was written for.

These tables are small or well filtered. A cinema chain has a few dozen staff, a handful of
theaters and a catalog of hundreds of movies and people. Bookings, payments, customers, the
Activity log and the Message log grow, but staff read them a few pages deep, usually under a
filter (a date range, a status, a search). Customers never see these lists. The owner approved
the exception. `CLAUDE.md` allows a pack rule to be loosened only through a recorded exception,
and this record is that exception.

## Decision
- The admin table lists gain **page mode** beside cursor mode, on the same endpoints:
  `GET /admin/bookings`, `/admin/payments`, `/admin/customers`, `/admin/activity`,
  `/admin/messages`, `/admin/movies`, `/admin/people`, `/admin/staff` and `/admin/theaters`.
- Page mode is chosen by sending `page` (from 1), with optional `pageSize` (1 to 100, default
  25), `sort` (a per-endpoint enum of sortable columns, default the creation time) and `order`
  (`asc` or `desc`, default `desc`). The answer is `{ items, nextCursor: null, total, page,
  pageSize, totalPages }`; `total` is a `COUNT` with the same filters, in the same request.
- Rows are ordered by the sort key, then `id` in the same direction, so ties never move between
  pages. A page past the last one answers no items and the real `total`.
- Without `page`, an endpoint is cursor-paged exactly as before. Sending `page` with `cursor` or
  `limit`, or `pageSize`, `sort` or `order` without `page`, is `VALIDATION_FAILED`: each mode has
  its own parameters, and cursor mode keeps the list's own order.
- Sort keys map to indexed or cheap columns. Sorts that would otherwise read and sort a whole
  large table get an index (migration `0310_01`: bookings by total, payments by amount,
  customers by name). The shared pieces live in `src/common/pagination/` (the query DTO mixin
  `PageNumberQueryOf()`, `toListRequest()`, `toNumberedPage()`) and
  `src/common/database/ordered-page.ts` (the `ORDER BY … LIMIT … OFFSET`).
- **Customer-facing lists stay cursor-based**: My bookings, discovery and browse, search. So do
  admin lists that aren't tables (a booking's notes and history, alerts, halls of a theater, the
  showtime timeline) and the CSV exports, which read their list by keyset in batches.

## Consequences
- **The tables get what they need.** First, last and jump to page N, a total and a page count,
  and a sort on any offered column, all from one request.
- **Cursor clients keep working.** Nothing changes for a request without `page`, so screens move
  over one at a time.
- **`OFFSET` costs grow with depth.** Page N reads and discards `(N − 1) × pageSize` rows. That is
  fine for the depths staff read and the sizes these tables have. It would not be for a public
  infinite list, which is why customer lists stay on cursors.
- **Pages can shift under writes.** A booking made while an admin reads page 3 moves every later
  row by one, so a row can appear twice or be skipped across pages. Cursors don't have that
  problem; admins can live with it, and a refresh corrects it.
- **Every page counts.** `total` is a `COUNT(*)` with the filters on every request, as the cursor
  mode already did.
- **Some sorts are not indexed.** The bookings status sort depends on the clock (a hold expires,
  a show ends), so no index can serve it; it sorts the filtered rows. The small tables (movies,
  people, staff, theaters) sort without one.
- **Diverges from the pack.** The pack's cursor-only rule doesn't apply to admin table lists.

## Alternatives considered
- **Cursor only, with page numbers counted on the client.** The client can count pages it has
  walked, but can't jump to the last page or page N without walking every page before it, and
  can't sort by another column.
- **Cursors per sort key.** A keyset can follow any sort, so the frontend could sort by column
  with cursors. It still can't jump to a page, and every sort key needs its own cursor encoding
  and tie handling, which is more code for a worse table.
- **Replace cursor mode on the admin lists.** It would break the screens still using cursors in
  one release. Keeping both modes lets the frontend move over gradually.
