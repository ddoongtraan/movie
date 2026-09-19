/**
 * Shared types used by both the Express API and the React client.
 */

export interface DemoResponse {
  message: string;
}

export type MovieStatus = "NOW_SHOWING" | "COMING_SOON";
export type CinemaStatus = "ACTIVE" | "MAINTENANCE";
export type UserRole = "CUSTOMER" | "ADMIN";
export type UserStatus = "ACTIVE" | "LOCKED";
export type BookingStatus = "PENDING" | "PAID";

export const SEAT_PRICE = 95000;
export const DEFAULT_CINEMA_ID = "landmark-81";
export const SHOWTIME_HOURS = ["10:15", "13:00", "15:45", "18:30", "21:15"] as const;
export const TOTAL_SEATS = 64;

export interface Movie {
  id: string;
  title: string;
  genre: string;
  duration: string;
  synopsis: string;
  rating: number;
  reviews: string;
  status: MovieStatus;
  image: string;
  trailerUrl: string | null;
  featured: boolean;
}

export interface Cinema {
  id: string;
  name: string;
  address: string;
  rooms: number;
  status: CinemaStatus;
}

export interface Showtime {
  id: string;
  movieId: string;
  cinemaId: string;
  date: string;
  time: string;
  availableSeats: number;
  totalSeats: number;
}

export interface ShowtimeView extends Showtime {
  soldSeats: string[];
  movieTitle?: string;
  cinemaName?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  tickets?: number;
}

export interface Booking {
  id: string;
  movieId: string;
  cinemaId: string;
  showtimeId: string;
  seats: string[];
  customerName: string;
  customerEmail: string;
  total: number;
  status: BookingStatus;
  ticketCode: string;
  createdAt: string;
}

export interface BookingView extends Booking {
  movieTitle?: string;
  cinemaName?: string;
  date?: string;
  time?: string;
}

export interface DashboardStats {
  ticketsToday: number;
  revenue: number;
  showingMovies: number;
  users: number;
  revenueByDay: number[];
}

export interface ApiList<T> {
  data: T[];
}

export interface ApiItem<T> {
  data: T;
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}
