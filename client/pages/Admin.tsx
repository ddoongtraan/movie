import { FormEvent, ReactNode, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  Film,
  Gift,
  LogOut,
  MapPin,
  Menu,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  BookingView,
  Cinema,
  CinemaStatus,
  Movie,
  MovieStatus,
  SHOWTIME_HOURS,
  ShowtimeView,
  User,
  UserRole,
  UserStatus,
} from "@shared/api";
import { GoogleSignInButton } from "@/components/google-sign-in";
import { apiFetch } from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { PromotionAdmin } from "@/components/promotion-admin";
import {
  bookingStatusLabel,
  cinemaApi,
  cinemaStatusLabel,
  formatMoney,
  movieStatusLabel,
  userRoleLabel,
  userStatusLabel,
} from "@/lib/cinema";

type Section = "Tổng quan" | "Phim" | "Lịch chiếu" | "Rạp chiếu" | "Người dùng" | "Đơn vé" | "Khuyến mại";

const navItems: { label: Section; icon: typeof BarChart3 }[] = [
  { label: "Tổng quan", icon: BarChart3 },
  { label: "Phim", icon: Film },
  { label: "Lịch chiếu", icon: CalendarDays },
  { label: "Rạp chiếu", icon: MapPin },
  { label: "Khuyến mại", icon: Gift },
  { label: "Người dùng", icon: Users },
  { label: "Đơn vé", icon: Ticket },
];

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [section, setSection] = useState<Section>("Tổng quan");
  const [mobileNav, setMobileNav] = useState(false);

  if (!loggedIn) return <AdminLogin onLogin={() => setLoggedIn(true)} />;

  return (
    <main className="min-h-screen bg-[#f4f5f0] text-[#171914]">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-black/5 bg-[#151515] p-5 text-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo/logo-vnua.jpg" alt="Học viện Nông nghiệp Việt Nam" className="h-11 w-11 rounded-full object-cover" />
            <b className="text-xl tracking-[-0.06em]">vnua <span className="text-[#e6ff54]">cinema</span></b>
          </Link>
          <button onClick={() => setMobileNav(false)} className="lg:hidden"><X size={18} /></button>
        </div>
        <div className="mt-10">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Quản trị hệ thống</p>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              data-testid={`admin-nav-${label}`}
              onClick={() => { setSection(label); setMobileNav(false); }}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${section === label ? "bg-[#e6ff54] text-black" : "text-white/55 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={17} /> {label}
            </button>
          ))}
        </div>
        <div className="absolute bottom-5 left-5 right-5 border-t border-white/10 pt-4">
          <button onClick={() => setLoggedIn(false)} className="flex items-center gap-3 px-3 py-2 text-sm text-white/50 hover:text-white">
            <LogOut size={17} /> Đăng xuất
          </button>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="flex h-20 items-center justify-between border-b border-black/5 bg-white px-5 sm:px-8">
          <button onClick={() => setMobileNav(true)} className="lg:hidden"><Menu size={20} /></button>
          <div className="hidden items-center gap-2 text-sm text-black/40 sm:flex">
            <ShieldCheck size={16} className="text-[#809300]" /> Hệ thống quản trị VNUA Cinema
          </div>
          <div className="flex items-center gap-3">
            <button className="grid h-9 w-9 place-items-center rounded-full bg-black/5 text-black/50"><Search size={16} /></button>
            <div className="flex items-center gap-2 border-l border-black/10 pl-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e6ff54] text-xs font-bold">AD</span>
              <span className="hidden text-sm font-semibold sm:block">Admin VNUA</span>
            </div>
          </div>
        </header>
        <AdminBody section={section} onNavigate={setSection} />
      </div>
    </main>
  );
}

function AdminBody({ section, onNavigate }: { section: Section; onNavigate: (section: Section) => void }) {
  const queryClient = useQueryClient();
  const moviesQuery = useQuery({ queryKey: ["movies"], queryFn: cinemaApi.movies });
  const cinemasQuery = useQuery({ queryKey: ["cinemas"], queryFn: cinemaApi.cinemas });
  const showtimesQuery = useQuery({ queryKey: ["showtimes"], queryFn: () => cinemaApi.showtimes() });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: cinemaApi.users });
  const bookingsQuery = useQuery({ queryKey: ["bookings"], queryFn: cinemaApi.bookings });
  const statsQuery = useQuery({ queryKey: ["stats"], queryFn: cinemaApi.stats });

  const [movieModal, setMovieModal] = useState<Movie | "new" | null>(null);
  const [cinemaModal, setCinemaModal] = useState<Cinema | "new" | null>(null);
  const [showtimeModal, setShowtimeModal] = useState<ShowtimeView | "new" | null>(null);
  const [userModal, setUserModal] = useState<User | "new" | null>(null);
  const [promoToken, setPromoToken] = useState(0);

  const invalidate = (...keys: string[]) => keys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));

  const addLabel = section === "Phim"
    ? "Thêm phim mới"
    : section === "Lịch chiếu"
      ? "Thêm lịch chiếu"
      : section === "Rạp chiếu"
        ? "Thêm rạp"
        : section === "Người dùng"
          ? "Thêm người dùng"
          : section === "Khuyến mại"
            ? "Thêm chương trình"
            : "";

  const handleAdd = () => {
    if (section === "Phim") setMovieModal("new");
    if (section === "Lịch chiếu") setShowtimeModal("new");
    if (section === "Rạp chiếu") setCinemaModal("new");
    if (section === "Người dùng") setUserModal("new");
    if (section === "Khuyến mại") setPromoToken((value) => value + 1);
  };

  return (
    <div className="p-5 sm:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#809300]">Xin chào, Admin</p>
          <h1 className="mt-2 text-3xl font-black tracking-[-0.06em]">{section}</h1>
        </div>
        {addLabel && (
          <button onClick={handleAdd} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171914] px-4 py-3 text-sm font-bold text-white">
            <Plus size={16} /> {addLabel}
          </button>
        )}
      </div>
      {section === "Tổng quan" && (
        <Overview
          ticketsToday={statsQuery.data?.ticketsToday ?? 0}
          revenue={statsQuery.data?.revenue ?? 0}
          showingMovies={statsQuery.data?.showingMovies ?? 0}
          users={statsQuery.data?.users ?? 0}
          revenueByDay={statsQuery.data?.revenueByDay ?? [0, 0, 0, 0, 0, 0, 0]}
          onNavigate={onNavigate}
        />
      )}
      {section === "Phim" && (
        <MovieTable
          movies={moviesQuery.data ?? []}
          isLoading={moviesQuery.isLoading}
          onEdit={setMovieModal}
          onDelete={async (movie) => {
            if (!confirm(`Xóa phim "${movie.title}"?`)) return;
            await cinemaApi.deleteMovie(movie.id);
            toast.success("Đã xóa phim");
            invalidate("movies", "showtimes", "stats", "featured-movie");
          }}
        />
      )}
      {section === "Lịch chiếu" && (
        <ShowtimeTable
          showtimes={showtimesQuery.data ?? []}
          isLoading={showtimesQuery.isLoading}
          onEdit={setShowtimeModal}
          onDelete={async (showtime) => {
            if (!confirm("Xóa lịch chiếu này?")) return;
            await cinemaApi.deleteShowtime(showtime.id);
            toast.success("Đã xóa lịch chiếu");
            invalidate("showtimes");
          }}
        />
      )}
      {section === "Rạp chiếu" && (
        <CinemaTable
          cinemas={cinemasQuery.data ?? []}
          isLoading={cinemasQuery.isLoading}
          onEdit={setCinemaModal}
          onDelete={async (cinema) => {
            if (!confirm(`Xóa rạp "${cinema.name}"?`)) return;
            await cinemaApi.deleteCinema(cinema.id);
            toast.success("Đã xóa rạp");
            invalidate("cinemas", "showtimes");
          }}
        />
      )}
      {section === "Người dùng" && (
        <UserTable
          users={usersQuery.data ?? []}
          isLoading={usersQuery.isLoading}
          onEdit={setUserModal}
          onDelete={async (user) => {
            if (!confirm(`Xóa người dùng "${user.name}"?`)) return;
            await cinemaApi.deleteUser(user.id);
            toast.success("Đã xóa người dùng");
            invalidate("users", "stats");
          }}
        />
      )}
      {section === "Khuyến mại" && <PromotionAdmin openToken={promoToken} />}
      {section === "Đơn vé" && (
        <BookingTable
          bookings={bookingsQuery.data ?? []}
          isLoading={bookingsQuery.isLoading}
          onPay={async (booking) => {
            await cinemaApi.payBooking(booking.id);
            toast.success("Đã xác nhận thanh toán");
            invalidate("bookings", "stats", "showtimes", "users");
          }}
          onDelete={async (booking) => {
            if (!confirm(`Xóa đơn ${booking.ticketCode}?`)) return;
            await cinemaApi.deleteBooking(booking.id);
            toast.success("Đã xóa đơn vé");
            invalidate("bookings", "stats", "showtimes", "users");
          }}
        />
      )}
      {movieModal && (
        <MovieModal
          movie={movieModal === "new" ? null : movieModal}
          onClose={() => setMovieModal(null)}
          onSaved={() => {
            setMovieModal(null);
            invalidate("movies", "showtimes", "stats", "featured-movie");
          }}
        />
      )}
      {cinemaModal && (
        <CinemaModal
          cinema={cinemaModal === "new" ? null : cinemaModal}
          onClose={() => setCinemaModal(null)}
          onSaved={() => {
            setCinemaModal(null);
            invalidate("cinemas");
          }}
        />
      )}
      {showtimeModal && (
        <ShowtimeModal
          showtime={showtimeModal === "new" ? null : showtimeModal}
          movies={moviesQuery.data ?? []}
          cinemas={cinemasQuery.data ?? []}
          onClose={() => setShowtimeModal(null)}
          onSaved={() => {
            setShowtimeModal(null);
            invalidate("showtimes");
          }}
        />
      )}
      {userModal && (
        <UserModal
          user={userModal === "new" ? null : userModal}
          onClose={() => setUserModal(null)}
          onSaved={() => {
            setUserModal(null);
            invalidate("users", "stats");
          }}
        />
      )}
    </div>
  );
}

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handlePasswordLogin = async () => {
    setError("");
    setIsGoogleLoading(true);
    try {
      await apiFetch("/auth/admin/login", { method: "POST", body: JSON.stringify({ email, password }) });
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đăng nhập được");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogle = async (credential: string) => {
    setError("");
    setIsGoogleLoading(true);
    try {
      await cinemaApi.googleLogin(credential, "admin");
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đăng nhập được bằng Google");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-5 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#101010] bg-cover bg-center"
        style={{ backgroundImage: "url('/logo/bg-login-cinema.png')" }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-black/45" />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-[#191919]/90 p-7 shadow-2xl backdrop-blur-md sm:p-10">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo/logo-vnua.jpg" alt="Học viện Nông nghiệp Việt Nam" className="h-11 w-11 rounded-full object-cover" />
          <b className="text-xl tracking-[-0.06em]">vnua <span className="text-[#e6ff54]">cinema</span></b>
        </Link>
        <div className="mt-12">
          <h1 className="mt-3 text-3xl font-black tracking-[-0.06em]">Đăng nhập </h1>
          <label className="mt-8 block text-xs font-semibold text-white/55">Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@vnuacinema.vn" className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#e6ff54]" /></label>
          <label className="mt-4 block text-xs font-semibold text-white/55">Mật khẩu<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="••••••••" className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#e6ff54]" /></label>
          <button data-testid="admin-login" disabled={!email || !password || isGoogleLoading} onClick={handlePasswordLogin} className="mt-6 w-full rounded-xl bg-[#e6ff54] py-3.5 text-sm font-bold text-black disabled:opacity-40">Đăng nhập</button>
          <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
            <span className="h-px flex-1 bg-white/10" />
            hoặc
            <span className="h-px flex-1 bg-white/10" />
          </div>
          <GoogleSignInButton onCredential={handleGoogle} onError={setError} />
          {isGoogleLoading && <p className="mt-3 text-center text-xs text-white/40">Đang xác thực Google...</p>}
          {error && <p className="mt-3 text-center text-xs text-red-300">{error}</p>}

        </div>
      </div>
    </main>
  );
}

function Overview({ ticketsToday, revenue, showingMovies, users, revenueByDay, onNavigate }: {
  ticketsToday: number;
  revenue: number;
  showingMovies: number;
  users: number;
  revenueByDay: number[];
  onNavigate: (section: Section) => void;
}) {
  const maxRevenue = Math.max(...revenueByDay, 1);
  const stats = [
    { label: "Vé hôm nay", value: ticketsToday.toLocaleString("vi-VN"), change: "Theo đơn đã thanh toán", icon: Ticket },
    { label: "Doanh thu", value: formatMoney(revenue), change: "Tổng đơn đã thanh toán", icon: BarChart3 },
    { label: "Phim đang chiếu", value: String(showingMovies), change: "Từ danh sách phim", icon: Film },
    { label: "Người dùng", value: String(users), change: "Tài khoản trong hệ thống", icon: Users },
  ];
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, change, icon: Icon }) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff7c5] text-[#809300]"><Icon size={18} /></span>
              <span className="text-xs font-bold text-[#809300]">{change}</span>
            </div>
            <p className="mt-6 text-sm text-black/45">{label}</p>
            <p className="mt-1 text-2xl font-black">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold">Doanh thu 7 ngày</h2>
              <p className="mt-1 text-xs text-black/40">Tổng quan theo ngày</p>
            </div>
            <span className="rounded-full bg-[#eff7c5] px-3 py-1 text-xs font-bold text-[#809300]">Tuần này</span>
          </div>
          <div className="mt-8 flex h-48 items-end gap-3">
            {revenueByDay.map((value, index) => (
              <div key={index} className="flex flex-1 flex-col items-center gap-2">
                <div className={`w-full rounded-t-lg ${index === revenueByDay.length - 1 ? "bg-[#e6ff54]" : "bg-[#dfe9bd]"}`} style={{ height: `${Math.max(8, (value / maxRevenue) * 100)}%` }} />
                <span className="text-[10px] text-black/35">N{index + 1}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-[#171914] p-6 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Truy cập nhanh</h2>
            <BarChart3 size={18} className="text-[#e6ff54]" />
          </div>
          <p className="mt-2 text-sm leading-6 text-white/45">Các thao tác quản trị thường dùng.</p>
          <div className="mt-6 space-y-2">
            {(["Phim", "Lịch chiếu", "Khuyến mại"] as Section[]).map((item) => (
              <button key={item} onClick={() => onNavigate(item)} className="flex w-full items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm text-white/75 hover:bg-white/10">
                {item}<span>→</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TableShell({ title, subtitle, count, children }: { title: string; subtitle: string; count: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-black/5 p-5">
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="mt-1 text-xs text-black/40">{subtitle}</p>
        </div>
        <span className="text-xs text-black/40">{count}</span>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

function MovieTable({ movies, isLoading, onEdit, onDelete }: {
  movies: Movie[];
  isLoading: boolean;
  onEdit: (movie: Movie) => void;
  onDelete: (movie: Movie) => void;
}) {
  return (
    <TableShell title="Danh sách phim" subtitle="Quản lý thông tin, trạng thái và trailer MP4" count={`${movies.length} phim`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#fafbf7] text-xs text-black/40">
          <tr>
            <th className="px-5 py-4">Tên phim</th>
            <th>Thể loại</th>
            <th>Thời lượng</th>
            <th>Trạng thái</th>
            <th>Trailer</th>
            <th>Rating</th>
            <th className="pr-5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={7} className="px-5 py-10 text-center text-black/40">Đang tải...</td></tr>}
          {movies.map((movie) => (
            <tr key={movie.id} className="border-t border-black/5">
              <td className="px-5 py-4 font-bold">{movie.title}</td>
              <td className="text-black/50">{movie.genre}</td>
              <td className="text-black/50">{movie.duration}</td>
              <td><span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">{movieStatusLabel[movie.status]}</span></td>
              <td className="text-black/50">{movie.trailerUrl ? "Đã có MP4" : "Chưa có"}</td>
              <td className="font-bold">★ {movie.rating}</td>
              <td className="pr-5 text-right">
                <button onClick={() => onEdit(movie)} className="mr-2 text-black/40 hover:text-black"><Pencil size={16} /></button>
                <button onClick={() => onDelete(movie)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

function ShowtimeTable({ showtimes, isLoading, onEdit, onDelete }: {
  showtimes: ShowtimeView[];
  isLoading: boolean;
  onEdit: (showtime: ShowtimeView) => void;
  onDelete: (showtime: ShowtimeView) => void;
}) {
  return (
    <TableShell title="Quản lý lịch chiếu" subtitle="Suất chiếu theo phim, rạp và ngày" count={`${showtimes.length} suất`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#fafbf7] text-xs text-black/40">
          <tr>
            <th className="px-5 py-4">Phim</th>
            <th>Ngày · giờ</th>
            <th>Rạp</th>
            <th>Ghế</th>
            <th className="pr-5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={5} className="px-5 py-10 text-center text-black/40">Đang tải...</td></tr>}
          {showtimes.slice(0, 40).map((showtime) => (
            <tr key={showtime.id} className="border-t border-black/5">
              <td className="px-5 py-4 font-bold">{showtime.movieTitle}</td>
              <td className="text-black/50">{showtime.date} · {showtime.time}</td>
              <td className="text-black/50">{showtime.cinemaName}</td>
              <td><span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">{showtime.soldSeats.length} / {showtime.totalSeats} ghế</span></td>
              <td className="pr-5 text-right">
                <button onClick={() => onEdit(showtime)} className="mr-2 text-black/40 hover:text-black"><Pencil size={16} /></button>
                <button onClick={() => onDelete(showtime)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

function CinemaTable({ cinemas, isLoading, onEdit, onDelete }: {
  cinemas: Cinema[];
  isLoading: boolean;
  onEdit: (cinema: Cinema) => void;
  onDelete: (cinema: Cinema) => void;
}) {
  return (
    <TableShell title="Quản lý rạp chiếu" subtitle="Thông tin cụm rạp VNUA Cinema" count={`${cinemas.length} rạp`}>
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-[#fafbf7] text-xs text-black/40">
          <tr>
            <th className="px-5 py-4">Tên rạp</th>
            <th>Địa chỉ</th>
            <th>Phòng</th>
            <th>Trạng thái</th>
            <th className="pr-5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={5} className="px-5 py-10 text-center text-black/40">Đang tải...</td></tr>}
          {cinemas.map((cinema) => (
            <tr key={cinema.id} className="border-t border-black/5">
              <td className="px-5 py-4 font-bold">{cinema.name}</td>
              <td className="text-black/50">{cinema.address}</td>
              <td className="text-black/50">{cinema.rooms} phòng</td>
              <td><span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">{cinemaStatusLabel[cinema.status]}</span></td>
              <td className="pr-5 text-right">
                <button onClick={() => onEdit(cinema)} className="mr-2 text-black/40 hover:text-black"><Pencil size={16} /></button>
                <button onClick={() => onDelete(cinema)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

function UserTable({ users, isLoading, onEdit, onDelete }: {
  users: User[];
  isLoading: boolean;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}) {
  return (
    <TableShell title="Quản lý người dùng" subtitle="Tài khoản khách hàng và quản trị" count={`${users.length} người`}>
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-[#fafbf7] text-xs text-black/40">
          <tr>
            <th className="px-5 py-4">Tên</th>
            <th>Email</th>
            <th>Vai trò</th>
            <th>Trạng thái</th>
            <th className="pr-5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={5} className="px-5 py-10 text-center text-black/40">Đang tải...</td></tr>}
          {users.map((user) => (
            <tr key={user.id} className="border-t border-black/5">
              <td className="px-5 py-4 font-bold">{user.name}</td>
              <td className="text-black/50">{user.email}</td>
              <td className="text-black/50">{userRoleLabel[user.role]} · {user.tickets ?? 0} vé</td>
              <td><span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">{userStatusLabel[user.status]}</span></td>
              <td className="pr-5 text-right">
                <button onClick={() => onEdit(user)} className="mr-2 text-black/40 hover:text-black"><Pencil size={16} /></button>
                <button onClick={() => onDelete(user)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

function BookingTable({ bookings, isLoading, onPay, onDelete }: {
  bookings: BookingView[];
  isLoading: boolean;
  onPay: (booking: BookingView) => void;
  onDelete: (booking: BookingView) => void;
}) {
  return (
    <TableShell title="Quản lý đơn vé" subtitle="Đơn đặt ghế và trạng thái thanh toán" count={`${bookings.length} đơn`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#fafbf7] text-xs text-black/40">
          <tr>
            <th className="px-5 py-4">Mã vé</th>
            <th>Phim</th>
            <th>Khách</th>
            <th>Trạng thái</th>
            <th className="pr-5 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && <tr><td colSpan={5} className="px-5 py-10 text-center text-black/40">Đang tải...</td></tr>}
          {bookings.map((booking) => (
            <tr key={booking.id} className="border-t border-black/5">
              <td className="px-5 py-4 font-bold">{booking.ticketCode}</td>
              <td className="text-black/50">{booking.movieTitle} · {booking.seats.join(", ")}</td>
              <td className="text-black/50">{booking.customerName}</td>
              <td><span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">{bookingStatusLabel[booking.status]} · {formatMoney(booking.total)}{booking.discount > 0 ? ` · giảm ${formatMoney(booking.discount)}` : ""}</span></td>
              <td className="pr-5 text-right">
                {booking.status === "PENDING" && (
                  <button onClick={() => onPay(booking)} className="mr-3 text-xs font-bold text-[#718300]">Thanh toán</button>
                )}
                <button onClick={() => onDelete(booking)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-bold text-black/50">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

const inputClass = "w-full rounded-xl border border-black/10 bg-[#fafbf7] px-4 py-3 text-sm outline-none focus:border-[#809300]";

function MovieModal({ movie, onClose, onSaved }: { movie: Movie | null; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(movie?.title ?? "");
  const [genre, setGenre] = useState(movie?.genre ?? "");
  const [duration, setDuration] = useState(movie?.duration ?? "");
  const [synopsis, setSynopsis] = useState(movie?.synopsis ?? "");
  const [rating, setRating] = useState(String(movie?.rating ?? ""));
  const [reviews, setReviews] = useState(movie?.reviews ?? "");
  const [status, setStatus] = useState<MovieStatus>(movie?.status ?? "COMING_SOON");
  const [image, setImage] = useState(movie?.image ?? "");
  const [featured, setFeatured] = useState(movie?.featured ?? false);
  const [trailerFile, setTrailerFile] = useState<File | null>(null);
  const [removeTrailer, setRemoveTrailer] = useState(false);
  const preview = useMemo(() => {
    if (removeTrailer) return "";
    if (trailerFile) return URL.createObjectURL(trailerFile);
    return movie?.trailerUrl ? mediaUrl(movie.trailerUrl) : "";
  }, [movie?.trailerUrl, removeTrailer, trailerFile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = new FormData();
      body.set("title", title.trim());
      body.set("genre", genre.trim() || "Chưa phân loại");
      body.set("duration", duration.trim() || "--");
      body.set("synopsis", synopsis.trim() || "Đang cập nhật.");
      body.set("rating", rating || "0");
      body.set("reviews", reviews.trim() || "0");
      body.set("status", status);
      body.set("image", image.trim());
      body.set("featured", String(featured));
      if (removeTrailer) body.set("removeTrailer", "true");
      if (trailerFile) body.set("trailer", trailerFile);
      return movie ? cinemaApi.updateMovie(movie.id, body) : cinemaApi.createMovie(body);
    },
    onSuccess: () => {
      toast.success(movie ? "Đã cập nhật phim" : "Đã thêm phim");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    saveMutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{movie ? "Sửa phim" : "Thêm phim mới"}</h2>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Tên phim"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Nhập tên phim" className={inputClass} required /></Field>
          <Field label="Thể loại"><input value={genre} onChange={(event) => setGenre(event.target.value)} placeholder="Sci-Fi / Drama" className={inputClass} /></Field>
          <Field label="Thời lượng"><input value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="2h 10m" className={inputClass} /></Field>
          <Field label="Rating"><input type="number" min="0" max="10" step="0.1" value={rating} onChange={(event) => setRating(event.target.value)} className={inputClass} /></Field>
          <Field label="Lượt đánh giá"><input value={reviews} onChange={(event) => setReviews(event.target.value)} placeholder="1.2k" className={inputClass} /></Field>
          <Field label="Trạng thái">
            <select value={status} onChange={(event) => setStatus(event.target.value as MovieStatus)} className={inputClass}>
              <option value="NOW_SHOWING">Đang chiếu</option>
              <option value="COMING_SOON">Sắp chiếu</option>
            </select>
          </Field>
          <div className="sm:col-span-2"><Field label="Tóm tắt"><textarea value={synopsis} onChange={(event) => setSynopsis(event.target.value)} rows={3} className={inputClass} /></Field></div>
          <div className="sm:col-span-2"><Field label="Ảnh poster (URL)"><input value={image} onChange={(event) => setImage(event.target.value)} placeholder="https://..." className={inputClass} /></Field></div>
          <div className="sm:col-span-2">
            <Field label="Trailer MP4">
              <input
                type="file"
                accept="video/mp4,.mp4"
                onChange={(event) => {
                  setTrailerFile(event.target.files?.[0] ?? null);
                  setRemoveTrailer(false);
                }}
                className={inputClass}
              />
            </Field>
            {preview && (
              <video key={preview} controls className="mt-3 max-h-48 w-full rounded-xl bg-black">
                <source src={preview} type="video/mp4" />
              </video>
            )}
            {movie?.trailerUrl && !removeTrailer && (
              <button type="button" onClick={() => { setTrailerFile(null); setRemoveTrailer(true); }} className="mt-2 text-xs font-bold text-red-500">
                Xóa trailer hiện tại
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} />
            Đặt làm trailer nổi bật
          </label>
        </div>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-black/10 py-3 text-sm font-bold">Hủy</button>
          <button type="submit" disabled={!title.trim() || saveMutation.isPending} className="flex-1 rounded-xl bg-[#171914] py-3 text-sm font-bold text-white disabled:opacity-40">
            {saveMutation.isPending ? "Đang lưu..." : movie ? "Lưu thay đổi" : "Thêm phim"}
          </button>
        </div>
      </form>
    </div>
  );
}

function CinemaModal({ cinema, onClose, onSaved }: { cinema: Cinema | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(cinema?.name ?? "");
  const [address, setAddress] = useState(cinema?.address ?? "");
  const [rooms, setRooms] = useState(String(cinema?.rooms ?? "4"));
  const [status, setStatus] = useState<CinemaStatus>(cinema?.status ?? "ACTIVE");
  const saveMutation = useMutation({
    mutationFn: () => {
      const body = { name, address, rooms: Number(rooms), status };
      return cinema ? cinemaApi.updateCinema(cinema.id, body) : cinemaApi.createCinema(body);
    },
    onSuccess: () => {
      toast.success(cinema ? "Đã cập nhật rạp" : "Đã thêm rạp");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <form onSubmit={(event) => { event.preventDefault(); saveMutation.mutate(); }} className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{cinema ? "Sửa rạp" : "Thêm rạp"}</h2>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-6 space-y-4">
          <Field label="Tên rạp"><input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required /></Field>
          <Field label="Địa chỉ"><input value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} required /></Field>
          <Field label="Số phòng"><input type="number" min="1" value={rooms} onChange={(event) => setRooms(event.target.value)} className={inputClass} /></Field>
          <Field label="Trạng thái">
            <select value={status} onChange={(event) => setStatus(event.target.value as CinemaStatus)} className={inputClass}>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="MAINTENANCE">Đang bảo trì</option>
            </select>
          </Field>
        </div>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-black/10 py-3 text-sm font-bold">Hủy</button>
          <button type="submit" disabled={saveMutation.isPending} className="flex-1 rounded-xl bg-[#171914] py-3 text-sm font-bold text-white">Lưu</button>
        </div>
      </form>
    </div>
  );
}

function ShowtimeModal({ showtime, movies, cinemas, onClose, onSaved }: {
  showtime: ShowtimeView | null;
  movies: Movie[];
  cinemas: Cinema[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [movieId, setMovieId] = useState(showtime?.movieId ?? movies[0]?.id ?? "");
  const [cinemaId, setCinemaId] = useState(showtime?.cinemaId ?? cinemas[0]?.id ?? "");
  const [date, setDate] = useState(showtime?.date ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(showtime?.time ?? SHOWTIME_HOURS[0]);
  const [totalSeats, setTotalSeats] = useState(String(showtime?.totalSeats ?? 64));
  const saveMutation = useMutation({
    mutationFn: () => {
      const body = { movieId, cinemaId, date, time, totalSeats: Number(totalSeats) };
      return showtime ? cinemaApi.updateShowtime(showtime.id, body) : cinemaApi.createShowtime(body);
    },
    onSuccess: () => {
      toast.success(showtime ? "Đã cập nhật lịch chiếu" : "Đã thêm lịch chiếu");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <form onSubmit={(event) => { event.preventDefault(); saveMutation.mutate(); }} className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{showtime ? "Sửa lịch chiếu" : "Thêm lịch chiếu"}</h2>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-6 space-y-4">
          <Field label="Phim">
            <select value={movieId} onChange={(event) => setMovieId(event.target.value)} className={inputClass}>
              {movies.map((movie) => <option key={movie.id} value={movie.id}>{movie.title}</option>)}
            </select>
          </Field>
          <Field label="Rạp">
            <select value={cinemaId} onChange={(event) => setCinemaId(event.target.value)} className={inputClass}>
              {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
            </select>
          </Field>
          <Field label="Ngày"><input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} /></Field>
          <Field label="Giờ">
            <select value={time} onChange={(event) => setTime(event.target.value)} className={inputClass}>
              {SHOWTIME_HOURS.map((hour) => <option key={hour} value={hour}>{hour}</option>)}
            </select>
          </Field>
          <Field label="Tổng ghế"><input type="number" min="1" value={totalSeats} onChange={(event) => setTotalSeats(event.target.value)} className={inputClass} /></Field>
        </div>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-black/10 py-3 text-sm font-bold">Hủy</button>
          <button type="submit" disabled={saveMutation.isPending} className="flex-1 rounded-xl bg-[#171914] py-3 text-sm font-bold text-white">Lưu</button>
        </div>
      </form>
    </div>
  );
}

function UserModal({ user, onClose, onSaved }: { user: User | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<UserRole>(user?.role ?? "CUSTOMER");
  const [status, setStatus] = useState<UserStatus>(user?.status ?? "ACTIVE");
  const saveMutation = useMutation({
    mutationFn: () => {
      const body = { name, email, role, status };
      return user ? cinemaApi.updateUser(user.id, body) : cinemaApi.createUser(body);
    },
    onSuccess: () => {
      toast.success(user ? "Đã cập nhật người dùng" : "Đã thêm người dùng");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <form onSubmit={(event) => { event.preventDefault(); saveMutation.mutate(); }} className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{user ? "Sửa người dùng" : "Thêm người dùng"}</h2>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-6 space-y-4">
          <Field label="Họ và tên"><input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required /></Field>
          <Field label="Email"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} required /></Field>
          <Field label="Vai trò">
            <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className={inputClass}>
              <option value="CUSTOMER">Khách hàng</option>
              <option value="ADMIN">Quản trị</option>
            </select>
          </Field>
          <Field label="Trạng thái">
            <select value={status} onChange={(event) => setStatus(event.target.value as UserStatus)} className={inputClass}>
              <option value="ACTIVE">Hoạt động</option>
              <option value="LOCKED">Đã khóa</option>
            </select>
          </Field>
        </div>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-black/10 py-3 text-sm font-bold">Hủy</button>
          <button type="submit" disabled={saveMutation.isPending} className="flex-1 rounded-xl bg-[#171914] py-3 text-sm font-bold text-white">Lưu</button>
        </div>
      </form>
    </div>
  );
}
