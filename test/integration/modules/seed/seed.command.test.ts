import type { AddressInfo } from 'node:net';
import type { HomeResponse } from '../../../../src/modules/discovery/dto/home.response';
import type { TheaterShowtimesResponse } from '../../../../src/modules/discovery/dto/theater-showtimes.response';
import { SeedApiClient } from '../../../../src/modules/seed/seed-api.client';
import { runRemoteSeed, runSeed } from '../../../../src/modules/seed/seed.command';
import {
  DEFAULT_SEED_ADMIN_PASSWORD,
  SEED_ADMIN_EMAIL,
} from '../../../../src/modules/seed/seed.constants';
import { expectStatus } from '../../../support/catalog';
import { TestClock } from '../../../support/clock';
import { draftValidator } from '../../../support/discovery';
import { mediaDirectory, removeMediaDirectory, storedFiles } from '../../../support/media';
import { createTestApp } from '../../../support/test-app';
import { buildTestConfig } from '../../../support/test-config';
import type { TestApp } from '../../../support/types';

jest.setTimeout(300_000);

const COUNTED_TABLES = [
  'staff_users',
  'theaters',
  'theater_phones',
  'theater_facilities',
  'theater_photos',
  'theater_hours',
  'theater_special_dates',
  'halls',
  'people',
  'person_roles',
  'movies',
  'movie_genres',
  'movie_photos',
  'movie_videos',
  'movie_credits',
  'images',
  'showtimes',
  'bookings',
  'payments',
] as const;

/**
 * Thursday 22 October 2026, 10:00 Cairo time: every slot of today is still ahead, and the 7
 * cinema dates hold the late Thursday and Friday nights of Downtown and New Cairo.
 */
const SEED_NOW = new Date('2026-10-22T10:00:00+03:00');

describe('npm run seed', () => {
  let directory: string;
  let testApp: TestApp;
  let baseUrl: string;

  const counts = async (): Promise<Record<string, number>> => {
    const entries = [];
    for (const table of COUNTED_TABLES) {
      const row = await testApp.knex(table).count<{ count: number }[]>({ count: '*' }).first();
      entries.push([table, row?.count ?? 0] as const);
    }
    return Object.fromEntries(entries);
  };

  beforeAll(async () => {
    directory = await mediaDirectory();
    testApp = await createTestApp({
      config: buildTestConfig({}, { LOCAL_STORAGE_DIR: directory }),
      clock: new TestClock(SEED_NOW),
    });
    await testApp.app.listen(0, '127.0.0.1');
    const { port } = testApp.app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}/api/v1`;
  });

  afterAll(async () => {
    await testApp.close();
    await removeMediaDirectory(directory);
  });

  it('refuses production before touching anything', async () => {
    await expect(
      runSeed(testApp.app, baseUrl, { NODE_ENV: 'production' }, () => {}),
    ).rejects.toThrow('NODE_ENV is production');
    expect((await counts()).staff_users).toBe(0);
  });

  it('fills an empty database, then runs again without duplicating anything', async () => {
    const first: string[] = [];
    await runSeed(testApp.app, baseUrl, {}, (line) => first.push(line));
    expect(first).toEqual([
      `Created the seed admin ${SEED_ADMIN_EMAIL}.`,
      'Dataset: demo',
      'theaters: 6 created, 0 already there',
      'halls: 7 created, 0 already there',
      'publish-theaters: 5 created, 0 already there',
      'people: 18 created, 0 already there',
      'movies: 12 created, 0 already there',
      'featured: 5 created, 0 already there',
      // 4 slots × 5 theaters × 7 days, 2 after-midnight slots on Thursday and Friday, and 2
      // slots in the Hall 2 of Zamalek and of New Cairo × 7 days (#29).
      'showtimes: 172 created, 0 already there',
      // Today's showtimes of the 5 published theaters (at most 8 each), sold at the box office.
      'sales: 26 created, 0 already there',
      `Done. Sign in to the dashboard as ${SEED_ADMIN_EMAIL}.`,
    ]);
    const afterFirst = await counts();
    expect(afterFirst).toMatchObject({
      staff_users: 1,
      theaters: 6,
      halls: 7,
      people: 18,
      movies: 12,
      movie_videos: 24,
      showtimes: 172,
    });
    // The sales are Confirmed bookings, each paid once at the counter, on today's cinema date.
    const sold = await testApp
      .knex('bookings as b')
      .join('showtimes as s', 's.id', 'b.showtime_id')
      .join('payments as p', 'p.booking_id', 'b.id')
      .select('b.status', 's.cinema_date', 'p.method', 'p.status as payment_status')
      .groupBy('b.status', 's.cinema_date', 'p.method', 'p.status')
      .count<{ status: string; count: number }[]>({ count: 'b.id' });
    expect(afterFirst.bookings).toBeGreaterThan(26);
    expect(afterFirst.payments).toBe(afterFirst.bookings);
    expect(
      new Set(
        sold.map((row) =>
          JSON.stringify([
            row.status,
            (row as unknown as { payment_status: string }).payment_status,
          ]),
        ),
      ),
    ).toEqual(new Set([JSON.stringify(['confirmed', 'succeeded'])]));
    expect(new Set(sold.map((row) => (row as unknown as { method: string }).method))).toEqual(
      new Set(['cash', 'card_terminal']),
    );
    // Covers, gallery photos (3 per published theater, #29), people photos, posters and stills,
    // all through the pipeline.
    expect(afterFirst.images).toBe(6 + 15 + 18 + 12 + 20);
    expect((await storedFiles(directory)).length).toBe(afterFirst.images! * 3);

    const second: string[] = [];
    await runSeed(testApp.app, baseUrl, {}, (line) => second.push(line));
    expect(second).toEqual([
      'Dataset: demo',
      'theaters: 0 created, 6 already there',
      'halls: 0 created, 7 already there',
      'publish-theaters: 0 created, 5 already there',
      'people: 0 created, 18 already there',
      'movies: 0 created, 12 already there',
      'featured: 0 created, 5 already there',
      'showtimes: 0 created, 172 already there',
      'sales: 0 created, 26 already there',
      `Done. Sign in to the dashboard as ${SEED_ADMIN_EMAIL}.`,
    ]);
    expect(await counts()).toEqual(afterFirst);
  });

  it('seeds through a running server over HTTP with seed:remote, finding everything already there', async () => {
    const before = await counts();
    const lines: string[] = [];
    await runRemoteSeed(
      {
        SEED_API_URL: `${baseUrl}/`,
        SEED_ADMIN_EMAIL: SEED_ADMIN_EMAIL,
        SEED_ADMIN_PASSWORD: DEFAULT_SEED_ADMIN_PASSWORD,
      },
      (line) => lines.push(line),
    );
    // The server's cinema date (from GET /home, on the test Clock) picks the same 7 days.
    expect(lines).toEqual([
      'Dataset: demo',
      'theaters: 0 created, 6 already there',
      'halls: 0 created, 7 already there',
      'publish-theaters: 0 created, 5 already there',
      'people: 0 created, 18 already there',
      'movies: 0 created, 12 already there',
      'featured: 0 created, 5 already there',
      'showtimes: 0 created, 172 already there',
      'sales: 0 created, 26 already there',
      'Done.',
    ]);
    expect(await counts()).toEqual(before);
  });

  it('refuses a wrong admin password with the sign-in error code only', async () => {
    await expect(
      runRemoteSeed(
        {
          SEED_API_URL: baseUrl,
          SEED_ADMIN_EMAIL: SEED_ADMIN_EMAIL,
          SEED_ADMIN_PASSWORD: 'Wrong-passw0rd',
        },
        () => {},
      ),
    ).rejects.toThrow('Seed: POST /auth/sessions answered 401 INVALID_CREDENTIALS');
  });

  it('gives the home page what the contract examples show', async () => {
    const body = expectStatus(await testApp.http().get('/api/v1/home'), 200).body as HomeResponse;
    const validate = draftValidator('HomeResponse');
    expect({ valid: validate(body), errors: validate.errors ?? [] }).toEqual({
      valid: true,
      errors: [],
    });
    expect(body.featured.map((slide: { position: number }) => slide.position)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(body.featured[0]!.movie.title).toBe('The Last Lighthouse');
    expect(body.featured.every((slide: { backdrop: unknown }) => slide.backdrop !== null)).toBe(
      true,
    );
    expect(body.nowShowing.total).toBe(7);
    expect(body.comingSoon.total).toBe(4);
    expect(body.cinemas.map((card: { name: string }) => card.name)).toEqual([
      'Maqady Downtown',
      'Maqady Heliopolis',
      'Maqady New Cairo',
      'Maqady Sheikh Zayed',
      'Maqady Zamalek',
    ]);
    const zayed = body.cinemas.find((card) => card.name === 'Maqady Sheikh Zayed')!;
    expect(zayed.mainPhone).toBeNull();
    expect(body.cinemas.every((card: { cover: unknown }) => card.cover !== null)).toBe(true);
    expect(body.genres.find((genre) => genre.slug === 'drama')!.movieCount).toBe(3);
    // Zamalek and New Cairo have a second hall (#29), with its own format.
    expect(Object.fromEntries(body.cinemas.map((card) => [card.name, card.hallCount]))).toEqual({
      'Maqady Downtown': 1,
      'Maqady Heliopolis': 1,
      'Maqady New Cairo': 2,
      'Maqady Sheikh Zayed': 1,
      'Maqady Zamalek': 2,
    });
    // Every Now showing movie has a showtime still ahead today, the first ones at 13:30.
    expect(body.ticker).toHaveLength(7);
    expect(body.ticker[0]!.nextShowtime).toMatchObject({
      startsAt: '2026-10-22T13:30:00+03:00',
      cinemaDate: '2026-10-22',
    });
  });

  it('schedules the after-midnight slots only on the late Thursday and Friday nights', async () => {
    const rows = await testApp
      .knex('showtimes as s')
      .join('theaters as t', 't.id', 's.theater_id')
      .select<{ name: string; cinema_date: string }[]>('t.name', 's.cinema_date')
      .whereRaw("(s.starts_at AT TIME ZONE 'Africa/Cairo')::time < '06:00'")
      .orderBy([{ column: 's.cinema_date' }, { column: 't.name' }]);
    expect(rows.map((row) => `${row.cinema_date} ${row.name}`)).toEqual([
      '2026-10-22 Maqady Downtown',
      '2026-10-22 Maqady New Cairo',
      '2026-10-23 Maqady Downtown',
      '2026-10-23 Maqady New Cairo',
    ]);
    const theaters = expectStatus(await testApp.http().get('/api/v1/theaters'), 200).body.items as {
      id: number;
      name: string;
    }[];
    const downtown = theaters.find((item) => item.name === 'Maqady Downtown')!;
    const showtimes = expectStatus(
      await testApp.http().get(`/api/v1/theaters/${downtown.id}/showtimes?date=2026-10-22`),
      200,
    ).body as TheaterShowtimesResponse;
    const late = showtimes.days[0]!.movies.flatMap((movie) => movie.showtimes).find(
      (showtime) => showtime.startsAt === '2026-10-23T00:15:00+03:00',
    );
    expect(late).toMatchObject({ cinemaDate: '2026-10-22' });
  });

  it('leaves a carousel position another movie holds to that movie, and finishes the run', async () => {
    // Another dataset seeded before this one may hold the position, as egypt-2026 does on
    // staging when the demo seed runs over it (#29).
    const api = new SeedApiClient(baseUrl);
    await api.signIn(SEED_ADMIN_EMAIL, DEFAULT_SEED_ADMIN_PASSWORD);
    const movies = (
      await api.get<{
        items: { id: number; title: string; status: string; featuredPosition: number | null }[];
      }>('/admin/movies?limit=100')
    ).items;
    const lighthouse = movies.find((movie) => movie.title === 'The Last Lighthouse')!;
    const holder = movies.find(
      (movie) => movie.status === 'now_showing' && movie.featuredPosition === null,
    )!;
    expect(lighthouse.featuredPosition).toBe(1);
    await api.write('PATCH', `/admin/movies/${lighthouse.id}`, { featuredPosition: null });
    await api.write('PATCH', `/admin/movies/${holder.id}`, { featuredPosition: 1 });

    const lines: string[] = [];
    await runSeed(testApp.app, baseUrl, {}, (line) => lines.push(line));

    expect(lines).toContain('featured: 0 created, 5 already there');
    expect(lines).toContain('showtimes: 0 created, 172 already there');
    expect(
      (await api.get<{ featuredPosition: number | null }>(`/admin/movies/${holder.id}`))
        .featuredPosition,
    ).toBe(1);
    expect(
      (await api.get<{ featuredPosition: number | null }>(`/admin/movies/${lighthouse.id}`))
        .featuredPosition,
    ).toBeNull();
  });
});
