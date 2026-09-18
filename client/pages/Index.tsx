import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  Clock3,
  Film,
  MapPin,
  Menu,
  Play,
  Search,
  Sparkles,
  Star,
  Ticket,
  UserRound,
  X,
} from "lucide-react";

const movies = [
  {
    id: "dune-part-two",
    title: "Dune: Part Two",
    genre: "Sci-Fi / Drama",
    duration: "2h 46m",
    rating: "8.8",
    badge: "Đang chiếu",
    synopsis: "Paul Atreides đoàn tụ với Chani và người Fremen trong hành trình báo thù.",
    reviews: "2.4k",
    image: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "the-wild-robot",
    title: "The Wild Robot",
    genre: "Animation / Family",
    duration: "1h 42m",
    rating: "9.1",
    badge: "Đang chiếu",
    synopsis: "Một robot thông minh học cách sinh tồn và trở thành người bạn bất ngờ.",
    reviews: "1.8k",
    image: "https://images.unsplash.com/photo-1513106580091-1d82408b8cd5?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "challengers",
    title: "Challengers",
    genre: "Drama / Romance",
    duration: "2h 11m",
    rating: "8.3",
    badge: "Đang chiếu",
    synopsis: "Ba tay vợt bị cuốn vào mối quan hệ đầy cạnh tranh và khao khát.",
    reviews: "986",
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "furiosa",
    title: "Furiosa",
    genre: "Action / Adventure",
    duration: "2h 28m",
    rating: "8.6",
    badge: "Sắp chiếu",
    synopsis: "Hành trình sinh tồn và trả thù giữa vùng đất hoang tàn hậu tận thế.",
    reviews: "1.2k",
    image: "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=900&q=85",
  },
];

const makeDays = () => Array.from({ length: 7 }, (_, index) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + index);
  return {
    day: index === 0 ? "Hôm nay" : index === 1 ? "Ngày mai" : date.toLocaleDateString("vi-VN", { weekday: "long" }),
    date: date.toLocaleDateString("vi-VN", { day: "2-digit" }),
    weekday: date.toLocaleDateString("vi-VN", { weekday: "short" }).replace(".", ""),
  };
});

export default function Index() {
  const [activeDay, setActiveDay] = useState(0);
  const [activeFilter, setActiveFilter] = useState("Tất cả");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [trailerOpen, setTrailerOpen] = useState(false);
  const days = useMemo(makeDays, []);

  const visibleMovies = useMemo(() => {
    return movies.filter((movie) => {
      const matchesFilter = activeFilter === "Tất cả" || movie.badge === activeFilter;
      const matchesSearch = movie.title.toLowerCase().includes(query.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, query]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#101010] text-white">
      <header className="relative z-20 mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 lg:px-10">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Cineva home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6ff54] text-[#121212]"><Film size={19} strokeWidth={2.5} /></span>
          <span className="text-xl font-extrabold tracking-[-0.06em]">cineva<span className="text-[#e6ff54]">.</span></span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-white/60 md:flex">
          <a href="#movies" className="text-white">Khám phá</a>
          <a href="#schedule" className="hover:text-white">Lịch chiếu</a>
          <a href="#offers" className="hover:text-white">Ưu đãi</a>
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setSearchOpen(!searchOpen)} className="grid h-10 w-10 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white" aria-label="Tìm kiếm">
            {searchOpen ? <X size={19} /> : <Search size={19} />}
          </button>
          <button className="hidden h-10 items-center gap-2 rounded-full border border-white/10 px-4 text-sm font-semibold text-white/80 transition hover:border-white/25 hover:bg-white/5 sm:flex"><UserRound size={16} /> Đăng nhập</button>
          <button onClick={() => setMenuOpen(!menuOpen)} className="grid h-10 w-10 place-items-center rounded-full bg-white/5 md:hidden" aria-label="Mở menu"><Menu size={18} /></button>
        </div>
      </header>
      {searchOpen && <div className="absolute left-0 right-0 top-[76px] z-30 border-y border-white/10 bg-[#151515] px-5 py-4 lg:px-10"><div className="mx-auto flex max-w-[1320px] items-center gap-3"><Search size={18} className="text-white/40" /><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên phim..." className="w-full bg-transparent text-sm outline-none placeholder:text-white/30" /></div></div>}
      {menuOpen && <div className="absolute right-5 top-[76px] z-30 rounded-2xl border border-white/10 bg-[#1b1b1b] p-3 shadow-2xl md:hidden"><a href="#movies" className="block rounded-xl px-4 py-3 text-sm text-white/80">Khám phá</a><a href="#schedule" className="block rounded-xl px-4 py-3 text-sm text-white/80">Lịch chiếu</a><a href="#offers" className="block rounded-xl px-4 py-3 text-sm text-white/80">Ưu đãi</a></div>}

      <section className="relative mx-auto grid min-h-[570px] max-w-[1320px] items-center px-5 pb-16 pt-10 lg:grid-cols-[1fr_0.8fr] lg:px-10 lg:pb-20 lg:pt-14">
        <div className="relative z-10 max-w-[650px]">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#e6ff54]/20 bg-[#e6ff54]/10 px-3.5 py-2 text-xs font-semibold text-[#e6ff54]"><Sparkles size={13} /> Điện ảnh theo cách của bạn</div>
          <h1 className="max-w-[640px] text-[clamp(3.3rem,8vw,7.2rem)] font-black leading-[0.9] tracking-[-0.08em]">Những câu chuyện<br /><span className="text-[#e6ff54]">chạm đến</span> bạn.</h1>
          <p className="mt-8 max-w-[470px] text-base leading-7 text-white/50">Đặt vé xem phim, chọn chỗ ngồi yêu thích và tận hưởng khoảnh khắc đáng nhớ tại rạp chiếu phim gần bạn.</p>
          <div className="mt-9 flex flex-wrap gap-3"><a href="#movies" className="inline-flex items-center gap-2 rounded-full bg-[#e6ff54] px-5 py-3.5 text-sm font-bold text-[#141414] transition hover:bg-[#f1ff8a]">Đặt vé ngay <ArrowRight size={17} /></a><button onClick={() => setTrailerOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3.5 text-sm font-semibold text-white/80 transition hover:bg-white/10"><Play size={15} fill="currentColor" /> Trailer nổi bật</button></div>
        </div>
        <div className="pointer-events-none absolute -right-20 top-0 h-[600px] w-[650px] opacity-80 lg:right-[-5%] lg:opacity-100"><div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(230,255,84,0.16),transparent_62%)]" /><img className="h-full w-full object-cover [mask-image:linear-gradient(to_left,black_10%,transparent_88%)]" src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85" alt="Cinema seats" /></div>
        <div className="absolute bottom-0 left-5 right-5 h-px bg-white/10 lg:left-10 lg:right-10" />
      </section>

      <section id="schedule" className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10 lg:py-16"><div className="mb-7 flex items-end justify-between"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e6ff54]">Lịch chiếu</p><h2 className="text-3xl font-bold tracking-[-0.04em]">Chọn ngày, chọn phim.</h2></div><button className="hidden items-center gap-2 text-sm text-white/50 sm:flex">TP. Hồ Chí Minh <ChevronDown size={15} /></button></div><div className="flex gap-2 overflow-x-auto pb-2">{days.map((item, index) => <button key={item.date} onClick={() => setActiveDay(index)} className={`min-w-[105px] rounded-2xl border p-3 text-left transition ${activeDay === index ? "border-[#e6ff54] bg-[#e6ff54] text-[#111]" : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25"}`}><div className="text-xs font-medium">{item.day}</div><div className="mt-1 flex items-baseline gap-1"><span className="text-2xl font-bold">{item.date}</span><span className="text-xs font-semibold">{item.weekday}</span></div></button>)}</div></section>

      <section id="movies" className="mx-auto max-w-[1320px] px-5 pb-16 lg:px-10"><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e6ff54]">Đang được yêu thích</p><h2 className="text-3xl font-bold tracking-[-0.04em]">Phim đang chiếu</h2></div><div className="flex gap-2">{["Tất cả", "Đang chiếu", "Sắp chiếu"].map((filter) => <button key={filter} onClick={() => setActiveFilter(filter)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${activeFilter === filter ? "bg-white text-black" : "bg-white/5 text-white/50 hover:bg-white/10"}`}>{filter}</button>)}</div></div><div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">{visibleMovies.map((movie) => <article key={movie.id} className="group min-w-0"><div className="relative aspect-[0.72] overflow-hidden rounded-2xl bg-[#232323]"><img src={movie.image} alt={movie.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105 group-hover:opacity-75" /><div className="absolute inset-x-3 top-3 flex justify-between"><span className="rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold backdrop-blur">{movie.badge}</span><span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold backdrop-blur"><Star size={10} fill="#e6ff54" className="text-[#e6ff54]" /> {movie.rating}</span></div><Link to={`/booking/${movie.id}`} className="absolute bottom-4 left-4 right-4 translate-y-3 rounded-xl bg-[#e6ff54] py-3 text-center text-sm font-bold text-black opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">Chọn suất chiếu</Link></div><div className="pt-4"><h3 className="font-bold tracking-[-0.02em]">{movie.title}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-white/40">{movie.synopsis}</p><div className="mt-2 flex items-center gap-2 text-xs text-white/40"><span>{movie.genre}</span><span className="h-1 w-1 rounded-full bg-white/30" /><span>{movie.duration}</span><span className="h-1 w-1 rounded-full bg-white/30" /><span>★ {movie.reviews}</span></div></div></article>)}</div>{visibleMovies.length === 0 && <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-white/40">Không tìm thấy phim phù hợp.</div>}</section>

      <section id="offers" className="mx-auto max-w-[1320px] px-5 pb-20 lg:px-10"><div className="relative overflow-hidden rounded-3xl bg-[#e6ff54] p-7 text-[#111] sm:p-10 lg:p-14"><div className="relative z-10 max-w-[550px]"><p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-black/50">Ưu đãi dành riêng cho bạn</p><h2 className="text-4xl font-black leading-none tracking-[-0.06em] sm:text-5xl">Đi xem phim,<br />nhận thêm niềm vui.</h2><p className="mt-5 max-w-[390px] text-sm leading-6 text-black/60">Giảm đến 30% cho combo bắp nước khi đặt vé online. Áp dụng tại tất cả rạp Cineva.</p><button className="mt-7 rounded-full bg-[#111] px-5 py-3 text-sm font-bold text-white">Xem ưu đãi</button></div><div className="absolute -right-12 -top-20 h-72 w-72 rounded-full border-[35px] border-black/10 sm:h-96 sm:w-96 sm:border-[48px]" /><Ticket className="absolute bottom-8 right-10 rotate-12 text-black/10" size={130} strokeWidth={1} /></div></section>

      {trailerOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-5 backdrop-blur-sm"><div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-[#151515] p-3 shadow-2xl sm:p-5"><button onClick={() => setTrailerOpen(false)} className="absolute right-5 top-5 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white/70 hover:text-white" aria-label="Đóng trailer"><X size={18} /></button><div className="aspect-video overflow-hidden rounded-2xl bg-black"><video controls autoPlay poster="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=85" className="h-full w-full"><source src="https://storage.googleapis.com/coverr-main/mp4/Mt_Baker.mp4" type="video/mp4" /></video></div><div className="px-2 pb-1 pt-4"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e6ff54]">Trailer nổi bật</p><h2 className="mt-1 text-xl font-bold">Một đêm tại Cineva</h2></div></div></div>}
      <footer className="border-t border-white/10"><div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between lg:px-10"><div className="flex items-center gap-2 font-bold text-white/80"><span className="grid h-6 w-6 place-items-center rounded-md bg-[#e6ff54] text-[#111]"><Film size={13} /></span> cineva.</div><div className="flex flex-wrap gap-5"><span className="flex items-center gap-1.5"><MapPin size={13} /> 12 rạp tại TP. Hồ Chí Minh</span><span className="flex items-center gap-1.5"><Bell size={13} /> Luôn có phim mới</span></div><span>© 2024 Cineva</span></div></footer>
    </main>
  );
}
