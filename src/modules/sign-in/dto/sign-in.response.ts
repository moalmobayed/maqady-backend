import { ApiProperty } from '@nestjs/swagger';
import { TOKEN_AUDIENCES } from '../../../common/auth/enums';
import type { TokenAudience } from '../../../common/auth/types';
import { SessionTokensResponse } from '../../auth/dto/session-tokens.response';
import { customerTokensResponseOf } from '../../customers/dto/customer-session.response';
import { CustomerProfileResponse } from '../../customers/dto/customer-profile.response';
import { sessionTokensResponseOf } from '../../staff/dto/staff-session.response';
import { StaffProfileResponse } from '../../staff/dto/staff-profile.response';
import type { SignInResult } from '../types';

/** A sign-in: the token pair, which kind of account signed in, and who. */
export class SignInResponse extends SessionTokensResponse {
  @ApiProperty({
    enum: TOKEN_AUDIENCES,
    enumName: 'AccountKind',
    nullable: false,
    example: 'customer',
    description:
      'Who signed in: `customer` (go on in the website; refresh at `POST /auth/tokens`) or `staff` (open the dashboard; refresh at `POST /admin/auth/tokens`).',
  })
  kind!: TokenAudience;

  @ApiProperty({
    type: () => CustomerProfileResponse,
    nullable: true,
    description: 'The customer, as `GET /me` returns it; null for staff.',
  })
  customer!: CustomerProfileResponse | null;

  @ApiProperty({
    type: () => StaffProfileResponse,
    nullable: true,
    description: 'The staff member, as `GET /admin/me` returns it; null for a customer.',
  })
  staff!: StaffProfileResponse | null;

  static from(result: SignInResult): SignInResponse {
    if (result.kind === 'customer') {
      return Object.assign(new SignInResponse(), {
        ...customerTokensResponseOf(result.session.tokens),
        kind: result.kind,
        customer: CustomerProfileResponse.from(result.session.customer),
        staff: null,
      });
    }
    return Object.assign(new SignInResponse(), {
      ...sessionTokensResponseOf(result.session.tokens),
      kind: result.kind,
      customer: null,
      staff: StaffProfileResponse.from(result.session.member),
    });
  }
}
