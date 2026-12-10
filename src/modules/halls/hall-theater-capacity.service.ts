import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  RegisteredTheaterCapacity,
  TheaterCapacityService,
} from '../theaters/theater-capacity.service';
import type { TheaterCapacity } from '../theaters/types';
import { HallReadService } from './hall-read.service';
import { IN_USE_HALL_STATUSES } from './halls.constants';

/**
 * Each theater's halls and seats for the admin theater list (PRD A4): its draft and active
 * halls, retired ones left out, and the seats of their layouts. Registered with
 * `RegisteredTheaterCapacity` at boot, since theaters cannot import halls.
 */
@Injectable()
export class HallTheaterCapacity extends TheaterCapacityService implements OnModuleInit {
  constructor(
    private readonly reads: HallReadService,
    private readonly registry: RegisteredTheaterCapacity,
  ) {
    super();
  }

  onModuleInit(): void {
    this.registry.register(this);
  }

  async capacityOf(theaterIds: readonly number[]): Promise<ReadonlyMap<number, TheaterCapacity>> {
    const halls = await this.reads.listByTheaters(theaterIds, IN_USE_HALL_STATUSES);
    const capacity = new Map<number, TheaterCapacity>();
    for (const [theaterId, summaries] of halls) {
      if (summaries.length === 0) continue;
      capacity.set(theaterId, {
        hallCount: summaries.length,
        seatCount: summaries.reduce((sum, hall) => sum + hall.seatCount, 0),
      });
    }
    return capacity;
  }
}
