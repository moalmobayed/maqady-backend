import { Injectable } from '@nestjs/common';
import { TransactionRepository } from '../../common/database/transaction.repository';
import { AppError } from '../../common/errors/app-error';
import { CustomerAuthService } from '../customers/customer-auth.service';
import { StaffAuthService } from '../staff/staff-auth.service';
import type { SignInInput, SignInResult } from './types';

/**
 * The one sign-in for customers and staff (`POST /auth/sessions`), on the two audiences' own
 * sign-ins, so each keeps its checks, audit and session rules.
 *
 * - Staff is tried first, in a savepoint. An active member whose password matches is signed in
 *   as staff, even when a customer account has the same email.
 * - Otherwise the customer sign-in runs. A customer whose password matches is signed in (a
 *   blocked one gets `ACCOUNT_BLOCKED`).
 * - When neither matches, the answer is the staff refusal: `ACCOUNT_DEACTIVATED` for a
 *   deactivated member whose password matched, else `INVALID_CREDENTIALS`.
 *
 * Every refusal costs both scrypt checks, so the timing does not tell which kind of account an
 * email has.
 */
@Injectable()
export class SignInService {
  constructor(
    private readonly staffAuth: StaffAuthService,
    private readonly customerAuth: CustomerAuthService,
    private readonly transactions: TransactionRepository,
  ) {}

  async signIn(input: SignInInput): Promise<SignInResult> {
    return this.transactions.run(async () => {
      let staffRefusal: AppError;
      try {
        const session = await this.transactions.savepoint(() => this.staffAuth.signIn(input));
        return { kind: 'staff', session };
      } catch (error) {
        if (!isStaffRefusal(error)) throw error;
        staffRefusal = error;
      }

      try {
        return { kind: 'customer', session: await this.customerAuth.signIn(input) };
      } catch (error) {
        if (error instanceof AppError && error.code === 'INVALID_CREDENTIALS') throw staffRefusal;
        throw error;
      }
    });
  }
}

function isStaffRefusal(error: unknown): error is AppError {
  return (
    error instanceof AppError &&
    (error.code === 'INVALID_CREDENTIALS' || error.code === 'ACCOUNT_DEACTIVATED')
  );
}
