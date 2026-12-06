import { Injectable } from '@nestjs/common';
import { AppError } from '../../common/errors/app-error';
import type { PageRequest } from '../../common/pagination/types';
import { Clock } from '../../common/time/clock';
import { addDays, cinemaDateOf } from '../../common/time/time';
import { HallReadService } from '../halls/hall-read.service';
import { TheaterHoursService } from '../theaters/theater-hours.service';
import { TheaterReadService } from '../theaters/theater-read.service';
import type { TheaterDetails } from '../theaters/types';
import { PARKING_FACILITIES, SPECIAL_DATES_AHEAD_DAYS } from './discovery.constants';
import { compareByNameThenId, pageInMemory } from './in-memory-page';
import { TheaterHallCountSource } from './theater-hall-count.source';
import type {
  PublicTheaterView,
  TheaterCardPage,
  TheaterCardView,
  TheaterListFilter,
} from './types';

/**
 * Theaters as customers browse them (PRD C1, C4, C5), read through U4b's exported services
 * only. Published theaters appear: an `active` one with `salesOpen` true, a `sales_paused` one
 * with `salesOpen` false (listed, not selling); a draft or an unknown theater is `NOT_FOUND`.
 * Open states and "today" are judged at the Clock's now by the cinema day. A theater that hides
 * its contacts shows no phone, no email and no WhatsApp. Every method costs a fixed number of
 * queries, whatever the number of theaters.
 */
@Injectable()
export class TheaterBrowseService {
  constructor(
    private readonly theaters: TheaterReadService,
    private readonly hours: TheaterHoursService,
    private readonly halls: TheaterHallCountSource,
    private readonly hallReads: HallReadService,
    private readonly clock: Clock,
  ) {}

  /** Every published theater as a card at `now`, alphabetical (the home page's "Our cinemas"). */
  async cardsAt(now: Date): Promise<TheaterCardView[]> {
    const theaters = [...(await this.theaters.listPublished())].sort(compareByNameThenId);
    return this.cardsOf(theaters, now);
  }

  /**
   * `GET /theaters`: one page of the cards that pass the filters, and `totalHalls`, the sum of
   * the `hallCount` of every card that passes them, whatever the page (#29).
   */
  async list(filter: TheaterListFilter, page: PageRequest): Promise<TheaterCardPage> {
    const cards = (await this.cardsAt(this.clock.now())).filter(
      (card) =>
        (filter.openNow !== true || (card.openState.isOpen && card.salesOpen)) &&
        (filter.parking !== true ||
          card.facilities.some((facility) => PARKING_FACILITIES.includes(facility))),
    );
    const totalHalls = cards.reduce((sum, card) => sum + card.hallCount, 0);
    return { ...pageInMemory(cards, page), totalHalls };
  }

  /**
   * `GET /theaters/{id}`: a published theater's page with its active halls by name (its
   * `hallCount` is their number, read once); `NOT_FOUND` for a draft or an unknown theater.
   */
  async find(id: number): Promise<PublicTheaterView> {
    const theater = await this.theaters.findPublished(id);
    if (!theater) throw new AppError('NOT_FOUND');
    const now = this.clock.now();
    const halls = (await this.hallReads.listByTheaters([id], ['active'])).get(id) ?? [];
    const [card] = await this.cardsOf([theater], now, new Map([[id, halls.length]]));
    const today = cinemaDateOf(now);
    const specials = await this.hours.specialDates(
      [id],
      today,
      addDays(today, SPECIAL_DATES_AHEAD_DAYS - 1),
    );
    const contacts = theater.showContactsPublic;
    return {
      ...card!,
      transitInfo: theater.transitInfo,
      parkingInfo: theater.parkingInfo,
      email: contacts ? theater.email : null,
      whatsapp: contacts ? theater.whatsapp : null,
      phones: contacts ? theater.phones : [],
      photos: theater.photos,
      specialDates: specials.get(id) ?? [],
      halls,
    };
  }

  /**
   * Cards of these theaters, in their order: hours, open states and hall counts batched. The
   * hall counts come from the seam unless the caller already has them.
   */
  private async cardsOf(
    theaters: readonly TheaterDetails[],
    now: Date,
    knownHallCounts?: ReadonlyMap<number, number>,
  ): Promise<TheaterCardView[]> {
    if (theaters.length === 0) return [];
    const ids = theaters.map((theater) => theater.id);
    const today = cinemaDateOf(now);
    // One after the other: the pool is small and every read is short.
    const openStates = await this.hours.openStates(ids, now);
    const todays = await this.hours.hoursFor(ids, today, today);
    const weekly = await this.hours.weeklyHours(ids);
    const hallCounts = knownHallCounts ?? (await this.halls.countsOf(ids));
    return theaters.map((theater) => ({
      id: theater.id,
      slug: theater.slug,
      name: theater.name,
      district: theater.district,
      city: theater.city,
      address: theater.address,
      postalCode: theater.postalCode,
      latitude: theater.latitude,
      longitude: theater.longitude,
      cover: theater.cover,
      openState: openStates.get(theater.id)!,
      mainPhone: theater.showContactsPublic ? (theater.phones[0] ?? null) : null,
      salesOpen: theater.status === 'active',
      hallCount: hallCounts.get(theater.id) ?? 0,
      facilities: theater.facilities,
      today: todays.get(theater.id)![0]!,
      weeklyHours: weekly.get(theater.id) ?? [],
    }));
  }
}
