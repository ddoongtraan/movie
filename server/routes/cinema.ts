import { Request, RequestHandler, Response } from "express";
import { z } from "zod";
import {
  Booking,
  BookingStatus,
  BookingView,
  Cinema,
  CinemaStatus,
  DashboardStats,
  DEFAULT_CINEMA_ID,
  Movie,
  MovieStatus,
  SEAT_PRICE,
  Showtime,
  ShowtimeView,
  User,
  UserRole,
  UserStatus,
} from "../../shared/api";
import { createId, formatLocalDate, slugify } from "../lib/ids";
import { consumeVoucher, quoteVoucher, releaseVoucher, reserveVoucher } from "../lib/promotions";
import { addShowtimesForMovie, store, fallbackMovieImage } from "../lib/store";
import { deleteTrailerFile, deleteUploadedFile, trailerPublicUrl } from "../lib/upload";

const movieFieldsSchema = z.object({
  title: z.string().trim().min(1),
  genre: z.string().trim().optional(),
  duration: z.string().trim().optional(),
  synopsis: z.string().trim().optional(),
  rating: z.coerce.number().min(0).max(10).optional(),
  reviews: z.string().trim().optional(),
  status: z.enum(["NOW_SHOWING", "COMING_SOON"]).optional(),
  image: z.string().trim().optional(),
  featured: z.boolean().optional(),
  removeTrailer: z.boolean().optional(),
});

const cinemaSchema = z.object({
  name: z.string().trim().min(1),
  address: z.string().trim().min(1),
  rooms: z.coerce.number().int().min(1),
  status: z.enum(["ACTIVE", "MAINTENANCE"]).default("ACTIVE"),
});

const showtimeSchema = z.object({
  movieId: z.string().min(1),
  cinemaId: z.string().min(1),
  date: z.string().min(1),
  time: z.string().min(1),
  totalSeats: z.coerce.number().int().min(1).default(64),
});

const userSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  role: z.enum(["CUSTOMER", "ADMIN"]).default("CUSTOMER"),
  status: z.enum(["ACTIVE", "LOCKED"]).default("ACTIVE"),
});

const bookingSchema = z.object({
  movieId: z.string().min(1),
  cinemaId: z.string().min(1).default(DEFAULT_CINEMA_ID),
  showtimeId: z.string().optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  seats: z.array(z.string().min(1)).min(1),
  customerName: z.string().trim().min(1),
  customerEmail: z.string().trim().email(),
  total: z.coerce.number().positive().optional(),
  voucherCode: z.string().trim().min(1).optional(),
});

const bookingUpdateSchema = z.object({
  status: z.enum(["PENDING", "PAID"]).optional(),
  seats: z.array(z.string().min(1)).optional(),
  customerName: z.string().trim().min(1).optional(),
  customerEmail: z.string().trim().email().optional(),
  total: z.coerce.number().positive().optional(),
});

function routeId(req: Request): string {
  return String(req.params.id);
}

function asBoolean(value: unknown): boolean {
  return value === true || value === "true" || value === "on" || value === "1";
}

function normalizeMovieBody(body: Record<string, unknown>) {
  return {
    ...body,
    featured: body.featured === undefined ? undefined : asBoolean(body.featured),
    removeTrailer: asBoolean(body.removeTrailer),
  };
}

function uniqueMovieId(title: string, existing: Movie[]): string {
  const base = slugify(title);
  if (!existing.some((movie) => movie.id === base)) return base;
  return `${base}-${createId("m")}`;
}

function applyFeatured(movies: Movie[], movieId: string, featured: boolean): void {
  if (!featured) return;
  for (const movie of movies) {
    movie.featured = movie.id === movieId;
  }
}

function soldSeatsFor(bookings: Booking[], showtimeId: string): string[] {
  return bookings
    .filter((booking) => booking.showtimeId === showtimeId)
    .flatMap((booking) => booking.seats);
}

function withShowtimeMeta(
  showtime: Showtime,
  movies: Movie[],
  cinemas: Cinema[],
  bookings: Booking[],
): ShowtimeView {
  const soldSeats = soldSeatsFor(bookings, showtime.id);
  return {
    ...showtime,
    soldSeats,
    availableSeats: Math.max(0, showtime.totalSeats - soldSeats.length),
    movieTitle: movies.find((movie) => movie.id === showtime.movieId)?.title,
    cinemaName: cinemas.find((cinema) => cinema.id === showtime.cinemaId)?.name,
  };
}

function withBookingMeta(
  booking: Booking,
  movies: Movie[],
  cinemas: Cinema[],
  showtimes: Showtime[],
  promotions: { id: string; name: string }[] = [],
  vouchers: { code: string; promotionId: string }[] = [],
): BookingView {
  const showtime = showtimes.find((item) => item.id === booking.showtimeId);
  const voucher = vouchers.find(
    (item) => item.code.toUpperCase() === (booking.voucherCode ?? "").toUpperCase(),
  );
  const promotion = promotions.find((item) => item.id === voucher?.promotionId);
  return {
    ...booking,
    subtotal: booking.subtotal ?? booking.total,
    discount: booking.discount ?? 0,
    voucherCode: booking.voucherCode ?? null,
    movieTitle: movies.find((movie) => movie.id === booking.movieId)?.title,
    cinemaName: cinemas.find((cinema) => cinema.id === booking.cinemaId)?.name,
    date: showtime?.date,
    time: showtime?.time,
    promotionName: promotion?.name,
  };
}

function ticketCode(movieId: string, seats: string[]): string {
  const year = new Date().getFullYear();
  const prefix = movieId.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "MOV";
  return `VN${year}${prefix}${seats.join("")}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

function upsertCustomer(users: User[], name: string, email: string): void {
  const existing = users.find(
    (user) => user.email.toLowerCase() === email.toLowerCase(),
  );
  if (existing) {
    existing.name = name;
    return;
  }
  users.push({
    id: createId("usr"),
    name,
    email,
    role: "CUSTOMER",
    status: "ACTIVE",
  });
}

function findOrCreateShowtime(
  showtimes: Showtime[],
  input: {
    showtimeId?: string;
    movieId: string;
    cinemaId: string;
    date?: string;
    time?: string;
  },
): Showtime | null {
  if (input.showtimeId) {
    return showtimes.find((item) => item.id === input.showtimeId) ?? null;
  }
  if (!input.date || !input.time) return null;

  const existing = showtimes.find(
    (item) =>
      item.movieId === input.movieId &&
      item.cinemaId === input.cinemaId &&
      item.date === input.date &&
      item.time === input.time,
  );
  if (existing) return existing;

  const created: Showtime = {
    id: createId("show"),
    movieId: input.movieId,
    cinemaId: input.cinemaId,
    date: input.date,
    time: input.time,
    availableSeats: 64,
    totalSeats: 64,
  };
  showtimes.push(created);
  return created;
}

function cleanupFailedUpload(req: Request): void {
  deleteUploadedFile(req.file?.path);
}

function movieFromFields(
  parsed: z.infer<typeof movieFieldsSchema>,
  current?: Movie,
): Omit<Movie, "id" | "trailerUrl" | "featured"> & { featured: boolean } {
  return {
    title: parsed.title,
    genre: parsed.genre || current?.genre || "Chưa phân loại",
    duration: parsed.duration || current?.duration || "--",
    synopsis: parsed.synopsis || current?.synopsis || "Đang cập nhật.",
    rating: parsed.rating ?? current?.rating ?? 0,
    reviews: parsed.reviews || current?.reviews || "0",
    status: (parsed.status || current?.status || "COMING_SOON") as MovieStatus,
    image: parsed.image || current?.image || fallbackMovieImage,
    featured: parsed.featured ?? current?.featured ?? false,
  };
}

export const listMovies: RequestHandler = async (_req, res) => {
  res.json({ data: (await store.read()).movies });
};

export const getFeaturedMovie: RequestHandler = async (_req, res) => {
  const movies = (await store.read()).movies;
  const featured =
    movies.find((movie) => movie.featured && movie.trailerUrl) ||
    movies.find((movie) => movie.featured) ||
    movies.find((movie) => movie.trailerUrl) ||
    null;
  res.json({ data: featured });
};

export const getMovie: RequestHandler = async (req, res) => {
  const movie = (await store.read()).movies.find((item) => item.id === routeId(req));
  if (!movie) return res.status(404).json({ error: "Không tìm thấy phim" });
  return res.json({ data: movie });
};

export const createMovie: RequestHandler = async (req, res) => {
  const parsed = movieFieldsSchema.safeParse(normalizeMovieBody(req.body));
  if (!parsed.success) {
    cleanupFailedUpload(req);
    return res.status(400).json({
      error: "Dữ liệu phim không hợp lệ",
      details: parsed.error.flatten(),
    });
  }

  const movie = await store.update((db) => {
    const fields = movieFromFields(parsed.data);
    const created: Movie = {
      id: uniqueMovieId(fields.title, db.movies),
      ...fields,
      trailerUrl: req.file ? trailerPublicUrl(req.file.filename) : null,
    };
    if (created.featured) applyFeatured(db.movies, created.id, true);
    db.movies.push(created);
    addShowtimesForMovie(db, created.id);
    return created;
  });

  return res.status(201).json({ data: movie });
};

export const updateMovie: RequestHandler = async (req, res) => {
  const parsed = movieFieldsSchema.partial().safeParse(normalizeMovieBody(req.body));
  if (!parsed.success) {
    cleanupFailedUpload(req);
    return res.status(400).json({ error: "Dữ liệu phim không hợp lệ" });
  }

  const movie = await store.update((db) => {
    const index = db.movies.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;

    const current = db.movies[index];
    const nextTitle = parsed.data.title ?? current.title;
    const fields = movieFromFields({ ...parsed.data, title: nextTitle }, current);
    let trailerUrl = current.trailerUrl;

    if (req.file) {
      deleteTrailerFile(current.trailerUrl);
      trailerUrl = trailerPublicUrl(req.file.filename);
    } else if (parsed.data.removeTrailer) {
      deleteTrailerFile(current.trailerUrl);
      trailerUrl = null;
    }

    const updated: Movie = { ...current, ...fields, trailerUrl };
    db.movies[index] = updated;
    if (updated.featured) applyFeatured(db.movies, updated.id, true);
    return updated;
  });

  if (!movie) {
    cleanupFailedUpload(req);
    return res.status(404).json({ error: "Không tìm thấy phim" });
  }
  return res.json({ data: movie });
};

export const deleteMovie: RequestHandler = async (req, res) => {
  const removed = await store.update((db) => {
    const index = db.movies.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    const [movie] = db.movies.splice(index, 1);
    db.showtimes = db.showtimes.filter((item) => item.movieId !== movie.id);
    return movie;
  });

  if (!removed) return res.status(404).json({ error: "Không tìm thấy phim" });
  deleteTrailerFile(removed.trailerUrl);
  return res.status(204).send();
};

export const listCinemas: RequestHandler = async (_req, res) => {
  res.json({ data: (await store.read()).cinemas });
};

export const createCinema: RequestHandler = async (req, res) => {
  const parsed = cinemaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu rạp không hợp lệ" });
  }
  const cinema = await store.update((db) => {
    const created: Cinema = {
      id: uniqueCinemaId(parsed.data.name, db.cinemas),
      name: parsed.data.name,
      address: parsed.data.address,
      rooms: parsed.data.rooms,
      status: parsed.data.status as CinemaStatus,
    };
    db.cinemas.push(created);
    return created;
  });
  return res.status(201).json({ data: cinema });
};

function uniqueCinemaId(name: string, existing: Cinema[]): string {
  const base = slugify(name);
  if (!existing.some((cinema) => cinema.id === base)) return base;
  return createId("cinema");
}

export const updateCinema: RequestHandler = async (req, res) => {
  const parsed = cinemaSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu rạp không hợp lệ" });
  }
  const cinema = await store.update((db) => {
    const index = db.cinemas.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    db.cinemas[index] = { ...db.cinemas[index], ...parsed.data };
    return db.cinemas[index];
  });
  if (!cinema) return res.status(404).json({ error: "Không tìm thấy rạp" });
  return res.json({ data: cinema });
};

export const deleteCinema: RequestHandler = async (req, res) => {
  const removed = await store.update((db) => {
    const index = db.cinemas.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    const [cinema] = db.cinemas.splice(index, 1);
    db.showtimes = db.showtimes.filter((item) => item.cinemaId !== cinema.id);
    return cinema;
  });
  if (!removed) return res.status(404).json({ error: "Không tìm thấy rạp" });
  return res.status(204).send();
};

export const listShowtimes: RequestHandler = async (req, res) => {
  const movieId = typeof req.query.movieId === "string" ? req.query.movieId : "";
  const cinemaId = typeof req.query.cinemaId === "string" ? req.query.cinemaId : "";
  const date = typeof req.query.date === "string" ? req.query.date : "";
  const db = await store.read();
  const data = db.showtimes
    .filter((item) => !movieId || item.movieId === movieId)
    .filter((item) => !cinemaId || item.cinemaId === cinemaId)
    .filter((item) => !date || item.date === date)
    .map((item) => withShowtimeMeta(item, db.movies, db.cinemas, db.bookings))
    .sort((left, right) =>
      `${left.date}${left.time}`.localeCompare(`${right.date}${right.time}`),
    );
  res.json({ data });
};

export const getShowtime: RequestHandler = async (req, res) => {
  const db = await store.read();
  const showtime = db.showtimes.find((item) => item.id === routeId(req));
  if (!showtime) return res.status(404).json({ error: "Không tìm thấy lịch chiếu" });
  return res.json({
    data: withShowtimeMeta(showtime, db.movies, db.cinemas, db.bookings),
  });
};

export const createShowtime: RequestHandler = async (req, res) => {
  const parsed = showtimeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu lịch chiếu không hợp lệ" });
  }

  const created = await store.update((db) => {
    if (!db.movies.some((movie) => movie.id === parsed.data.movieId)) return "missing-movie";
    if (!db.cinemas.some((cinema) => cinema.id === parsed.data.cinemaId)) return "missing-cinema";
    const duplicate = db.showtimes.find(
      (item) =>
        item.movieId === parsed.data.movieId &&
        item.cinemaId === parsed.data.cinemaId &&
        item.date === parsed.data.date &&
        item.time === parsed.data.time,
    );
    if (duplicate) return "duplicate";
    const showtime: Showtime = {
      id: createId("show"),
      movieId: parsed.data.movieId,
      cinemaId: parsed.data.cinemaId,
      date: parsed.data.date,
      time: parsed.data.time,
      totalSeats: parsed.data.totalSeats,
      availableSeats: parsed.data.totalSeats,
    };
    db.showtimes.push(showtime);
    return withShowtimeMeta(showtime, db.movies, db.cinemas, db.bookings);
  });

  if (created === "missing-movie") return res.status(400).json({ error: "Phim không tồn tại" });
  if (created === "missing-cinema") return res.status(400).json({ error: "Rạp không tồn tại" });
  if (created === "duplicate") return res.status(409).json({ error: "Lịch chiếu này đã tồn tại" });
  return res.status(201).json({ data: created });
};

export const updateShowtime: RequestHandler = async (req, res) => {
  const parsed = showtimeSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu lịch chiếu không hợp lệ" });
  }
  const showtime = await store.update((db) => {
    const index = db.showtimes.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    const current = db.showtimes[index];
    const next: Showtime = { ...current, ...parsed.data };
    const occupied = soldSeatsFor(db.bookings, next.id).length;
    next.availableSeats = Math.max(0, next.totalSeats - occupied);
    db.showtimes[index] = next;
    return withShowtimeMeta(next, db.movies, db.cinemas, db.bookings);
  });
  if (!showtime) return res.status(404).json({ error: "Không tìm thấy lịch chiếu" });
  return res.json({ data: showtime });
};

export const deleteShowtime: RequestHandler = async (req, res) => {
  const removed = await store.update((db) => {
    const index = db.showtimes.findIndex((item) => item.id === routeId(req));
    if (index < 0) return false;
    db.showtimes.splice(index, 1);
    return true;
  });
  if (!removed) return res.status(404).json({ error: "Không tìm thấy lịch chiếu" });
  return res.status(204).send();
};

export const listUsers: RequestHandler = async (_req, res) => {
  const db = await store.read();
  const data = db.users.map((user) => ({
    ...user,
    tickets: db.bookings
      .filter((booking) => booking.customerEmail.toLowerCase() === user.email.toLowerCase())
      .reduce((total, booking) => total + booking.seats.length, 0),
  }));
  res.json({ data });
};

export const createUser: RequestHandler = async (req, res) => {
  const parsed = userSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu người dùng không hợp lệ" });
  }
  const user = await store.update((db) => {
    if (db.users.some((item) => item.email.toLowerCase() === parsed.data.email.toLowerCase())) {
      return "duplicate";
    }
    const created: User = {
      id: createId("usr"),
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role as UserRole,
      status: parsed.data.status as UserStatus,
    };
    db.users.push(created);
    return created;
  });
  if (user === "duplicate") return res.status(409).json({ error: "Email đã tồn tại" });
  return res.status(201).json({ data: user });
};

export const updateUser: RequestHandler = async (req, res) => {
  const parsed = userSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu người dùng không hợp lệ" });
  }
  const user = await store.update((db) => {
    const index = db.users.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    if (
      parsed.data.email &&
      db.users.some(
        (item) =>
          item.id !== routeId(req) &&
          item.email.toLowerCase() === parsed.data.email!.toLowerCase(),
      )
    ) {
      return "duplicate";
    }
    db.users[index] = { ...db.users[index], ...parsed.data };
    return db.users[index];
  });
  if (user === "duplicate") return res.status(409).json({ error: "Email đã tồn tại" });
  if (!user) return res.status(404).json({ error: "Không tìm thấy người dùng" });
  return res.json({ data: user });
};

export const deleteUser: RequestHandler = async (req, res) => {
  const removed = await store.update((db) => {
    const index = db.users.findIndex((item) => item.id === routeId(req));
    if (index < 0) return false;
    db.users.splice(index, 1);
    return true;
  });
  if (!removed) return res.status(404).json({ error: "Không tìm thấy người dùng" });
  return res.status(204).send();
};

export const listBookings: RequestHandler = async (_req, res) => {
  const db = await store.read();
  res.json({
    data: db.bookings
      .map((booking) =>
        withBookingMeta(booking, db.movies, db.cinemas, db.showtimes, db.promotions, db.vouchers),
      )
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
  });
};

export const createBooking: RequestHandler = async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Thông tin đặt vé không hợp lệ",
      details: parsed.error.flatten(),
    });
  }

  const result = await store.update((db) => {
    const movie = db.movies.find((item) => item.id === parsed.data.movieId);
    if (!movie) return { error: "Không tìm thấy phim", status: 404 as const };
    const cinema = db.cinemas.find((item) => item.id === parsed.data.cinemaId);
    if (!cinema) return { error: "Không tìm thấy rạp", status: 404 as const };

    const subtotal = parsed.data.seats.length * SEAT_PRICE;
    let discount = 0;
    let voucherCode: string | null = null;
    if (parsed.data.voucherCode) {
      const quoted = quoteVoucher(db, parsed.data.voucherCode, parsed.data.seats.length);
      if ("error" in quoted) return { error: quoted.error, status: 400 as const };
      discount = quoted.preview.discount;
      voucherCode = quoted.preview.code;
    }

    const showtime = findOrCreateShowtime(db.showtimes, parsed.data);
    if (!showtime) {
      return { error: "Thiếu suất chiếu hoặc ngày/giờ", status: 400 as const };
    }

    const occupied = soldSeatsFor(db.bookings, showtime.id);
    const taken = parsed.data.seats.filter((seat) => occupied.includes(seat));
    if (taken.length) {
      return { error: `Ghế đã được đặt: ${taken.join(", ")}`, status: 409 as const };
    }

    const booking: Booking = {
      id: createId("booking"),
      movieId: parsed.data.movieId,
      cinemaId: parsed.data.cinemaId,
      showtimeId: showtime.id,
      seats: parsed.data.seats,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      subtotal,
      discount,
      voucherCode,
      total: subtotal - discount,
      status: "PENDING",
      ticketCode: ticketCode(parsed.data.movieId, parsed.data.seats),
      createdAt: new Date().toISOString(),
    };
    db.bookings.push(booking);
    if (voucherCode) reserveVoucher(db.vouchers, voucherCode, booking.id);
    showtime.availableSeats = Math.max(0, showtime.totalSeats - occupied.length - booking.seats.length);
    upsertCustomer(db.users, booking.customerName, booking.customerEmail);
    return {
      data: withBookingMeta(
        booking,
        db.movies,
        db.cinemas,
        db.showtimes,
        db.promotions,
        db.vouchers,
      ),
    };
  });

  if ("error" in result) return res.status(result.status).json({ error: result.error });
  return res.status(201).json(result);
};

export const updateBooking: RequestHandler = async (req, res) => {
  const parsed = bookingUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Dữ liệu đơn vé không hợp lệ" });
  }
  const booking = await store.update((db) => {
    const index = db.bookings.findIndex((item) => item.id === routeId(req));
    if (index < 0) return null;
    db.bookings[index] = { ...db.bookings[index], ...parsed.data };
    return withBookingMeta(
      db.bookings[index],
      db.movies,
      db.cinemas,
      db.showtimes,
      db.promotions,
      db.vouchers,
    );
  });
  if (!booking) return res.status(404).json({ error: "Không tìm thấy đơn vé" });
  return res.json({ data: booking });
};

export const deleteBooking: RequestHandler = async (req, res) => {
  const removed = await store.update((db) => {
    const index = db.bookings.findIndex((item) => item.id === routeId(req));
    if (index < 0) return false;
    releaseVoucher(db.vouchers, db.bookings[index].id);
    db.bookings.splice(index, 1);
    return true;
  });
  if (!removed) return res.status(404).json({ error: "Không tìm thấy đơn vé" });
  return res.status(204).send();
};

export const payBooking: RequestHandler = async (req, res) => {
  const booking = await store.update((db) => {
    const current = db.bookings.find((item) => item.id === routeId(req));
    if (!current) return null;
    current.status = "PAID" as BookingStatus;
    consumeVoucher(db.vouchers, current.id, current.customerEmail);
    return withBookingMeta(
      current,
      db.movies,
      db.cinemas,
      db.showtimes,
      db.promotions,
      db.vouchers,
    );
  });
  if (!booking) return res.status(404).json({ error: "Không tìm thấy đơn vé" });
  return res.json({ data: booking });
};

export const getStats: RequestHandler = async (_req, res) => {
  const db = await store.read();
  const today = formatLocalDate();
  const paid = db.bookings.filter((booking) => booking.status === "PAID");
  const ticketsToday = paid
    .filter((booking) => formatLocalDate(new Date(booking.createdAt)) === today)
    .reduce((total, booking) => total + booking.seats.length, 0);
  const revenue = paid.reduce((total, booking) => total + booking.total, 0);
  const revenueByDay = Array.from({ length: 7 }, (_, index) => {
    const date = formatLocalDate(new Date(Date.now() - (6 - index) * 86400000));
    return paid
      .filter((booking) => formatLocalDate(new Date(booking.createdAt)) === date)
      .reduce((total, booking) => total + booking.total, 0);
  });

  const stats: DashboardStats = {
    ticketsToday,
    revenue,
    showingMovies: db.movies.filter((movie) => movie.status === "NOW_SHOWING").length,
    users: db.users.length,
    revenueByDay,
  };
  res.json({ data: stats });
};

export const handleUploadError = (
  error: unknown,
  _req: Request,
  res: Response,
  next: (err?: unknown) => void,
) => {
  if (error instanceof Error && (error.name === "MulterError" || error.message.includes("MP4"))) {
    return res.status(400).json({ error: error.message });
  }
  return next(error);
};
