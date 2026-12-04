import { SlugService } from '../../../../src/common/slugs/slug.service';
import type { SlugsRepository } from '../../../../src/common/slugs/slugs.repository';
import { AppError } from '../../../../src/common/errors/app-error';
import { TestClock } from '../../../support/clock';

const NOW = new Date('2026-12-04T10:00:00Z');

describe('SlugService', () => {
  let repo: jest.Mocked<SlugsRepository>;
  let service: SlugService;

  beforeEach(() => {
    repo = {
      lockKind: jest.fn().mockResolvedValue(undefined),
      takenLike: jest.fn().mockResolvedValue(new Set()),
      addAlias: jest.fn().mockResolvedValue(undefined),
      removeAlias: jest.fn().mockResolvedValue(undefined),
      findIdBySlug: jest.fn().mockResolvedValue(undefined),
      findIdByAlias: jest.fn().mockResolvedValue(undefined),
      findIdsBySlugs: jest.fn().mockResolvedValue(new Map()),
      findIdsByAliases: jest.fn().mockResolvedValue(new Map()),
    } as unknown as jest.Mocked<SlugsRepository>;
    service = new SlugService(repo, new TestClock(NOW));
  });

  describe('forNew', () => {
    it('locks the kind and picks the first free slug', async () => {
      repo.takenLike.mockResolvedValueOnce(new Set(['dune', 'dune-2']));
      await expect(service.forNew('movie', 'Dune')).resolves.toBe('dune-3');
      expect(repo.lockKind).toHaveBeenCalledWith('movie');
      expect(repo.takenLike).toHaveBeenCalledWith('movie', 'dune', null);
    });
  });

  describe('forRename', () => {
    it('keeps the slug (null) when the new name gives the same one', async () => {
      await expect(service.forRename('movie', 7, 'dune', 'DUNE')).resolves.toBeNull();
      expect(repo.addAlias).not.toHaveBeenCalled();
    });

    it('gives the new slug and keeps the old one as an alias', async () => {
      await expect(service.forRename('movie', 7, 'dune', 'Dune Part Two')).resolves.toBe(
        'dune-part-two',
      );
      expect(repo.takenLike).toHaveBeenCalledWith('movie', 'dune-part-two', 7);
      expect(repo.removeAlias).toHaveBeenCalledWith('movie', 7, 'dune-part-two');
      expect(repo.addAlias).toHaveBeenCalledWith('movie', 7, 'dune', NOW);
    });

    it('adds no alias for a row that had no slug', async () => {
      await expect(service.forRename('theater', 2, null, 'Zamalek')).resolves.toBe('zamalek');
      expect(repo.addAlias).not.toHaveBeenCalled();
    });
  });

  describe('resolve', () => {
    it('reads digits as an id without a query', async () => {
      await expect(service.resolve('movie', '42')).resolves.toBe(42);
      expect(repo.findIdBySlug).not.toHaveBeenCalled();
    });

    it('refuses an id beyond a safe integer', async () => {
      await expect(service.resolve('movie', '99999999999999999')).resolves.toBeNull();
    });

    it('finds a current slug, then an old one, else null', async () => {
      repo.findIdBySlug.mockResolvedValueOnce(5);
      await expect(service.resolve('movie', 'dune')).resolves.toBe(5);

      repo.findIdByAlias.mockResolvedValueOnce(6);
      await expect(service.resolve('movie', 'old-dune')).resolves.toBe(6);

      await expect(service.resolve('movie', 'nothing')).resolves.toBeNull();
    });
  });

  describe('require', () => {
    it('is NOT_FOUND when nothing matches', async () => {
      await expect(service.require('theater', 'nowhere')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });
  });

  describe('requireAll', () => {
    it('keeps ids, maps current and old slugs, in order without repeats', async () => {
      repo.findIdsBySlugs.mockResolvedValueOnce(new Map([['karim', 4]]));
      repo.findIdsByAliases.mockResolvedValueOnce(new Map([['old-mona', 9]]));
      await expect(
        service.requireAll('person', [3, 'karim', 'old-mona', 4], 'people'),
      ).resolves.toEqual([3, 4, 9]);
      expect(repo.findIdsByAliases).toHaveBeenCalledWith('person', ['old-mona']);
    });

    it('skips the alias query when every slug is current', async () => {
      repo.findIdsBySlugs.mockResolvedValueOnce(new Map([['karim', 4]]));
      await service.requireAll('person', ['karim'], 'people');
      expect(repo.findIdsByAliases).not.toHaveBeenCalled();
    });

    it('is VALIDATION_FAILED on the field naming unknown slugs', async () => {
      const error = await service
        .requireAll('person', [1, 'ghost'], 'people')
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(AppError);
      expect(error).toMatchObject({ code: 'VALIDATION_FAILED' });
      expect((error as AppError).details).toEqual({
        fields: [{ field: 'people', messages: ['unknown: ghost'] }],
      });
    });
  });
});
