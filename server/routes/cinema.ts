import { RequestHandler } from "express";
import { z } from "zod";

export type Movie = { id: string; title: string; genre: string; duration: string; synopsis: string; rating: number; status: "NOW_SHOWING" | "COMING_SOON" };
export type Cinema = { id: string; name: string; address: string; rooms: number; status: "ACTIVE" | "MAINTENANCE" };
export type Showtime = { id: string; movieId: string; cinemaId: string; date: string; time: string; availableSeats: number; totalSeats: number };
export type Booking = { id: string; movieId: string; cinemaId: string; showtimeId: string; seats: string[]; customerName: string; customerEmail: string; total: number; status: "PENDING" | "PAID" };

const movies: Movie[] = [
  { id: "dune-part-two", title: "Dune: Part Two", genre: "Sci-Fi / Drama", duration: "2h 46m", synopsis: "Paul Atreides đoàn tụ với Chani và người Fremen.", rating: 8.8, status: "NOW_SHOWING" },
  { id: "the-wild-robot", title: "The Wild Robot", genre: "Animation / Family", duration: "1h 42m", synopsis: "Một robot học cách sinh tồn và kết bạn trên đảo hoang.", rating: 9.1, status: "NOW_SHOWING" },
  { id: "challengers", title: "Challengers", genre: "Drama / Romance", duration: "2h 11m", synopsis: "Ba tay vợt bị cuốn vào một mối quan hệ đầy cạnh tranh.", rating: 8.3, status: "NOW_SHOWING" },
  { id: "furiosa", title: "Furiosa", genre: "Action / Adventure", duration: "2h 28m", synopsis: "Hành trình sinh tồn giữa vùng đất hoang tàn hậu tận thế.", rating: 8.6, status: "COMING_SOON" },
];
const cinemas: Cinema[] = [
  { id: "landmark-81", name: "Cineva Landmark 81", address: "Bình Thạnh, TP. Hồ Chí Minh", rooms: 8, status: "ACTIVE" },
  { id: "quan-1", name: "Cineva Quận 1", address: "Quận 1, TP. Hồ Chí Minh", rooms: 6, status: "ACTIVE" },
  { id: "thao-dien", name: "Cineva Thảo Điền", address: "Thủ Đức, TP. Hồ Chí Minh", rooms: 5, status: "MAINTENANCE" },
];
const showtimes: Showtime[] = [];
const bookings: Booking[] = [];
const users = [{ id: "usr-demo", name: "Nguyễn Minh Anh", email: "minhanh@gmail.com", role: "CUSTOMER", status: "ACTIVE" }];

const id = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const movieSchema = z.object({ title: z.string().min(1), genre: z.string().min(1), duration: z.string().min(1), synopsis: z.string().min(1), rating: z.number().min(0).max(10).default(0), status: z.enum(["NOW_SHOWING", "COMING_SOON"]).default("COMING_SOON") });
const bookingSchema = z.object({ movieId: z.string(), cinemaId: z.string(), showtimeId: z.string(), seats: z.array(z.string()).min(1), customerName: z.string().min(1), customerEmail: z.string().email(), total: z.number().positive() });

export const listMovies: RequestHandler = (_req, res) => res.json({ data: movies });
export const createMovie: RequestHandler = (req, res) => { const parsed = movieSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: "Dữ liệu phim không hợp lệ", details: parsed.error.flatten() }); const movie = { id: id("movie"), ...parsed.data }; movies.push(movie); return res.status(201).json({ data: movie }); };
export const updateMovie: RequestHandler = (req, res) => { const index = movies.findIndex((movie) => movie.id === req.params.id); if (index < 0) return res.status(404).json({ error: "Không tìm thấy phim" }); const parsed = movieSchema.partial().safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: "Dữ liệu phim không hợp lệ" }); movies[index] = { ...movies[index], ...parsed.data }; return res.json({ data: movies[index] }); };
export const deleteMovie: RequestHandler = (req, res) => { const index = movies.findIndex((movie) => movie.id === req.params.id); if (index < 0) return res.status(404).json({ error: "Không tìm thấy phim" }); movies.splice(index, 1); return res.status(204).send(); };
export const listCinemas: RequestHandler = (_req, res) => res.json({ data: cinemas });
export const listShowtimes: RequestHandler = (_req, res) => res.json({ data: showtimes });
export const listUsers: RequestHandler = (_req, res) => res.json({ data: users });
export const listBookings: RequestHandler = (_req, res) => res.json({ data: bookings });
export const createBooking: RequestHandler = (req, res) => { const parsed = bookingSchema.safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: "Thông tin đặt vé không hợp lệ", details: parsed.error.flatten() }); const booking: Booking = { id: id("booking"), ...parsed.data, status: "PENDING" }; bookings.push(booking); return res.status(201).json({ data: booking }); };
export const payBooking: RequestHandler = (req, res) => { const booking = bookings.find((item) => item.id === req.params.id); if (!booking) return res.status(404).json({ error: "Không tìm thấy đơn vé" }); booking.status = "PAID"; return res.json({ data: booking }); };
