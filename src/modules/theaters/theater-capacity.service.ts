import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import type { TheaterCapacity } from './types';

/**
 * The seam through which the admin theater list learns each theater's halls and seats (PRD A4:
 * the HALLS and SEATS columns and the totals above them): its draft and active halls and their
 * seats, in one batched read. A theater with none is absent from the map.
 *
 * `TheatersModule` binds the token to `RegisteredTheaterCapacity`: halls imports theaters, so
 * theaters cannot import halls, and halls registers its source there at boot instead (the
 * registry pattern of `TheaterLifecycleRegistry`).
 */
export abstract class TheaterCapacityService {
  abstract capacityOf(theaterIds: readonly number[]): Promise<ReadonlyMap<number, TheaterCapacity>>;
}

/**
 * The binding of `TheaterCapacityService`: it asks the source halls registered at boot, and
 * every theater has no halls before one registers. A second registration is a wiring bug and
 * fails the start.
 */
@Injectable()
export class RegisteredTheaterCapacity extends TheaterCapacityService {
  private source: TheaterCapacityService | undefined;

  register(source: TheaterCapacityService): void {
    if (this.source)
      throw new AppError('INTERNAL', 'A theater capacity source is registered twice.');
    this.source = source;
  }

  capacityOf(theaterIds: readonly number[]): Promise<ReadonlyMap<number, TheaterCapacity>> {
    return this.source ? this.source.capacityOf(theaterIds) : Promise.resolve(new Map());
  }
}
