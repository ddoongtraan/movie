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
export type DiscountType = "PERCENT" | "AMOUNT";
export type PromotionStatus = "ACTIVE" | "PAUSED";
export type PromotionPhase = "ACTIVE" | "PAUSED" | "SCHEDULED" | "ENDED";
export type VoucherStatus = "AVAILABLE" | "RESERVED" | "USED" | "DISABLED";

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
  subtotal: number;
  discount: number;
  voucherCode: string | null;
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
  promotionName?: string;
}

export interface Promotion {
  id: string;
  name: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  quantity: number;
  startDate: string;
  endDate: string;
  status: PromotionStatus;
  minSeats: number;
  createdAt: string;
}

export interface Voucher {
  id: string;
  promotionId: string;
  code: string;
  status: VoucherStatus;
  customerEmail: string | null;
  bookingId: string | null;
  usedAt: string | null;
}

export interface PromotionView extends Promotion {
  phase: PromotionPhase;
  redeemed: number;
  remaining: number;
  vouchers: Voucher[];
}

export interface PromotionPublic {
  id: string;
  name: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  quantity: number;
  redeemed: number;
  remaining: number;
  startDate: string;
  endDate: string;
  minSeats: number;
  sampleCode: string | null;
}

export interface VoucherPreview {
  code: string;
  promotionId: string;
  promotionName: string;
  discountType: DiscountType;
  discountValue: number;
  subtotal: number;
  discount: number;
  total: number;
  remaining: number;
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

export type AuthIntent = "admin" | "customer";

export interface GoogleAuthConfig {
  clientId: string | null;
}

export interface GoogleAuthRequest {
  credential: string;
  intent: AuthIntent;
}

export interface AuthSession {
  user: User;
}
