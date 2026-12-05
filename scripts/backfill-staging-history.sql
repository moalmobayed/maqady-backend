-- Staging only: 30 past cinema days of box-office sales, so the admin Overview's trend chart,
-- 7d/30d periods, last-week comparison and heatmap have history. The seed cannot make these:
-- the API refuses sales on showtimes that already started.
--
-- What it writes, for the egypt-2026 cinemas and halls the daily seed keeps (4 cinemas, Halls 1-4):
--   1. For each of the 30 cinema days before today, a copy of tomorrow's schedule in each such hall
--      (the seed always schedules the next 7 days, so tomorrow is complete), at the same local
--      (Cairo) times. A hall that already has a showtime on that day is skipped.
--   2. Walk-in counter sales on every one of those past showtimes that has none: busier in the
--      evening and on Thursday and Friday (roughly 5-60% full, about a quarter overall), in bookings of 2 to 6 seats,
--      two in three paid in cash and one in three on the card terminal (receipt BACKFILL-<id>),
--      with their seats, seat claims and payments, collected by the first active admin.
--
-- Generated rows, not real sales. Safe to run again: it fills only what is missing. Paste the whole
-- file into the Supabase SQL editor of the staging project and run it once.

DO $$
DECLARE
  backfill_days CONSTANT int := 30;
  theater_names CONSTANT text[] := ARRAY[
    'VOX City Centre Almaza', 'City Stars Cinema', 'Cosmos Cinema', 'VOX Mall of Egypt'];
  hall_names CONSTANT text[] := ARRAY['Hall 1', 'Hall 2', 'Hall 3', 'Hall 4'];
  alphabet CONSTANT text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  app_schema text;
  today date;
  staff_id bigint;
  st record;
  seat record;
  local_start timestamp;
  share int;
  group_size int;
  seats_to_sell int;
  booking_id bigint;
  booking_total int;
  booking_seats_left int;
  booking_no int;
  ref text;
  sold_at timestamptz;
  showtimes_added int;
  showtimes_sold int := 0;
  bookings_added int := 0;
BEGIN
  SELECT n.nspname INTO STRICT app_schema
  FROM pg_class AS c JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE c.relname = 'seat_claims' AND c.relkind = 'r';
  PERFORM set_config('search_path', format('%I, extensions, public', app_schema), true);

  -- The cinema day turns at 06:00 Cairo time.
  today := ((now() AT TIME ZONE 'Africa/Cairo') - interval '6 hours')::date;
  SELECT id INTO STRICT staff_id FROM staff_users
  WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1;

  -- 1. Past copies of tomorrow's schedule.
  INSERT INTO showtimes (movie_id, theater_id, hall_id, starts_at, ends_at, cleaning_ends_at,
                         cinema_date, price_front, price_middle, price_back, currency,
                         seat_capacity, status, created_at, updated_at)
  SELECT s.movie_id, s.theater_id, s.hall_id,
         ((s.starts_at AT TIME ZONE 'Africa/Cairo') - make_interval(days => d + 1)) AT TIME ZONE 'Africa/Cairo',
         ((s.ends_at AT TIME ZONE 'Africa/Cairo') - make_interval(days => d + 1)) AT TIME ZONE 'Africa/Cairo',
         ((s.ends_at AT TIME ZONE 'Africa/Cairo') - make_interval(days => d + 1)) AT TIME ZONE 'Africa/Cairo'
           + interval '20 minutes',
         s.cinema_date - d - 1, s.price_front, s.price_middle, s.price_back, s.currency,
         s.seat_capacity, 'scheduled', now(), now()
  FROM showtimes AS s
  JOIN theaters AS t ON t.id = s.theater_id
  JOIN halls AS h ON h.id = s.hall_id
  CROSS JOIN generate_series(1, backfill_days) AS d
  WHERE s.cinema_date = today + 1 AND s.status = 'scheduled'
    AND t.name = ANY (theater_names) AND h.name = ANY (hall_names)
    AND NOT EXISTS (
      SELECT 1 FROM showtimes AS o
      WHERE o.hall_id = s.hall_id AND o.cinema_date = s.cinema_date - d - 1);
  GET DIAGNOSTICS showtimes_added = ROW_COUNT;

  -- 2. Sales on every past showtime of those halls that has none.
  FOR st IN
    SELECT s.*
    FROM showtimes AS s
    JOIN theaters AS t ON t.id = s.theater_id
    JOIN halls AS h ON h.id = s.hall_id
    WHERE s.cinema_date BETWEEN today - backfill_days AND today - 1
      AND s.status = 'scheduled'
      AND t.name = ANY (theater_names) AND h.name = ANY (hall_names)
      AND NOT EXISTS (SELECT 1 FROM bookings AS b WHERE b.showtime_id = s.id)
    ORDER BY s.id
  LOOP
    local_start := st.starts_at AT TIME ZONE 'Africa/Cairo';
    share := CASE
      WHEN extract(hour FROM local_start) < 6 THEN 15
      WHEN extract(hour FROM local_start) < 15 THEN 5
      WHEN extract(hour FROM local_start) < 18 THEN 10
      WHEN extract(hour FROM local_start) < 21 THEN 20
      ELSE 30 END
      + (hashtext('share:' || st.id) & 2147483647) % 21
      + CASE WHEN extract(isodow FROM st.cinema_date) IN (4, 5) THEN 10 ELSE 0 END;
    seats_to_sell := round(st.seat_capacity * share / 100.0);
    group_size := 2 + (hashtext('group:' || st.id) & 2147483647) % 5;
    booking_no := 0;
    booking_seats_left := 0;
    booking_id := NULL;

    FOR seat IN
      SELECT r.row_label, n AS seat_number, r.zone,
             (m.kind = 'wheelchair') IS TRUE AS is_wheelchair,
             CASE r.zone WHEN 'front' THEN st.price_front
                         WHEN 'middle' THEN st.price_middle
                         ELSE st.price_back END AS price
      FROM halls AS h
      JOIN hall_rows AS r ON r.hall_id = h.id
      CROSS JOIN generate_series(1, h.seats_per_row) AS n
      LEFT JOIN hall_seat_marks AS m
        ON m.hall_id = h.id AND m.row_label = r.row_label AND m.seat_number = n
      WHERE h.id = st.hall_id AND (m.kind IS DISTINCT FROM 'no_seat')
      -- Middle rows first, then outwards: how a hall fills.
      ORDER BY abs(r.row_index - (h.row_count - 1) / 2.0), r.row_index, n
      LIMIT seats_to_sell
    LOOP
      IF booking_seats_left = 0 THEN
        IF booking_id IS NOT NULL THEN
          UPDATE bookings SET seat_count = group_size - booking_seats_left, total_amount = booking_total
          WHERE id = booking_id;
        END IF;
        booking_no := booking_no + 1;
        sold_at := st.starts_at
          - make_interval(mins => 10 + (hashtext('sold:' || st.id || ':' || booking_no) & 2147483647) % 2870);
        LOOP
          ref := 'MQ-';
          FOR i IN 1..6 LOOP
            ref := ref || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
          END LOOP;
          EXIT WHEN NOT EXISTS (SELECT 1 FROM bookings WHERE reference = ref);
        END LOOP;
        INSERT INTO bookings (reference, showtime_id, status, channel, customer_id,
                              created_by_staff_id, hold_token_hash, hold_expires_at,
                              has_declined_payment, seat_count, total_amount, currency,
                              confirmed_at, qr_version, created_at, updated_at)
        VALUES (ref, st.id, 'confirmed', 'counter', NULL, staff_id, NULL,
                sold_at + interval '10 minutes', false, 1, 1, st.currency,
                sold_at + interval '1 minute', 1, sold_at, sold_at + interval '1 minute')
        RETURNING id INTO booking_id;
        booking_seats_left := group_size;
        booking_total := 0;
        bookings_added := bookings_added + 1;
      END IF;

      INSERT INTO booking_seats (booking_id, seat_label, row_label, seat_number, zone, price,
                                 is_wheelchair)
      VALUES (booking_id, seat.row_label || seat.seat_number, seat.row_label, seat.seat_number,
              seat.zone, seat.price, seat.is_wheelchair);
      INSERT INTO seat_claims (showtime_id, seat_label, booking_id, claimed_until)
      VALUES (st.id, seat.row_label || seat.seat_number, booking_id, NULL);
      booking_total := booking_total + seat.price;
      booking_seats_left := booking_seats_left - 1;
    END LOOP;

    IF booking_id IS NOT NULL THEN
      UPDATE bookings SET seat_count = group_size - booking_seats_left, total_amount = booking_total
      WHERE id = booking_id;
      showtimes_sold := showtimes_sold + 1;
    END IF;
  END LOOP;

  -- One payment per new booking, at its confirmation.
  INSERT INTO payments (booking_id, kind, purpose, method, status, amount, currency,
                        provider_reference, completed_at, collected_by_staff_id,
                        created_at, updated_at)
  SELECT b.id, 'charge', 'sale',
         CASE WHEN b.id % 3 = 0 THEN 'card_terminal' ELSE 'cash' END,
         'succeeded', b.total_amount, b.currency,
         CASE WHEN b.id % 3 = 0 THEN 'BACKFILL-' || b.id END,
         b.confirmed_at, b.created_by_staff_id, b.confirmed_at, b.confirmed_at
  FROM bookings AS b
  JOIN showtimes AS s ON s.id = b.showtime_id
  WHERE s.cinema_date BETWEEN today - backfill_days AND today - 1
    AND b.status = 'confirmed'
    AND NOT EXISTS (SELECT 1 FROM payments AS p WHERE p.booking_id = b.id);

  RAISE NOTICE 'backfill: % showtimes added, % showtimes sold, % bookings', showtimes_added,
    showtimes_sold, bookings_added;
END
$$;

-- What the backfill left, by cinema day (run on its own to check).
-- SELECT s.cinema_date, count(DISTINCT s.id) AS showtimes, sum(b.seat_count) AS tickets,
--        sum(b.total_amount) / 100 AS revenue_egp
-- FROM showtimes AS s LEFT JOIN bookings AS b ON b.showtime_id = s.id AND b.status = 'confirmed'
-- WHERE s.cinema_date >= current_date - 31 GROUP BY 1 ORDER BY 1;
