import type { ModuleMetadata } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Knex } from 'knex';
import type { DestinationStream } from 'pino';
import type { WebSocket } from 'ws';
import type request from 'supertest';
import type { AccessLevel, Principal, StaffRole } from '../../src/common/auth/types';
import type { AppConfig } from '../../src/common/config/types';
import type { AppError } from '../../src/common/errors/app-error';
import type { Clock } from '../../src/common/time/clock';
import type { OutgoingEmail, SendOutcome } from '../../src/modules/messaging/types';

export interface TestAppOptions {
  /** Defaults to `buildTestConfig()`: the test database, silent logs. */
  readonly config?: AppConfig;
  /** Extra modules, such as the test-only probe routes. */
  readonly imports?: ModuleMetadata['imports'];
  /** Capture log lines instead of discarding them. */
  readonly logDestination?: DestinationStream;
  /** Truncate data on start and close (default true). Off for an app with no database. */
  readonly resetData?: boolean;
  /** Replaces the app's `Clock`, for tests that move time. */
  readonly clock?: Clock;
  /**
   * Replaces providers by token: a genuinely external service at its adapter boundary (the email
   * sender), or a real provider switched off, such as `REAL_RESOLVERS_OFF`. Never a service,
   * repository or datastore of ours standing in for real behaviour.
   */
  readonly overrides?: readonly ProviderOverride[];
}

/** One provider replaced in the test app. */
export interface ProviderOverride {
  readonly provide: abstract new (...args: never[]) => unknown;
  readonly useValue: unknown;
}

/** How `RecordingEmailSender` answers one email. */
export type EmailResponder = (email: OutgoingEmail) => SendOutcome;

/** The parameters of the test template `test.one_time_link`. */
export interface OneTimeLinkParams {
  readonly name: string;
  readonly token: string;
}

/** The parameters of the test template `test.sms_notice`. */
export interface SmsNoticeParams {
  readonly text: string;
}

/** A `messages` row as the integration tests read it back. */
export interface StoredMessage {
  readonly id: number;
  readonly channel: string;
  readonly template: string;
  readonly recipient: string;
  readonly subject: string | null;
  readonly body_text: string;
  readonly body_html: string | null;
  readonly status: string;
  readonly attempts: number;
  readonly last_error_code: string | null;
  readonly next_attempt_at: Date | null;
  readonly payload_ciphertext: string | null;
  readonly provider_message_id: string | null;
  readonly sent_at: Date | null;
  readonly related_customer_id: number | null;
  readonly related_staff_user_id: number | null;
  readonly related_booking_id: number | null;
  readonly created_at: Date;
  readonly updated_at: Date;
}

/** A staff member `createStaffMember()` made, with the password it set. */
export interface CreatedStaffMember {
  readonly id: number;
  readonly email: string;
  readonly password: string;
  readonly role: StaffRole;
}

/** What `createStaffMember()` takes; everything but the role has a unique default. */
export interface StaffMemberFixture {
  readonly role: StaffRole;
  readonly email?: string;
  readonly fullName?: string;
  readonly password?: string;
}

/** A signed-in staff member: real tokens from the real sign-in. */
export interface StaffSession {
  readonly staffUserId: number;
  readonly sessionId: number;
  readonly email: string;
  readonly password: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  /** `Bearer <accessToken>`, for `.set('Authorization', …)`. */
  readonly authorization: string;
}

/** One HTTP route of the app, as the Nest router knows it. */
export interface HttpRoute {
  /** `GET`, `POST`, … */
  readonly method: string;
  /** With the global prefix and `:param` placeholders: `/api/v1/admin/staff/:id`. */
  readonly path: string;
  readonly access: AccessLevel | undefined;
  /** `StaffController.listStaff`. */
  readonly handler: string;
}

export interface TestApp {
  readonly app: NestExpressApplication;
  readonly config: AppConfig;
  readonly knex: Knex;
  /** A supertest agent bound to the app's HTTP server. */
  readonly http: () => ReturnType<typeof request>;
  /** Truncates the data the suite wrote, then closes the app. Call it in `afterAll`. */
  readonly close: () => Promise<void>;
}

export interface LogCapture {
  readonly stream: DestinationStream;
  /** Every line written so far, parsed. */
  readonly entries: () => Record<string, unknown>[];
  /** Every line written so far, as raw text. */
  readonly text: () => string;
}

/** What a test principal resolver answers for one session: a principal, gone, or an error. */
export type ResolverEntry = Principal | AppError | null;

/** What `fakeContext()` builds a unit-test `ExecutionContext` from. */
export interface FakeContextOptions {
  readonly type?: 'http' | 'ws' | 'rpc';
  readonly request?: object;
  readonly response?: object;
  readonly handler?: (...args: never[]) => unknown;
  readonly controller?: abstract new (...args: never[]) => unknown;
}

/** What `registerCustomer()` takes; everything has a unique or fixed default. */
export interface CustomerFixture {
  readonly email?: string;
  readonly fullName?: string;
  readonly password?: string;
}

/** A signed-in customer: real tokens from the real registration or sign-in. */
export interface CustomerSessionFixture {
  readonly customerId: number;
  readonly sessionId: number;
  readonly email: string;
  readonly password: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  /** `Bearer <accessToken>`, for `.set('Authorization', …)`. */
  readonly authorization: string;
}

/** A response body of the catalog fixtures: a movie or a person, by id. */
export type CatalogBody = { readonly id: number } & Readonly<Record<string, unknown>>;

/** What `createPublishedMovie()` takes; everything has a default. */
export interface CatalogMovieFixture {
  readonly title?: string;
  readonly status?: 'coming_soon' | 'now_showing';
  readonly synopsis?: string;
  readonly runtimeMinutes?: number;
  readonly releaseDate?: string;
  readonly ageRating?: string;
  /** Genre slugs, in display order; default `['drama']`. */
  readonly genres?: readonly string[];
  /** Features the movie at this position, with a hero video. */
  readonly featuredPosition?: number;
  readonly heroYoutubeId?: string;
}

/** A theater (12:00–01:00 every day, default prices), an active hall and a Now showing movie. */
export interface SchedulingFixture {
  readonly theaterId: number;
  readonly hallId: number;
  readonly movieId: number;
  readonly movieTitle: string;
  readonly runtimeMinutes: number;
}

/** What `createSchedulingFixture()` may change. */
export interface SchedulingFixtureOptions {
  /** Weekly hours, `everyDay('12:00', '01:00')` by default. */
  readonly days?: readonly Record<string, unknown>[];
  readonly runtimeMinutes?: number;
  /** An existing theater to add the hall to, instead of a new one. */
  readonly theaterId?: number;
}

/** A showtime as `POST /admin/showtimes` and `GET /admin/showtimes/{id}` answer it. */
export type ShowtimeBody = { readonly id: number } & Readonly<Record<string, unknown>>;

/**
 * What `buildShowtimeWorld()` (U8b) set up, by name: theaters (two active, a draft and a paused
 * one), their halls, movies and showtimes of Friday 16 October 2026 and the days after.
 */
export interface ShowtimeWorld {
  readonly theaters: {
    readonly zamalek: number;
    readonly downtown: number;
    readonly draft: number;
    readonly paused: number;
  };
  readonly halls: { readonly zamalek: number; readonly downtown: number };
  readonly movies: {
    readonly lighthouse: number;
    readonly nile: number;
    readonly archived: number;
    readonly comingSoon: number;
    readonly tomorrowOnly: number;
    readonly draftTheaterOnly: number;
    readonly startedOnly: number;
    readonly cancelledOnly: number;
    readonly draft: number;
  };
  readonly showtimes: Readonly<Record<ShowtimeWorldName, number>>;
}

/** The showtimes of `ShowtimeWorld`. */
export type ShowtimeWorldName =
  | 'zEnded'
  | 'zStarted'
  | 'zEvening'
  | 'zCancelled'
  | 'zAfterMidnight'
  | 'zTomorrow'
  | 'zLastDay'
  | 'zTooFar'
  | 'dStarted'
  | 'dNile'
  | 'dLighthouse'
  | 'dArchived'
  | 'dTomorrow'
  | 'draftLighthouse'
  | 'draftOnly'
  | 'pausedLighthouse';
/** A Now showing movie's showtime in a published theater, ready to hold (U10). */
export interface BookableShowtimeFixture extends SchedulingFixture {
  readonly showtimeId: number;
  readonly startsAt: Date;
}

/** What `bookableShowtime()` may change. */
export interface BookableShowtimeOptions {
  /** `2026-10-11` by default. */
  readonly cinemaDate?: string;
  /** `19:30` by default. */
  readonly startTime?: string;
  /** Another showtime in the hall of an earlier fixture, instead of a new theater. */
  readonly fixture?: SchedulingFixture;
}

/** What `holdSeats()` sends besides the seats. */
export interface HoldRequestOptions {
  /** `Bearer …` of a customer; a guest sends none. */
  readonly authorization?: string;
  /** `X-Hold-Token`. */
  readonly holdCode?: string;
  /** `Idempotency-Key`; a new UUID by default. */
  readonly key?: string;
}

/** A message the seat map sent, parsed. */
export interface SeatMapMessage {
  readonly event: string;
  readonly data: Record<string, unknown>;
}

/** A `ws` client of the test app's seat map that waits for messages, never sleeps. */
export interface SeatMapTestClient {
  readonly socket: WebSocket;
  /** Sends `{ event, data }`. */
  send(event: string, data: unknown): void;
  /** The next message not yet taken; fails after `timeoutMs` (default 5 s). */
  next(timeoutMs?: number): Promise<SeatMapMessage>;
  /** Resolves with the close code once the server closes the socket. */
  closed(): Promise<number>;
  /** Messages received but not yet taken by `next()`. */
  pending(): readonly SeatMapMessage[];
  close(): Promise<void>;
}

/** What `customerHold()` may change about the customer it registers (U11). */
export interface CustomerHoldOptions {
  readonly fullName?: string;
  /** Set through `PATCH /me` before the hold, so the hold's contact has a phone. */
  readonly phone?: string;
}

/** A signed-in customer's live hold, made through the real routes (U11). */
export interface CustomerHoldFixture {
  readonly customer: CustomerSessionFixture;
  readonly reference: string;
  readonly bookingId: number;
  /** The `201` body of the hold. */
  readonly hold: Record<string, unknown> & { reference: string; holdExpiresAt: string };
}

/** What `pay()` sends: the method and test token. */
export interface PaymentBody {
  readonly method: string;
  readonly token: string;
}

/** A `payments` row as the checkout suites read it. */
export interface StoredPayment {
  readonly id: number;
  readonly booking_id: number;
  readonly kind: string;
  readonly purpose: string;
  readonly method: string;
  readonly status: string;
  readonly amount: number;
  readonly refund_of_payment_id: number | null;
  readonly provider_idempotency_key: string | null;
  readonly provider_reference: string | null;
  readonly card_brand: string | null;
  readonly card_last4: string | null;
  readonly wallet_type: string | null;
  readonly settles_at: Date | null;
  readonly completed_at: Date | null;
}

/** What `paidOnline()` may change (U14): the customer's name and phone, and the payment. */
export interface PaidOnlineOptions extends CustomerHoldOptions {
  /** Visa unless given. */
  readonly payment?: PaymentBody;
}

/** A new customer's booking paid online (U14's `paidOnline()`). */
export interface PaidOnlineFixture {
  readonly reference: string;
  readonly bookingId: number;
  readonly customerId: number;
  /** The customer's `Bearer` token. */
  readonly authorization: string;
}

/** One page of an uncompressed pdfkit file: its content stream and its fonts by resource name. */
export interface PdfPage {
  readonly content: string;
  readonly fonts: Map<string, string>;
}

/** One painted path of a PDF page, as `pdfPaintedPaths()` reads it. */
export interface PdfPaintedPath {
  /** `f` (fill), `S` (stroke), `B` (both)... */
  readonly paint: string;
  /** The fill and stroke colours in force when it was painted, `#rrggbb`. */
  readonly fill: string;
  readonly stroke: string;
  /** Closed subpaths (`h`) and rectangles (`re`) it holds. */
  readonly subpaths: number;
  readonly rectangles: number;
}
