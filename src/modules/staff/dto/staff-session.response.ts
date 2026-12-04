import { formatCairoIso } from '../../../common/time/time';
import { SessionTokensResponse } from '../../auth/dto/session-tokens.response';
import type { StaffTokens } from '../types';

/** A staff token pair as the refresh route answers it. */
export function sessionTokensResponseOf(tokens: StaffTokens): SessionTokensResponse {
  return Object.assign(new SessionTokensResponse(), tokenFields(tokens));
}

function tokenFields(tokens: StaffTokens): SessionTokensResponse {
  return {
    accessToken: tokens.accessToken,
    accessTokenExpiresAt: formatCairoIso(tokens.accessTokenExpiresAt),
    refreshToken: tokens.refreshToken,
    refreshTokenExpiresAt: formatCairoIso(tokens.refreshTokenExpiresAt),
  };
}
