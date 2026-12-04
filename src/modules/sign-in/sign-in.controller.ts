import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/access.decorators';
import { NoIdempotencyStorage } from '../../common/idempotency/idempotency.decorators';
import { RateLimit } from '../../common/rate-limit/rate-limit.decorators';
import {
  ApiErrorResponses,
  REQUEST_ID_RESPONSE_HEADER,
} from '../../common/swagger/error-responses';
import { SignInRequest } from './dto/sign-in.request';
import { SignInResponse } from './dto/sign-in.response';
import { SignInService } from './sign-in.service';

@ApiTags('Auth')
@Controller('auth')
export class SignInController {
  constructor(private readonly signIns: SignInService) {}

  @Post('sessions')
  @Public()
  @RateLimit('signInEmail', 'signInIp')
  @NoIdempotencyStorage()
  @ApiOperation({
    summary: 'Sign in (customers and staff)',
    description:
      'Public: the one sign-in form, for customers (`/login`, standalone or in the booking flow) and staff alike. Returns a token pair, `kind` (`customer` or `staff`) and who signed in; send staff to the dashboard.\n\n- A staff member and a customer account with the same email and password: staff wins.\n- A wrong password and an unknown email both answer `INVALID_CREDENTIALS`; the answer never says which, nor which kind of account the email has. So does an invited member who has not set a password.\n- A blocked customer with the right password gets `ACCOUNT_BLOCKED` (show the "Account blocked" screen); a deactivated staff member, `ACCOUNT_DEACTIVATED`.\n- The access token lasts 1 day. The session lasts 30 days with `rememberMe: true` and 1 day without, however often it is refreshed. Refresh at `POST /auth/tokens` for a customer and `POST /admin/auth/tokens` for staff.\n- Limited to 5 attempts per minute per address and email, and 20 per minute per address (`RATE_LIMITED`, "too many attempts").\n- Responses carry credentials, so `Idempotency-Key` is ignored and nothing is stored. A repeated sign-in opens a second session.',
  })
  @ApiBody({ type: SignInRequest })
  @ApiCreatedResponse({
    type: SignInResponse,
    description: 'Signed in',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses(
    'VALIDATION_FAILED',
    'INVALID_CREDENTIALS',
    'ACCOUNT_BLOCKED',
    'ACCOUNT_DEACTIVATED',
  )
  async signIn(@Body() body: SignInRequest): Promise<SignInResponse> {
    return SignInResponse.from(
      await this.signIns.signIn({
        email: body.email,
        password: body.password,
        rememberMe: body.rememberMe ?? false,
      }),
    );
  }
}
