import { Body, Controller, Get, Header, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal, Staff } from '../../common/auth/access.decorators';
import type { StaffPrincipal } from '../../common/auth/types';
import {
  ApiErrorResponses,
  REQUEST_ID_RESPONSE_HEADER,
} from '../../common/swagger/error-responses';
import { BookingResponseMapper } from './booking-response.mapper';
import { PRIVATE_CACHE_CONTROL, SCAN_OPENS_MINUTES_BEFORE_START } from './bookings.constants';
import { GateDayQuery } from './dto/gate-day.query';
import { GateDayResponse, GateTheaterListResponse } from './dto/gate-day.response';
import { GateDayService } from './gate-day.service';
import { ScanResultResponse } from './dto/scan-result.response';
import { ScanRequest } from './dto/scan.request';
import { ScanService } from './scan.service';
import { SettleFirst } from './settle-first.decorator';
import type { ScanInput } from './types';

/** Ticket scanning at the entrance (design §7.9, §11; PRD "Scan tickets"). Both staff roles. */
@ApiTags('Admin: scans')
@Controller('admin/scans')
export class ScansController {
  constructor(
    private readonly scans: ScanService,
    private readonly gateDays: GateDayService,
    private readonly mapper: BookingResponseMapper,
  ) {}

  @Get('theaters')
  @Staff()
  @Header('Cache-Control', PRIVATE_CACHE_CONTROL)
  @ApiOperation({
    summary: 'The theaters a scanner can stand in',
    description:
      'Staff (box office or admin): the Scan tickets screen\'s "Cinema" picker. Every published theater, `active` or `sales_paused` (a paused theater\'s sold tickets are still scanned), by name; never a draft. Not paged: a short, bounded list. Never cached (`Cache-Control: private, no-store`).',
  })
  @ApiOkResponse({
    type: GateTheaterListResponse,
    description: 'The theaters',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  async theaters(): Promise<GateTheaterListResponse> {
    return this.mapper.gateTheaters(await this.gateDays.theaters());
  }

  @Get('today')
  @Staff()
  @Header('Cache-Control', PRIVATE_CACHE_CONTROL)
  @ApiOperation({
    summary: "The scanner's day: today's showtimes and the latest check-ins",
    description: `Staff (box office or admin): what the Scan tickets screen shows around the scanner, for the theater the entrance belongs to, on the cinema date now (06:00 to 06:00 Cairo time).\n\n- \`showtimes\`: the theater's scheduled showtimes that date, by start (cancelled ones left out), each with \`seatsSold\` and \`seatsAdmitted\` (the Admitted and Still to arrive figures) and \`scanOpensAt\` (${SCAN_OPENS_MINUTES_BEFORE_START} minutes before the start). Send one of their ids as \`showtimeId\` to \`POST /admin/scans\` to check one showtime only.\n- \`recent\`: the latest 20 bookings admitted for those showtimes, newest first, with who scanned them. Refused scans are not stored.\n\nAn unknown \`theaterId\`: \`NOT_FOUND\`. Never cached (\`Cache-Control: private, no-store\`).`,
  })
  @ApiOkResponse({
    type: GateDayResponse,
    description: "The scanner's day",
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses('VALIDATION_FAILED', 'NOT_FOUND')
  async today(@Query() query: GateDayQuery): Promise<GateDayResponse> {
    return this.mapper.gateDay(await this.gateDays.today(query.theaterId));
  }

  @Post()
  @Staff()
  @SettleFirst('booking', 'body')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Scan a ticket at the entrance',
    description: `Staff (box office or admin): the Scan tickets screen. Send the theater the entrance belongs to and the ticket: \`code\`, the QR code's text as the camera read it, or \`reference\`, typed by hand when the camera fails. No \`Idempotency-Key\` is needed: a scan is naturally idempotent (a repeat answers \`ALREADY_USED\`).\n\nEvery ticket outcome is \`200\` with a \`result\`, never an error:\n\n- \`VALID\` ("Valid · Admits n"): the booking is checked in now, once for all its seats (one QR code admits the whole booking).\n- \`ALREADY_USED\` ("Already used at 19:12"): checked in before, at \`checkedInAt\`.\n- \`WRONG_SHOWTIME\` with \`reason\`: \`other_theater\`, \`other_showtime\` (the gate checks one \`showtimeId\` and the ticket is for another), \`cancelled\`, \`not_open_yet\` (scanning opens ${SCAN_OPENS_MINUTES_BEFORE_START} minutes before the start) or \`ended\` (it closes when the showtime ends).\n- \`NOT_VALID\` with \`reason\`: \`refunded\`, \`not_paid\` (a hold), or \`replaced\` (an older QR code, voided by an edit).\n- \`NOT_FOUND\`: not a Maqady ticket (another QR code, a tampered or forged one: the signature is verified) or no such reference.\n- \`CONFIRM_REQUIRED\`: a typed reference. The booking is shown (showtime, seats, contact name) but nobody is admitted: compare it with the customer, then send the same reference with \`confirm: true\` to check it in. The reference alone admits nobody. A typed reference's due online payment is settled first, so a booking paid with a slow method reads as paid.\n\nThe checks run in that order: theater, cancellation, payment, QR version, the gate's showtime, window, then the earlier scan. Two scans of one ticket at once admit it exactly once. A check-in is recorded in the activity log with the member who scanned it. An unknown \`theaterId\`: \`NOT_FOUND\` (an error).`,
  })
  @ApiBody({ type: ScanRequest })
  @ApiOkResponse({
    type: ScanResultResponse,
    description: 'The scan result',
    headers: REQUEST_ID_RESPONSE_HEADER,
  })
  @ApiErrorResponses('VALIDATION_FAILED', 'NOT_FOUND')
  async scan(
    @CurrentPrincipal() principal: StaffPrincipal,
    @Body() body: ScanRequest,
  ): Promise<ScanResultResponse> {
    return this.mapper.scanResult(await this.scans.scan(principal, scanInputOf(body)));
  }
}

/** The validated request, as the service takes it: a QR code, or a typed reference. */
function scanInputOf(body: ScanRequest): ScanInput {
  const showtimeId = body.showtimeId ?? null;
  if (body.code !== undefined) {
    return { theaterId: body.theaterId, showtimeId, via: 'qr', code: body.code };
  }
  return {
    theaterId: body.theaterId,
    showtimeId,
    via: 'reference',
    reference: body.reference!,
    confirm: body.confirm === true,
  };
}
