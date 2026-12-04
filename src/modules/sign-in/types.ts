import type { CustomerSession } from '../customers/types';
import type { StaffSignInResult } from '../staff/types';

/** `POST /auth/sessions`: one form for every account. */
export interface SignInInput {
  readonly email: string;
  readonly password: string;
  /** "Remember me": a 30-day session instead of 1 day. */
  readonly rememberMe: boolean;
}

/** Who signed in: a customer (the website) or a staff member (the dashboard). */
export type SignInResult =
  | { readonly kind: 'customer'; readonly session: CustomerSession }
  | { readonly kind: 'staff'; readonly session: StaffSignInResult };
