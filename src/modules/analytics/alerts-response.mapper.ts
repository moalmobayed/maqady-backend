import { Injectable } from '@nestjs/common';
import { formatCairoIso } from '../../common/time/time';
import { NamedRefResponse } from '../bookings/dto/booking-showtime.response';
import {
  AdminAlertPageResponse,
  AdminAlertResponse,
  AlertReadResultResponse,
  FailedPaymentsAlertResponse,
  HallGapAlertResponse,
  LowSalesAlertResponse,
  LowSalesShowtimeResponse,
} from './dto/admin-alert.response';
import type { AlertPage, AlertReadResult, LowSalesShowtime, NamedRef, StaffAlert } from './types';

/** Response DTOs of the bell (U17): times in Cairo ISO. */
@Injectable()
export class AlertsResponseMapper {
  page(page: AlertPage): AdminAlertPageResponse {
    return Object.assign(new AdminAlertPageResponse(), {
      items: page.items.map((alert) => this.alert(alert)),
      nextCursor: page.nextCursor,
      total: page.total,
      unreadCount: page.unreadCount,
      cinemaDate: page.cinemaDate,
      serverTime: formatCairoIso(page.serverTime),
    });
  }

  alert(alert: StaffAlert): AdminAlertResponse {
    return Object.assign(new AdminAlertResponse(), {
      key: alert.key,
      kind: alert.kind,
      cinemaDate: alert.cinemaDate,
      title: alert.title,
      read: alert.read,
      readAt: alert.readAt === null ? null : formatCairoIso(alert.readAt),
      failedPayments:
        alert.failedPayments === null
          ? null
          : Object.assign(new FailedPaymentsAlertResponse(), {
              count: alert.failedPayments.count,
            }),
      lowSales:
        alert.lowSales === null
          ? null
          : Object.assign(new LowSalesAlertResponse(), {
              ...toLowSalesShowtime(alert.lowSales),
              theater: toNamedRef(alert.lowSales.theater),
              showtimeCount: alert.lowSales.showtimeCount,
              showtimes: alert.lowSales.showtimes.map(toLowSalesShowtime),
            }),
      hallGap:
        alert.hallGap === null
          ? null
          : Object.assign(new HallGapAlertResponse(), {
              hall: toNamedRef(alert.hallGap.hall),
              theater: toNamedRef(alert.hallGap.theater),
              hallCount: alert.hallGap.hallCount,
              halls: alert.hallGap.halls.map(toNamedRef),
              dates: [...alert.hallGap.dates],
            }),
    });
  }

  readResult(result: AlertReadResult): AlertReadResultResponse {
    return Object.assign(new AlertReadResultResponse(), {
      markedCount: result.markedCount,
      unreadCount: result.unreadCount,
      total: result.total,
    });
  }
}

function toNamedRef(ref: NamedRef): NamedRefResponse {
  return Object.assign(new NamedRefResponse(), { id: ref.id, name: ref.name });
}

function toLowSalesShowtime(showtime: LowSalesShowtime): LowSalesShowtimeResponse {
  return Object.assign(new LowSalesShowtimeResponse(), {
    showtimeId: showtime.showtimeId,
    startsAt: formatCairoIso(showtime.startsAt),
    movie: toNamedRef(showtime.movie),
    hall: toNamedRef(showtime.hall),
    ticketsSold: showtime.ticketsSold,
    seatCapacity: showtime.seatCapacity,
    soldShare: showtime.soldShare,
  });
}
