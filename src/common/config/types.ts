import type { RateLimitsConfig } from '../rate-limit/types';
import type { EMAIL_DRIVERS, LOG_LEVELS, STORAGE_DRIVERS } from './enums';

export type LogLevel = (typeof LOG_LEVELS)[number];

export type EmailDriver = (typeof EMAIL_DRIVERS)[number];

export type StorageDriver = (typeof STORAGE_DRIVERS)[number];

export interface DatabaseConfig {
  /** Postgres connection URL (Supabase: the session pooler, port 5432). */
  readonly url: string;
  /** Schema that holds every table; first on the connection's search_path. */
  readonly schema: string;
}

/** Signing secrets for access tokens, one per audience (design §10.2). Base64 text. */
export interface AuthConfig {
  readonly customerTokenSecret: string;
  readonly staffTokenSecret: string;
}

/** Keys for data encrypted at rest (design §14.1). Base64 text of 32 bytes each. */
export interface EncryptionConfig {
  /** Encrypts and decrypts. */
  readonly key: string;
  /** The key before the last rotation: decrypts only. */
  readonly previousKey?: string;
}

/** Tickets (design §7.9): the key that signs QR payloads. Base64 text of at least 32 bytes. */
export interface TicketsConfig {
  readonly qrSigningKey: string;
}

/**
 * How email is sent (ADR 0004). `simulated` records every email as sent without contacting
 * anyone (local runs, CI); `resend` sends through Resend's HTTP API; `gmail` sends through a
 * Gmail account over SMTP, for when there is no domain to verify with Resend.
 */
export type EmailConfig =
  | { readonly driver: 'simulated' }
  | {
      readonly driver: 'resend';
      /** Resend API key; never logged. */
      readonly apiKey: string;
      /** `addr@domain` or `Name <addr@domain>`, on the domain verified in Resend. */
      readonly from: string;
    }
  | {
      readonly driver: 'gmail';
      /** The Gmail account that sends, `account@gmail.com`. */
      readonly user: string;
      /** Its 16-letter app password, spaces removed; never logged. */
      readonly appPassword: string;
      /** `Maqady <account@gmail.com>`. */
      readonly from: string;
    };

/** Supabase Storage (design §9): a public-read bucket, written with the service role key. */
export interface SupabaseStorageConfig {
  readonly driver: 'supabase';
  /** The project URL, an origin such as `https://abcd.supabase.co`. */
  readonly supabaseUrl: string;
  /** Server-side only; never logged, never sent to the browser. */
  readonly serviceRoleKey: string;
  readonly bucket: string;
}

/** A local directory the app serves read-only under `/media` (development and tests). */
export interface LocalStorageConfig {
  readonly driver: 'local';
  /** Absolute path of the directory that holds the files. */
  readonly directory: string;
  /** Public URL of that directory, no trailing slash, for example `http://localhost:3000/media`. */
  readonly publicBaseUrl: string;
}

/** Where uploaded images go (`STORAGE_DRIVER`). */
export type StorageConfig = SupabaseStorageConfig | LocalStorageConfig;

/** The live seat map's admission limits (design §10.6, §12). */
export interface SeatMapConfig {
  /** Open WebSocket connections one client address may hold. */
  readonly connectionsPerIp: number;
  /** Showtimes one connection may subscribe to at once. */
  readonly subscriptionsPerConnection: number;
}

/** The validated environment, built once at boot by `loadConfig()`. */
export interface AppConfig {
  readonly port: number;
  readonly logLevel: LogLevel;
  /** Exact origins the browser may call from, for example `https://maqady.example`. */
  readonly corsOrigins: readonly string[];
  readonly database: DatabaseConfig;
  readonly auth: AuthConfig;
  readonly encryption: EncryptionConfig;
  readonly tickets: TicketsConfig;
  readonly rateLimits: RateLimitsConfig;
  readonly seatMap: SeatMapConfig;
  /** Where links in emails point, without a trailing slash, for example `https://maqady.example`. */
  readonly frontendBaseUrl: string;
  readonly email: EmailConfig;
  readonly storage: StorageConfig;
}

/** How long a base64 secret must decode to: at least `minBytes`, or exactly `exactBytes`. */
export interface SecretRule {
  readonly minBytes?: number;
  readonly exactBytes?: number;
}
