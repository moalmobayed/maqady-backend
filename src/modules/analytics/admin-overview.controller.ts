import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Admin, CurrentPrincipal } from '../../common/auth/access.decorators';
import type { StaffPrincipal } from '../../common/auth/types';
import {
  ApiErrorResponses,
  REQUEST_ID_RESPONSE_HEADER,
} from '../../common/swagger/error-responses';
import { AdminOverviewQuery } from './dto/admin-overview.query';
import { AdminOverviewResponse } from './dto/admin-overview.response';
import { OverviewResponseMapper } from './overview-response.mapper';
import { OverviewService } from './overview.service';

/**
 * The admin Overview `/admin` (PRD A1; design §11, §13.3), admins only. Its "Needs attention"
 * list is the bell's (`GET /admin/alerts`), embedded in the same scope.
 */
@ApiTags('Admin: overview')
@Controller('admin/overview')
export class AdminOverviewController {
  constructor(
    private readonly overview: OverviewService,
    private readonly mapper: OverviewResponseMapper,
  ) {}

  @Get()
  @Admin()
  @ApiOperation({
    summary: 'The Overview of a period',
    description:
      'Admins only (a box office token is `FORBIDDEN`): every number of the Overview (PRD A1) for a period of cinema days (06:00 to 06:00 Cairo time) and all theaters or one (`theaterId`). Computed now from the bookings, showtimes and payments, after settling due slow payments; nothing is cached.\n\n- Period: `period=today|7d|30d` (the server decides today\'s cinema day), or `dateFrom` / `dateTo` (inclusive, at most 366 days), never both; neither is the last 7 cinema days.\n- `kpis`: Revenue (totals of Confirmed and Completed bookings, on the cinema day of their showtime; a refunded booking drops out), Tickets sold (their seats), Occupancy (tickets ÷ seats on sale of the scheduled showtimes), Avg. ticket (revenue ÷ tickets) and Counter share (the money taken at the box office ÷ all of it). Each card has `previous` and `change` against `comparison`: a single day against the same weekday last week, a longer period against the days just before it.\n- Scope: no `theaterId` is all theaters (`theater` is null); `theaterId=<id>` is that one theater (`theater` is `{ id, name }`). One theater or all; there is no multi-theater filter.\n- `byTheater` ("Revenue by theater" with Online / Counter and VS PREV), `byHall` (with `theaterId` only), `byFormat` ("Revenue by format": by the hall\'s screen format, with its share), `paymentMethods` (`card` and `wallet` are online on the website; `cash` and `card_terminal` are taken at the box office), `topMovies` (5), `heatmap` (weekday 1 Monday … 7 Sunday of the cinema date × the showtime\'s Cairo start time: `before_15` 06:00–14:59, `15_18` 15:00–17:59, `18_21` 18:00–20:59, `21_24` 21:00–23:59, `after_midnight` 00:00–05:59 of the same cinema day; % of seats sold), `revenueTrend` (the 30 cinema days ending on `dateTo`, per theater), `tonight` (every one of today\'s scheduled showtimes not yet ended, started ones included, whatever the period; `total` is how many), `needsAttention` (the bell\'s alerts in scope, with your read state).\n- Ratios have 4 decimals (0.4567 is 45.67%) and are null when there is nothing to divide by; money is piastres.\n- "Export CSV" follows (U19).\n- `period` with dates, a bad date, `dateTo` before `dateFrom` or over 366 days: `VALIDATION_FAILED`. An unknown `theaterId`: `NOT_FOUND`.',
  })
  @ApiOkResponse({
    type: AdminOverviewResponse,
    description: 'The Overview',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses('VALIDATION_FAILED', 'NOT_FOUND', 'SERVICE_UNAVAILABLE')
  async getOverview(
    @CurrentPrincipal() principal: StaffPrincipal,
    @Query() query: AdminOverviewQuery,
  ): Promise<AdminOverviewResponse> {
    return this.mapper.overview(
      await this.overview.read(
        {
          period: query.period,
          dateFrom: query.dateFrom,
          dateTo: query.dateTo,
          theaterId: query.theaterId,
        },
        principal.id,
      ),
    );
  }
}
