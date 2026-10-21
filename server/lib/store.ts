import fs from "node:fs";
import {
  Booking,
  Cinema,
  DEFAULT_CINEMA_ID,
  Movie,
  Promotion,
  SHOWTIME_HOURS,
  Showtime,
  TOTAL_SEATS,
  User,
  Voucher,
} from "../../shared/api";
import { getPool, initDatabase, withTransaction } from "./db";
import { addDays, formatLocalDate } from "./ids";
import { dbPath } from "./paths";
import { seedPromotions } from "./promotions";

export interface Database {
  movies: Movie[];
  cinemas: Cinema[];
  showtimes: Showtime[];
  users: User[];
  bookings: Booking[];
  promotions: Promotion[];
  vouchers: Voucher[];
}

const defaultImage =
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=85";

function seedMovies(): Movie[] {
  return [
    {
      id: "dune-part-two",
      title: "Dune: Part Two",
      genre: "Sci-Fi / Drama",
      duration: "2h 46m",
      synopsis:
        "Paul Atreides đoàn tụ với Chani và người Fremen trong hành trình báo thù.",
      rating: 8.8,
      reviews: "2.4k",
      status: "NOW_SHOWING",
      image:
        "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=85",
      trailerUrl: null,
      featured: true,
    },
    {
      id: "the-wild-robot",
      title: "The Wild Robot",
      genre: "Animation / Family",
      duration: "1h 42m",
      synopsis:
        "Một robot thông minh học cách sinh tồn và trở thành người bạn bất ngờ.",
      rating: 9.1,
      reviews: "1.8k",
      status: "NOW_SHOWING",
      image:
        "https://images.unsplash.com/photo-1513106580091-1d82408b8cd5?auto=format&fit=crop&w=900&q=85",
      trailerUrl: null,
      featured: false,
    },
    {
      id: "challengers",
      title: "Challengers",
      genre: "Drama / Romance",
      duration: "2h 11m",
      synopsis:
        "Ba tay vợt bị cuốn vào mối quan hệ đầy cạnh tranh và khao khát.",
      rating: 8.3,
      reviews: "986",
      status: "NOW_SHOWING",
      image:
        "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=85",
      trailerUrl: null,
      featured: false,
    },
    {
      id: "furiosa",
      title: "Furiosa",
      genre: "Action / Adventure",
      duration: "2h 28m",
      synopsis:
        "Hành trình sinh tồn và trả thù giữa vùng đất hoang tàn hậu tận thế.",
      rating: 8.6,
      reviews: "1.2k",
      status: "COMING_SOON",
      image:
        "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=900&q=85",
      trailerUrl: null,
      featured: false,
    },
  ];
}

function seedCinemas(): Cinema[] {
  return [
    {
      id: "landmark-81",
      name: "VNUA Cinema Landmark 81",
      address: "Bình Thạnh, TP. Hồ Chí Minh",
      rooms: 8,
      status: "ACTIVE",
    },
    {
      id: "quan-1",
      name: "VNUA Cinema Quận 1",
      address: "Quận 1, TP. Hồ Chí Minh",
      rooms: 6,
      status: "ACTIVE",
    },
    {
      id: "thao-dien",
      name: "VNUA Cinema Thảo Điền",
      address: "Thủ Đức, TP. Hồ Chí Minh",
      rooms: 5,
      status: "MAINTENANCE",
    },
  ];
}

function seedUsers(): User[] {
  return [
    {
      id: "usr-1",
      name: "Nguyễn Minh Anh",
      email: "minhanh@gmail.com",
      role: "CUSTOMER",
      status: "ACTIVE",
    },
    {
      id: "usr-2",
      name: "Trần Gia Huy",
      email: "giahuy@gmail.com",
      role: "CUSTOMER",
      status: "ACTIVE",
    },
    {
      id: "usr-3",
      name: "Lê Hoàng Nam",
      email: "hoangnam@gmail.com",
      role: "CUSTOMER",
      status: "LOCKED",
    },
    {
      id: "usr-admin",
      name: "Admin VNUA",
      email: "admin@vnuacinema.vn",
      role: "ADMIN",
      status: "ACTIVE",
    },
  ];
}

function createShowtime(
  movieId: string,
  cinemaId: string,
  date: string,
  time: string,
): Showtime {
  return {
    id: `show_${movieId}_${date}_${time.replace(":", "")}`,
    movieId,
    cinemaId,
    date,
    time,
    availableSeats: TOTAL_SEATS,
    totalSeats: TOTAL_SEATS,
  };
}

export function ensureUpcomingShowtimes(db: Database): boolean {
  const cinemaId =
    db.cinemas.find((cinema) => cinema.id === DEFAULT_CINEMA_ID)?.id ||
    db.cinemas[0]?.id;
  if (!cinemaId || db.movies.length === 0) return false;

  let added = false;
  for (const movie of db.movies) {
    for (let day = 0; day < 7; day += 1) {
      const date = formatLocalDate(addDays(new Date(), day));
      for (const time of SHOWTIME_HOURS) {
        const exists = db.showtimes.some(
          (showtime) =>
            showtime.movieId === movie.id &&
            showtime.cinemaId === cinemaId &&
            showtime.date === date &&
            showtime.time === time,
        );
        if (!exists) {
          db.showtimes.push(createShowtime(movie.id, cinemaId, date, time));
          added = true;
        }
      }
    }
  }
  return added;
}

export function ensurePromotions(db: Database): boolean {
  if (db.promotions.length > 0) return false;
  const seeded = seedPromotions();
  db.promotions.push(...seeded.promotions);
  db.vouchers.push(...seeded.vouchers);
  return true;
}

export function addShowtimesForMovie(db: Database, movieId: string): void {
  const cinemaId =
    db.cinemas.find((cinema) => cinema.id === DEFAULT_CINEMA_ID)?.id ||
    db.cinemas[0]?.id;
  if (!cinemaId) return;
  for (let day = 0; day < 7; day += 1) {
    const date = formatLocalDate(addDays(new Date(), day));
    for (const time of SHOWTIME_HOURS) {
      db.showtimes.push(createShowtime(movieId, cinemaId, date, time));
    }
  }
}

function seedDatabase(): Database {
  const db: Database = {
    movies: seedMovies(),
    cinemas: seedCinemas(),
    showtimes: [],
    users: seedUsers(),
    bookings: [],
    promotions: [],
    vouchers: [],
  };
  ensureUpcomingShowtimes(db);
  ensurePromotions(db);
  return db;
}

function loadFromJson(): Database | null {
  if (!fs.existsSync(dbPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(dbPath, "utf8")) as Partial<Database>;
  return {
    movies: parsed.movies ?? seedMovies(),
    cinemas: parsed.cinemas ?? seedCinemas(),
    showtimes: parsed.showtimes ?? [],
    users: parsed.users ?? seedUsers(),
    bookings: parsed.bookings ?? [],
    promotions: parsed.promotions ?? [],
    vouchers: parsed.vouchers ?? [],
  };
}

let writeQueue: Promise<void> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function persist(data: Database): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(
      `LOCK TABLE bookings, vouchers, promotions, showtimes, users, movies, cinemas
       IN ACCESS EXCLUSIVE MODE`,
    );
    await client.query("DELETE FROM bookings");
    await client.query("DELETE FROM vouchers");
    await client.query("DELETE FROM promotions");
    await client.query("DELETE FROM showtimes");
    await client.query("DELETE FROM users");
    await client.query("DELETE FROM movies");
    await client.query("DELETE FROM cinemas");

    for (const movie of data.movies) {
      await client.query(
        `INSERT INTO movies (id, title, genre, duration, synopsis, rating, reviews, status, image, trailer_url, featured)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          movie.id,
          movie.title,
          movie.genre,
          movie.duration,
          movie.synopsis,
          movie.rating,
          movie.reviews,
          movie.status,
          movie.image,
          movie.trailerUrl,
          movie.featured,
        ],
      );
    }

    for (const cinema of data.cinemas) {
      await client.query(
        `INSERT INTO cinemas (id, name, address, rooms, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [cinema.id, cinema.name, cinema.address, cinema.rooms, cinema.status],
      );
    }

    for (const showtime of data.showtimes) {
      await client.query(
        `INSERT INTO showtimes (id, movie_id, cinema_id, date, time, available_seats, total_seats)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          showtime.id,
          showtime.movieId,
          showtime.cinemaId,
          showtime.date,
          showtime.time,
          showtime.availableSeats,
          showtime.totalSeats,
        ],
      );
    }

    for (const user of data.users) {
      await client.query(
        `INSERT INTO users (id, name, email, role, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, user.name, user.email, user.role, user.status],
      );
    }

    for (const booking of data.bookings) {
      await client.query(
        `INSERT INTO bookings (
          id, movie_id, cinema_id, showtime_id, seats, customer_name, customer_email,
          subtotal, discount, voucher_code, total, status, ticket_code, created_at
        ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          booking.id,
          booking.movieId,
          booking.cinemaId,
          booking.showtimeId,
          JSON.stringify(booking.seats),
          booking.customerName,
          booking.customerEmail,
          booking.subtotal,
          booking.discount,
          booking.voucherCode,
          booking.total,
          booking.status,
          booking.ticketCode,
          booking.createdAt,
        ],
      );
    }

    for (const promotion of data.promotions) {
      await client.query(
        `INSERT INTO promotions (
          id, name, description, discount_type, discount_value, quantity, start_date, end_date, status, min_seats, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          promotion.id,
          promotion.name,
          promotion.description,
          promotion.discountType,
          promotion.discountValue,
          promotion.quantity,
          promotion.startDate,
          promotion.endDate,
          promotion.status,
          promotion.minSeats,
          promotion.createdAt,
        ],
      );
    }

    for (const voucher of data.vouchers) {
      await client.query(
        `INSERT INTO vouchers (
          id, promotion_id, code, status, customer_email, booking_id, used_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          voucher.id,
          voucher.promotionId,
          voucher.code,
          voucher.status,
          voucher.customerEmail,
          voucher.bookingId,
          voucher.usedAt,
        ],
      );
    }
  });
}

async function loadFromPostgres(): Promise<Database> {
  const db = getPool();
  const [movies, cinemas, showtimes, users, bookings, promotions, vouchers] =
    await Promise.all([
      db.query("SELECT * FROM movies"),
      db.query("SELECT * FROM cinemas"),
      db.query("SELECT * FROM showtimes"),
      db.query("SELECT * FROM users"),
      db.query("SELECT * FROM bookings"),
      db.query("SELECT * FROM promotions"),
      db.query("SELECT * FROM vouchers"),
    ]);

  return {
    movies: movies.rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      genre: String(row.genre),
      duration: String(row.duration),
      synopsis: String(row.synopsis),
      rating: Number(row.rating),
      reviews: String(row.reviews),
      status: row.status as Movie["status"],
      image: String(row.image),
      trailerUrl: row.trailer_url == null ? null : String(row.trailer_url),
      featured: Boolean(row.featured),
    })),
    cinemas: cinemas.rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      address: String(row.address),
      rooms: Number(row.rooms),
      status: row.status as Cinema["status"],
    })),
    showtimes: showtimes.rows.map((row) => ({
      id: String(row.id),
      movieId: String(row.movie_id),
      cinemaId: String(row.cinema_id),
      date: String(row.date),
      time: String(row.time),
      availableSeats: Number(row.available_seats),
      totalSeats: Number(row.total_seats),
    })),
    users: users.rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      role: row.role as User["role"],
      status: row.status as User["status"],
    })),
    bookings: bookings.rows.map((row) => ({
      id: String(row.id),
      movieId: String(row.movie_id),
      cinemaId: String(row.cinema_id),
      showtimeId: String(row.showtime_id),
      seats: Array.isArray(row.seats) ? row.seats : JSON.parse(String(row.seats)),
      customerName: String(row.customer_name),
      customerEmail: String(row.customer_email),
      subtotal: row.subtotal == null ? Number(row.total) : Number(row.subtotal),
      discount: Number(row.discount ?? 0),
      voucherCode: row.voucher_code == null ? null : String(row.voucher_code),
      total: Number(row.total),
      status: row.status as Booking["status"],
      ticketCode: String(row.ticket_code),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    })),
    promotions: promotions.rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      discountType: row.discount_type as Promotion["discountType"],
      discountValue: Number(row.discount_value),
      quantity: Number(row.quantity),
      startDate: String(row.start_date),
      endDate: String(row.end_date),
      status: row.status as Promotion["status"],
      minSeats: Number(row.min_seats),
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    })),
    vouchers: vouchers.rows.map((row) => ({
      id: String(row.id),
      promotionId: String(row.promotion_id),
      code: String(row.code),
      status: row.status as Voucher["status"],
      customerEmail: row.customer_email == null ? null : String(row.customer_email),
      bookingId: row.booking_id == null ? null : String(row.booking_id),
      usedAt:
        row.used_at == null
          ? null
          : row.used_at instanceof Date
            ? row.used_at.toISOString()
            : String(row.used_at),
    })),
  };
}

async function load(): Promise<Database> {
  await initDatabase();
  const current = await loadFromPostgres();
  if (current.movies.length === 0) {
    const imported = loadFromJson() ?? seedDatabase();
    ensureUpcomingShowtimes(imported);
    ensurePromotions(imported);
    await persist(imported);
    return imported;
  }

  const showtimesAdded = ensureUpcomingShowtimes(current);
  const promotionsAdded = ensurePromotions(current);
  if (showtimesAdded || promotionsAdded) {
    await persist(current);
  }
  return current;
}

export const store = {
  async read(): Promise<Database> {
    return enqueueWrite(() => load());
  },
  async write(db: Database): Promise<void> {
    await enqueueWrite(() => persist(db));
  },
  async update<T>(mutator: (db: Database) => T): Promise<T> {
    return enqueueWrite(async () => {
      const db = await load();
      const result = mutator(db);
      await persist(db);
      return result;
    });
  },
};

export const fallbackMovieImage = defaultImage;
