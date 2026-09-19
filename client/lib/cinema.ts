import {
  ApiItem,
  ApiList,
  BookingView,
  Cinema,
  CinemaStatus,
  DashboardStats,
  Movie,
  MovieStatus,
  ShowtimeView,
  User,
  UserRole,
  UserStatus,
} from "@shared/api";
import { apiFetch } from "./api";

export const movieStatusLabel: Record<MovieStatus, string> = {
  NOW_SHOWING: "Đang chiếu",
  COMING_SOON: "Sắp chiếu",
};

export const cinemaStatusLabel: Record<CinemaStatus, string> = {
  ACTIVE: "Đang hoạt động",
  MAINTENANCE: "Đang bảo trì",
};

export const userStatusLabel: Record<UserStatus, string> = {
  ACTIVE: "Hoạt động",
  LOCKED: "Đã khóa",
};

export const userRoleLabel: Record<UserRole, string> = {
  CUSTOMER: "Khách hàng",
  ADMIN: "Quản trị",
};

export const bookingStatusLabel = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
} as const;

export function formatMoney(value: number): string {
  return `${value.toLocaleString("vi-VN")}đ`;
}

export function formatLocalDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const cinemaApi = {
  movies: () => apiFetch<ApiList<Movie>>("/movies").then((res) => res.data),
  featuredMovie: () => apiFetch<ApiItem<Movie | null>>("/movies/featured").then((res) => res.data),
  movie: (id: string) => apiFetch<ApiItem<Movie>>(`/movies/${id}`).then((res) => res.data),
  createMovie: (body: FormData) =>
    apiFetch<ApiItem<Movie>>("/movies", { method: "POST", body }).then((res) => res.data),
  updateMovie: (id: string, body: FormData) =>
    apiFetch<ApiItem<Movie>>(`/movies/${id}`, { method: "PATCH", body }).then((res) => res.data),
  deleteMovie: (id: string) => apiFetch<void>(`/movies/${id}`, { method: "DELETE" }),

  cinemas: () => apiFetch<ApiList<Cinema>>("/cinemas").then((res) => res.data),
  createCinema: (body: Partial<Cinema>) =>
    apiFetch<ApiItem<Cinema>>("/cinemas", { method: "POST", body: JSON.stringify(body) }).then((res) => res.data),
  updateCinema: (id: string, body: Partial<Cinema>) =>
    apiFetch<ApiItem<Cinema>>(`/cinemas/${id}`, { method: "PATCH", body: JSON.stringify(body) }).then((res) => res.data),
  deleteCinema: (id: string) => apiFetch<void>(`/cinemas/${id}`, { method: "DELETE" }),

  showtimes: (query = "") =>
    apiFetch<ApiList<ShowtimeView>>(`/showtimes${query}`).then((res) => res.data),
  createShowtime: (body: Partial<ShowtimeView>) =>
    apiFetch<ApiItem<ShowtimeView>>("/showtimes", { method: "POST", body: JSON.stringify(body) }).then((res) => res.data),
  updateShowtime: (id: string, body: Partial<ShowtimeView>) =>
    apiFetch<ApiItem<ShowtimeView>>(`/showtimes/${id}`, { method: "PATCH", body: JSON.stringify(body) }).then((res) => res.data),
  deleteShowtime: (id: string) => apiFetch<void>(`/showtimes/${id}`, { method: "DELETE" }),

  users: () => apiFetch<ApiList<User>>("/users").then((res) => res.data),
  createUser: (body: Partial<User>) =>
    apiFetch<ApiItem<User>>("/users", { method: "POST", body: JSON.stringify(body) }).then((res) => res.data),
  updateUser: (id: string, body: Partial<User>) =>
    apiFetch<ApiItem<User>>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }).then((res) => res.data),
  deleteUser: (id: string) => apiFetch<void>(`/users/${id}`, { method: "DELETE" }),

  bookings: () => apiFetch<ApiList<BookingView>>("/bookings").then((res) => res.data),
  createBooking: (body: Record<string, unknown>) =>
    apiFetch<ApiItem<BookingView>>("/bookings", { method: "POST", body: JSON.stringify(body) }).then((res) => res.data),
  updateBooking: (id: string, body: Partial<BookingView>) =>
    apiFetch<ApiItem<BookingView>>(`/bookings/${id}`, { method: "PATCH", body: JSON.stringify(body) }).then((res) => res.data),
  deleteBooking: (id: string) => apiFetch<void>(`/bookings/${id}`, { method: "DELETE" }),
  payBooking: (id: string) =>
    apiFetch<ApiItem<BookingView>>(`/bookings/${id}/pay`, { method: "POST" }).then((res) => res.data),

  stats: () => apiFetch<ApiItem<DashboardStats>>("/stats").then((res) => res.data),
};
