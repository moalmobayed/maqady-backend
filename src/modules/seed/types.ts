import type { AgeRating, CreditRole, MoviePhotoKind, VideoKind } from '../catalog/types';
import type { HallFormat } from '../halls/types';
import type { Facility } from '../theaters/types';
import type { CalendarDate } from '../../common/time/types';

/** The hours of one weekday as the admin hours editor takes them: `HH:mm`, or closed. */
export interface SeedDayHours {
  readonly weekday: number;
  readonly closed: boolean;
  readonly opens?: string;
  readonly closes?: string;
}

/** A labelled E.164 phone number. */
export interface SeedPhone {
  readonly label: string;
  readonly number: string;
}

/** A theater of the development seed. */
export interface SeedTheater {
  readonly name: string;
  readonly address: string;
  readonly district: string;
  readonly city: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly transitInfo: string | null;
  readonly parkingInfo: string | null;
  readonly email: string | null;
  readonly showContactsPublic: boolean;
  readonly phones: readonly SeedPhone[];
  readonly facilities: readonly Facility[];
  readonly hours: readonly SeedDayHours[];
  /** Holiday hours this many days after today's cinema date, or none. */
  readonly specialDate: SeedSpecialDate | null;
  /** Uploaded on a theater whose gallery is empty, in order. */
  readonly gallery: readonly SeedGalleryPhoto[];
  /** Published (`active`) by the `publish-theaters` step, or left a draft. */
  readonly publish: boolean;
  /** Base colour of the generated pictures. */
  readonly colour: string;
  /** The cover picture to download, `null` for none; left out, a generated one. */
  readonly coverUrl?: string | null;
  /** Zone prices; left out, `SEED_PRICES`. */
  readonly prices?: SeedPrices;
  /**
   * The halls to create and make active, each a name (a standard hall without a screen size) or
   * a `SeedHall`; left out, only `SEED_HALL_NAME`.
   */
  readonly halls?: readonly (string | SeedHall)[];
  /** 5 digits (#29); left out or null, none. Back-filled on a theater that has none. */
  readonly postalCode?: string | null;
  /** The WhatsApp number, E.164 (#29); left out or null, none. Back-filled likewise. */
  readonly whatsapp?: string | null;
}

/**
 * A gallery photo of a seed theater. A real dataset names a freely licensed picture and credits
 * its author and licence in the caption (#29); left out, the picture is generated.
 */
export interface SeedGalleryPhoto {
  /** At most 120 characters (`chk_theater_photos_caption`). */
  readonly caption: string;
  /** The picture to download, `https://`; left out, a generated one. */
  readonly url?: string;
}

/**
 * A hall of a seed theater with its projection format and screen size (#29 P4). Set on create,
 * and on an existing hall still at the defaults (`standard`, no screen).
 */
export interface SeedHall {
  readonly name: string;
  /** Left out, `standard`. */
  readonly format?: HallFormat;
  /** Metres, at most 2 decimals, 1 to 50; only with `screenHeightMeters`. */
  readonly screenWidthMeters?: number;
  /** Metres, at most 2 decimals, 1 to 50; only with `screenWidthMeters`. */
  readonly screenHeightMeters?: number;
}

/** The format and screen fields of a hall write, only those the dataset sets. */
export interface SeedHallSpec {
  readonly format?: HallFormat;
  readonly screenWidthMeters?: number;
  readonly screenHeightMeters?: number;
}

/** A theater's default price per zone, in piastres. */
export interface SeedPrices {
  readonly front: SeedMoney;
  readonly middle: SeedMoney;
  readonly back: SeedMoney;
}

export interface SeedMoney {
  readonly amount: number;
  readonly currency: string;
}

export interface SeedSpecialDate {
  readonly daysFromToday: number;
  readonly label: string;
  readonly closed: boolean;
  readonly opens?: string;
  readonly closes?: string;
}

/** A person of the development seed. */
export interface SeedPerson {
  readonly fullName: string;
  readonly birthDate: CalendarDate | null;
  readonly birthPlace: string | null;
  readonly nationality: string | null;
  readonly bio: string | null;
  readonly roles: readonly CreditRole[];
  readonly colour: string;
  /** The photo to download, `null` for none; left out, a generated one. */
  readonly photoUrl?: string | null;
}

/** A credit of a seed movie, by person name. */
export interface SeedCredit {
  readonly person: string;
  readonly role: CreditRole;
  readonly characterName?: string;
}

/** A YouTube video of a seed movie. */
export interface SeedVideo {
  readonly youtubeId: string;
  readonly title: string;
  readonly kind: VideoKind;
  readonly durationSeconds: number | null;
}

/** A photo of a seed movie; the first still becomes the backdrop. */
export interface SeedMoviePhoto {
  readonly kind: MoviePhotoKind;
  readonly caption: string;
  /** The picture to download; left out, a generated one. */
  readonly url?: string;
}

/** The status a seed movie ends in. */
export type SeedMovieStatus = 'draft' | 'coming_soon' | 'now_showing';

/** The exact size, in pixels, a seed picture is uploaded at. */
export interface SeedImageSize {
  readonly width: number;
  readonly height: number;
}

/** A movie of the development seed. */
export interface SeedMovie {
  readonly title: string;
  readonly status: SeedMovieStatus;
  readonly synopsis: string;
  readonly runtimeMinutes: number;
  /** The release date, this many days from today (negative: in the past). */
  readonly releaseInDays: number;
  /** A fixed release date, which `releaseInDays` then gives way to (real datasets). */
  readonly releaseDate?: CalendarDate;
  /** `null` leaves the catalog's default (`12+`): a film not yet rated by the censor. */
  readonly ageRating: AgeRating | null;
  readonly language: string;
  readonly country: string;
  readonly productionCompany: string | null;
  readonly budgetLabel: string | null;
  readonly filmingLocations: string | null;
  /**
   * The rating score out of 10, one decimal (#29); left out, none. Set on create, and on an
   * existing movie whose score is still empty.
   */
  readonly rating?: number;
  /** Where the score comes from, such as "elCinema users"; only with a `rating`. */
  readonly ratingSource?: string;
  /** Genre slugs, in display order. */
  readonly genres: readonly string[];
  readonly videos: readonly SeedVideo[];
  readonly photos: readonly SeedMoviePhoto[];
  readonly credits: readonly SeedCredit[];
  /** The home carousel position (with the first video as the hero), or none. */
  readonly featuredPosition: number | null;
  readonly colour: string;
  /** The poster to download, `null` for none; left out, a generated one. */
  readonly posterUrl?: string | null;
}

/**
 * A showtime slot of the development seed: a theater's `hall` shows `movie` at `startTime`
 * (`HH:mm`; `00:00`–`05:59` is after midnight) on each of the next cinema dates it fits.
 */
export interface SeedShowtimeSlot {
  readonly theater: string;
  /** One of the theater's `halls`; left out, `SEED_HALL_NAME`. */
  readonly hall?: string;
  readonly startTime: string;
  /** The title of a Now showing seed movie. */
  readonly movie: string;
}

/** A named set of seed data: what `SEED_DATASET` picks. */
export interface SeedDataset {
  readonly name: string;
  readonly theaters: readonly SeedTheater[];
  readonly people: readonly SeedPerson[];
  readonly movies: readonly SeedMovie[];
  readonly showtimes: readonly SeedShowtimeSlot[];
}

/** What one step did: how many things it created and how many it found already there. */
export interface SeedStepResult {
  readonly created: number;
  readonly kept: number;
}

/** One step of `npm run seed`. Steps run in order and each one is idempotent. */
export interface SeedStep {
  readonly name: string;
  run(context: SeedContext): Promise<SeedStepResult>;
}

/** What the steps share: the signed-in admin API, today's date and the ids found so far. */
export interface SeedContext {
  readonly api: SeedApi;
  readonly dataset: SeedDataset;
  readonly today: CalendarDate;
  readonly theaterIds: Map<string, number>;
  /** The halls of each published theater, by `hallKey(theater, hall)`. */
  readonly hallIds: Map<string, number>;
  readonly personIds: Map<string, number>;
  readonly movieIds: Map<string, number>;
}

/** A multipart upload: the text fields and one image file. */
export interface SeedUpload {
  readonly fields: Readonly<Record<string, string>>;
  readonly file: Buffer;
  readonly filename: string;
}

/** The admin HTTP API as the seed calls it. */
export interface SeedApi {
  get<T>(path: string): Promise<T>;
  write<T>(method: SeedWriteMethod, path: string, body: unknown): Promise<T>;
  upload<T>(method: 'POST' | 'PUT', path: string, upload: SeedUpload): Promise<T>;
}

export type SeedWriteMethod = 'POST' | 'PUT' | 'PATCH';

/** A failed API call: the status and the error code of the response, never its values. */
export interface SeedApiFailure {
  readonly status: number;
  readonly code: string | null;
}

/** The parts of admin responses the seed reads. */
export interface SeedPage<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}

/** A created row, as the admin create routes answer it (only the id is read). */
export interface SeedCreatedRow {
  readonly id: number;
}

/** A genre of `GET /genres`. */
export interface SeedGenreRow {
  readonly id: number;
  readonly slug: string;
}

/** The part of a staff sign-in the seed reads. */
export interface SeedSignIn {
  readonly accessToken: string;
  readonly kind: 'customer' | 'staff';
}

export interface SeedNamedRow {
  readonly id: number;
  readonly name: string;
}

export interface SeedTitledRow {
  readonly id: number;
  readonly title: string;
}

/** A `GET /admin/movies` row as the featured step reads it: who holds which carousel position. */
export interface SeedFeaturedRow {
  readonly id: number;
  readonly featuredPosition: number | null;
}

export interface SeedPersonRow {
  readonly id: number;
  readonly fullName: string;
  readonly photo: unknown;
}

/** A hall of `GET /admin/theaters/{id}/halls` (and the create answer), as the seed reads it. */
export interface SeedHallRow {
  readonly id: number;
  readonly name: string;
  readonly status: string;
  readonly format: string;
  readonly screenWidthMeters: number | null;
  readonly screenHeightMeters: number | null;
}

export interface SeedAdminTheater {
  readonly id: number;
  readonly status: string;
  readonly postalCode: string | null;
  readonly whatsapp: string | null;
  readonly phones: readonly unknown[];
  readonly facilities: readonly string[];
  readonly hours: readonly unknown[];
  readonly specialDates: readonly unknown[];
  readonly defaultPrices: unknown;
  readonly cover: unknown;
  /** The gallery, in order. */
  readonly photos: readonly SeedAdminPhoto[];
}

/** A gallery photo of `GET /admin/theaters/{id}`, as the seed reads it. */
export interface SeedAdminPhoto {
  readonly caption: string | null;
}

export interface SeedAdminMovie {
  readonly id: number;
  readonly status: string;
  readonly rating: number | null;
  readonly poster: unknown;
  readonly backdropPhotoId: number | null;
  readonly heroVideoId: number | null;
  readonly featuredPosition: number | null;
  readonly photos: readonly { readonly id: number; readonly kind: string }[];
  readonly videos: readonly { readonly id: number; readonly youtubeId: string }[];
  readonly credits: readonly unknown[];
}

/** A showtime of the admin timeline, as the seed reads it. */
export interface SeedTimelineShowtime {
  readonly hall: { readonly id: number };
  readonly cinemaDate: CalendarDate;
  readonly startTime: string;
}

/** A showtime of the admin list, as the `sales` step reads it. */
export interface SeedSalesShowtime {
  readonly id: number;
  readonly hall: { readonly id: number };
  readonly seatCapacity: number;
  readonly hasStarted: boolean;
}

/** A hall's layout, as the `sales` step reads it to name its seats. */
export interface SeedHallLayout {
  readonly seatsPerRow: number;
  readonly rows: readonly { readonly label: string }[];
  readonly seatMarks: readonly { readonly rowLabel: string; readonly seatNumber: number }[];
}

/** A showtime's taken seats, as the `sales` step reads them. */
export interface SeedSeatSnapshot {
  readonly availableCount: number;
  readonly seats: readonly { readonly label: string }[];
}

/** A counter hold, as the `sales` step reads it. */
export interface SeedCounterHold {
  readonly reference: string;
}

/** One date of the dry run's answer, as the seed reads it. */
export interface SeedDateCheck {
  readonly cinemaDate: CalendarDate;
  readonly result: string;
}

export interface SeedShowtimeCheck {
  readonly results: readonly SeedDateCheck[];
}

export interface SeedShowtimeBatch {
  readonly createdCount: number;
}

/** Why the seed refuses to run here; empty when it may. */
export type SeedRefusals = readonly string[];

/** Where `npm run seed:remote` signs in and seeds. */
export interface RemoteSeedTarget {
  /** The deployed API's base URL, ending in `/api/v1`, with no trailing slash. */
  readonly baseUrl: string;
  readonly email: string;
  readonly password: string;
}

/** What `npm run seed:remote` would do: a target only when nothing refused it. */
export interface RemoteSeedPlan {
  readonly refusals: SeedRefusals;
  readonly target: RemoteSeedTarget | null;
}

/** The one field of `GET /home` the remote seed reads: the server's cinema date. */
export interface SeedHomeDate {
  readonly cinemaDate: CalendarDate;
}
