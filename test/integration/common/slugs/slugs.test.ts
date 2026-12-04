import { addActiveHall } from '../../../support/halls';
import {
  adminWrite,
  createPerson,
  createPublishedMovie,
  expectStatus,
  idsOf,
} from '../../../support/catalog';
import { mediaDirectory, removeMediaDirectory } from '../../../support/media';
import { staffSession } from '../../../support/staff-auth';
import { createTestApp } from '../../../support/test-app';
import { buildTestConfig } from '../../../support/test-config';
import {
  createTheater,
  everyDay,
  prepareTheater,
  setTheaterStatus,
} from '../../../support/theaters';
import type { StaffSession, TestApp } from '../../../support/types';

jest.setTimeout(180_000);

const API = '/api/v1';

type WithSlug = { id: number; slug: string };

describe('Slugs of movies, people and theaters', () => {
  let directory: string;
  let testApp: TestApp;
  let admin: StaffSession;

  const get = (path: string) => testApp.http().get(`${API}${path}`);
  const ok = async <T = WithSlug>(path: string): Promise<T> =>
    expectStatus(await get(path), 200).body as T;
  const patch = (path: string, body: object) =>
    adminWrite(testApp, admin, 'patch', `${API}/admin/${path}`).send(body);
  const code = async (path: string) => (await get(path)).body.error.code as string;

  beforeAll(async () => {
    directory = await mediaDirectory();
    testApp = await createTestApp({
      config: buildTestConfig({}, { LOCAL_STORAGE_DIR: directory }),
    });
    admin = await staffSession(testApp, 'admin');
  });

  afterAll(async () => {
    await testApp.close();
    await removeMediaDirectory(directory);
  });

  describe('movies', () => {
    it('gives a new movie the slug of its title, unique with -2, digits-only titles suffixed', async () => {
      const first = await createPublishedMovie(testApp, admin, { title: 'The Blue Elephant' });
      const second = await createPublishedMovie(testApp, admin, { title: 'The Blue Elephant!' });
      const year = await createPublishedMovie(testApp, admin, { title: '1917' });
      expect(first.slug).toBe('the-blue-elephant');
      expect(second.slug).toBe('the-blue-elephant-2');
      expect(year.slug).toBe('1917-movie');

      const list = await testApp
        .http()
        .get(`${API}/admin/movies`)
        .set('Authorization', admin.authorization);
      const items = expectStatus(list, 200).body.items as WithSlug[];
      expect(items.find((item) => item.id === first.id)?.slug).toBe('the-blue-elephant');
    });

    it('finds a public movie by slug (any case), by id, and is 404 for an unknown slug', async () => {
      const movie = await createPublishedMovie(testApp, admin, { title: 'Nile After Midnight' });
      expect((await ok(`/movies/nile-after-midnight`)).id).toBe(movie.id);
      expect((await ok(`/movies/Nile-After-Midnight`)).id).toBe(movie.id);
      expect((await ok(`/movies/${movie.id}`)).slug).toBe('nile-after-midnight');
      expect((await ok(`/movies/nile-after-midnight/similar`)) as unknown).toBeDefined();
      expect(
        (await ok<{ days: unknown[] }>(`/movies/nile-after-midnight/showtimes`)).days,
      ).toHaveLength(7);

      expectStatus(await get('/movies/no-such-movie'), 404);
      expect(await code('/movies/no-such-movie')).toBe('NOT_FOUND');
      expectStatus(await get('/movies/no_such_movie'), 400);
      expectStatus(await get('/movies/99999999999999999'), 404);
    });

    it('keeps an Arabic title in Arabic letters, reachable through the encoded path', async () => {
      const movie = await createPublishedMovie(testApp, admin, { title: 'الفيل الأزرق' });
      expect(movie.slug).toBe('الفيل-الازرق');
      expect((await ok(`/movies/${encodeURIComponent('الفيل-الازرق')}`)).id).toBe(movie.id);
    });

    it('follows a rename, keeps the old slug working, and takes it back on renaming back', async () => {
      const movie = await createPublishedMovie(testApp, admin, { title: 'Dune' });
      expect(movie.slug).toBe('dune');

      const renamed = expectStatus(
        await patch(`movies/${movie.id}`, { title: 'Dune Part Two' }),
        200,
      ).body as WithSlug;
      expect(renamed.slug).toBe('dune-part-two');
      const byOld = await ok('/movies/dune');
      expect(byOld).toMatchObject({ id: movie.id, slug: 'dune-part-two' });

      // A new movie can't take the old slug: it still leads to the renamed one.
      const other = await createPublishedMovie(testApp, admin, { title: 'Dune' });
      expect(other.slug).toBe('dune-2');

      const back = expectStatus(await patch(`movies/${movie.id}`, { title: 'Dune' }), 200)
        .body as WithSlug;
      expect(back.slug).toBe('dune');
      expect((await ok('/movies/dune-part-two')).slug).toBe('dune');
      const aliases = await testApp
        .knex('movie_slug_aliases')
        .where({ movie_id: movie.id })
        .orderBy('slug')
        .pluck('slug');
      expect(aliases).toEqual(['dune-part-two']);
    });

    it('keeps the slug when an edit leaves the title alone', async () => {
      const movie = await createPublishedMovie(testApp, admin, { title: 'Echo Chamber' });
      const edited = expectStatus(await patch(`movies/${movie.id}`, { synopsis: 'Changed.' }), 200)
        .body as WithSlug;
      expect(edited.slug).toBe('echo-chamber');
    });

    it('answers the id as the slug of a row written before slugs', async () => {
      const movie = await createPublishedMovie(testApp, admin, { title: 'Before Slugs' });
      await testApp.knex('movies').where({ id: movie.id }).update({ slug: null });
      expect(await ok(`/movies/${movie.id}`)).toMatchObject({
        id: movie.id,
        slug: String(movie.id),
      });
    });
  });

  describe('people', () => {
    it('filters the Movies page by person slug, old slug or id; an unknown slug is 400', async () => {
      const karim = await createPerson(testApp, admin, { fullName: 'Karim Abdel Aziz' });
      const hala = await createPerson(testApp, admin, { fullName: 'Hala Shiha' });
      expect(karim.slug).toBe('karim-abdel-aziz');
      const movie = await createPublishedMovie(testApp, admin, { title: 'Credits Test' });
      expectStatus(
        await adminWrite(testApp, admin, 'put', `${API}/admin/movies/${movie.id}/credits`).send({
          credits: [{ personId: karim.id, role: 'actor' }],
        }),
        200,
      );

      const bySlug = await ok<{ items: unknown }>('/movies?people=karim-abdel-aziz');
      expect(idsOf(bySlug.items)).toEqual([movie.id]);
      const mixed = await ok<{ items: unknown }>(`/movies?people=${hala.id},Karim-Abdel-Aziz`);
      expect(idsOf(mixed.items)).toEqual([movie.id]);

      const details = await ok<{ credits: { person: WithSlug }[] }>(
        `/movies/${String(movie.slug)}`,
      );
      expect(details.credits[0]?.person.slug).toBe('karim-abdel-aziz');

      expectStatus(await patch(`people/${karim.id}`, { fullName: 'Karim Abdelaziz' }), 200);
      const byOld = await ok<{ items: unknown }>('/movies?people=karim-abdel-aziz');
      expect(idsOf(byOld.items)).toEqual([movie.id]);

      const unknown = await get('/movies?people=nobody-at-all');
      expectStatus(unknown, 400);
      expect(unknown.body.error.details).toEqual({
        fields: [{ field: 'people', messages: ['unknown: nobody-at-all'] }],
      });
    });
  });

  describe('theaters', () => {
    it('finds a public theater by slug and by its old slug after a rename', async () => {
      const id = await createTheater(testApp, admin.authorization, { name: 'Maqady Zamalek' });
      await prepareTheater(testApp, admin.authorization, id, everyDay('12:00', '01:00'));
      await addActiveHall(testApp, admin.authorization, id);
      await setTheaterStatus(testApp, admin.authorization, id, 'active');

      expect(await ok('/theaters/maqady-zamalek')).toMatchObject({ id, slug: 'maqady-zamalek' });
      expect(
        (await ok<{ days: unknown[] }>('/theaters/maqady-zamalek/showtimes')).days,
      ).toHaveLength(7);

      const renamed = expectStatus(
        await patch(`theaters/${id}`, { name: 'Maqady Zamalek Plaza' }),
        200,
      ).body as WithSlug;
      expect(renamed.slug).toBe('maqady-zamalek-plaza');
      expect(await ok('/theaters/maqady-zamalek')).toMatchObject({
        id,
        slug: 'maqady-zamalek-plaza',
      });
      expectStatus(await get('/theaters/no-such-theater'), 404);
      expectStatus(await get('/theaters/no-such-theater/showtimes'), 404);
    });
  });
});
