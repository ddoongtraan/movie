import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronRight, Clock3, Mail, MapPin, ShieldCheck, Ticket, UserRound, X } from "lucide-react";
import { DEFAULT_CINEMA_ID, SEAT_PRICE, SHOWTIME_HOURS } from "@shared/api";
import { formatDiscount } from "@shared/discount";
import { GoogleSignInButton } from "@/components/google-sign-in";
import { cinemaApi, formatLocalDate } from "@/lib/cinema";
import { ApiError, mediaUrl } from "@/lib/api";

const rows = ["A", "B", "C", "D", "E", "F", "G", "H"];
const makeDays = () => Array.from({ length: 7 }, (_, index) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + index);
  return {
    date,
    label: index === 0 ? "Hôm nay" : index === 1 ? "Ngày mai" : date.toLocaleDateString("vi-VN", { weekday: "long" }),
    short: date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }),
  };
});

export default function Booking() {
  const { movieId = "dune-part-two" } = useParams();
  const days = useMemo(makeDays, []);
  const [dayIndex, setDayIndex] = useState(0);
  const [time, setTime] = useState("");
  const [selected, setSelected] = useState<string[]>(["E7"]);
  const [loginOpen, setLoginOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [paid, setPaid] = useState(false);
  const [ticketCode, setTicketCode] = useState("");
  const [error, setError] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const [voucherDraft, setVoucherDraft] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const selectedDate = formatLocalDate(days[dayIndex].date);

  const movieQuery = useQuery({
    queryKey: ["movie", movieId],
    queryFn: () => cinemaApi.movie(movieId),
    retry: (attempt, error) => !(error instanceof ApiError && error.status === 404) && attempt < 2,
  });
  const cinemasQuery = useQuery({ queryKey: ["cinemas"], queryFn: cinemaApi.cinemas });
  const showtimesQuery = useQuery({
    queryKey: ["showtimes", movieId, selectedDate],
    queryFn: () => cinemaApi.showtimes(`?movieId=${movieId}&date=${selectedDate}`),
  });
  const promotionsQuery = useQuery({
    queryKey: ["promotions-active"],
    queryFn: cinemaApi.activePromotions,
  });

  const movie = movieQuery.data;
  const cinema = cinemasQuery.data?.find((item) => item.id === DEFAULT_CINEMA_ID) || cinemasQuery.data?.find((item) => item.status === "ACTIVE");
  const showtimes = showtimesQuery.data ?? [];
  const times = showtimes.length ? [...new Set(showtimes.map((item) => item.time))].sort() : [...SHOWTIME_HOURS];
  const isToday = dayIndex === 0;
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const availableTimes = times.map((value) => ({
    value,
    disabled: isToday && Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) <= nowMinutes,
  }));
  const selectedTime = time || availableTimes.find((item) => !item.disabled)?.value || times[times.length - 1] || "21:15";
  const currentShow = showtimes.find((item) => item.time === selectedTime);
  const soldSeats = currentShow?.soldSeats ?? [];
  const subtotal = selected.length * SEAT_PRICE;
  const previewQuery = useQuery({
    queryKey: ["voucher-preview", voucherCode, selected.length],
    queryFn: () => cinemaApi.previewVoucher({ code: voucherCode, seats: selected.length }),
    enabled: Boolean(voucherCode) && selected.length > 0,
    retry: false,
  });
  const preview = previewQuery.data;
  const discount = preview?.discount ?? 0;
  const total = preview?.total ?? subtotal;
  const previewError = previewQuery.error instanceof Error ? previewQuery.error.message : "";
  const qrPayload = ticketCode || `VNUACINEMA|${movieId}|${total}|${customerEmail || "guest@vnuacinema.vn"}`;
  const qrData = encodeURIComponent(qrPayload);

  useEffect(() => {
    setSelected((current) => {
      const next = current.filter((seat) => !soldSeats.includes(seat));
      return next.length ? next : [];
    });
  }, [selectedDate, selectedTime, soldSeats.join(",")]);

  const toggleSeat = (seat: string) => {
    setSelected((current) => (current.includes(seat) ? current.filter((item) => item !== seat) : [...current, seat]));
  };

  const handleApplyVoucher = async (code = voucherDraft) => {
    const next = code.trim();
    if (!next) return;
    if (!selected.length) {
      setVoucherCode("");
      setVoucherError("Chọn ghế trước khi dùng voucher");
      return;
    }
    setVoucherError("");
    try {
      const result = await cinemaApi.previewVoucher({ code: next, seats: selected.length });
      setVoucherCode(result.code);
      setVoucherDraft(result.code);
    } catch (err) {
      setVoucherCode("");
      setVoucherError(err instanceof Error ? err.message : "Voucher không hợp lệ");
    }
  };

  const handlePay = async () => {
    if (!movie || !cinema) return;
    setIsPaying(true);
    setError("");
    try {
      const booking = await cinemaApi.createBooking({
        movieId: movie.id,
        cinemaId: cinema.id,
        showtimeId: currentShow?.id,
        date: selectedDate,
        time: selectedTime,
        seats: selected,
        customerName,
        customerEmail,
        total,
        voucherCode: preview?.code,
      });
      const paidBooking = await cinemaApi.payBooking(booking.id);
      setTicketCode(paidBooking.ticketCode);
      setPaymentOpen(false);
      setPaid(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo vé");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#101010] text-white">
      <header className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 lg:px-10">
        <Link to="/" className="flex items-center gap-2.5"><img src="/logo/logo-vnua.jpg" alt="Học viện Nông nghiệp Việt Nam" className="h-11 w-11 rounded-full object-cover" /><span className="text-xl font-extrabold tracking-[-0.06em]">vnua <span className="text-[#e6ff54]">cinema</span></span></Link>
        <Link to="/" className="flex items-center gap-2 text-sm text-white/60 hover:text-white"><ArrowLeft size={16} /> Quay lại khám phá</Link>
      </header>
      <div className="mx-auto max-w-[1100px] px-5 pb-16 pt-8 lg:px-10">
        <div className="mb-10"><div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#e6ff54]"><span>01</span><span className="h-px w-8 bg-[#e6ff54]" /><span>Chọn suất & ghế</span></div><h1 className="text-4xl font-black tracking-[-0.06em] sm:text-5xl">Đặt vé xem phim</h1></div>
        {movieQuery.isError && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-6 text-sm text-red-200">Không tìm thấy phim này. <Link to="/" className="underline">Về trang chủ</Link></div>}
        {movie && paid ? (
          <SuccessState title={movie.title} customerEmail={customerEmail} ticketCode={ticketCode} qrData={qrData} />
        ) : movie ? (
          <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
            <section>
              <MovieInfo
                title={movie.title}
                image={mediaUrl(movie.image) || movie.image}
                duration={movie.duration}
                synopsis={movie.synopsis}
                rating={String(movie.rating)}
                reviews={movie.reviews}
                cinemaName={cinema?.name || "VNUA Cinema"}
              />
              <div className="mb-8"><h3 className="mb-4 text-sm font-bold text-white/60">Chọn ngày chiếu</h3><div className="md:hidden"><label className="flex items-center justify-between rounded-xl border border-[#e6ff54] bg-[#e6ff54] px-4 py-3 text-sm font-bold text-black">{days[dayIndex].label}<input type="date" value={selectedDate} min={formatLocalDate(days[0].date)} max={formatLocalDate(days[days.length - 1].date)} onChange={(event) => { const nextIndex = days.findIndex((item) => formatLocalDate(item.date) === event.target.value); if (nextIndex >= 0) { setDayIndex(nextIndex); setTime(""); } }} className="rounded-lg border-0 bg-transparent text-right text-sm outline-none" /></label></div><div className="hidden gap-2 overflow-x-auto pb-1 md:flex">{days.map((item, index) => <button key={item.short} onClick={() => { setDayIndex(index); setTime(""); }} className={`min-w-[94px] rounded-xl border px-3 py-3 text-left transition ${dayIndex === index ? "border-[#e6ff54] bg-[#e6ff54] text-black" : "border-white/10 text-white/60 hover:border-white/30"}`}><span className="block text-[10px] font-bold uppercase">{item.label}</span><b className="mt-1 block text-lg">{item.short}</b></button>)}</div></div>
              <div className="mb-8"><h3 className="mb-4 text-sm font-bold text-white/60">Chọn suất chiếu <span className="ml-2 text-xs font-normal text-white/30">{isToday ? "Suất đã qua được ẩn" : "Tất cả suất trong ngày"}</span></h3><div className="flex flex-wrap gap-2">{availableTimes.map((item) => <button key={item.value} disabled={item.disabled} onClick={() => setTime(item.value)} className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${selectedTime === item.value ? "border-[#e6ff54] bg-[#e6ff54] text-black" : item.disabled ? "cursor-not-allowed border-white/5 text-white/15 line-through" : "border-white/10 text-white/60 hover:border-white/30"}`}>{item.value}</button>)}</div></div>
              <SeatMap selected={selected} soldSeats={soldSeats} toggleSeat={toggleSeat} />
            </section>
            <aside className="h-fit rounded-3xl bg-[#e6ff54] p-6 text-black lg:sticky lg:top-6"><p className="text-xs font-bold uppercase tracking-[0.18em] text-black/50">Thông tin vé</p><h2 className="mt-3 text-2xl font-black tracking-[-0.05em]">Tóm tắt đặt vé</h2><div className="my-6 space-y-4 border-y border-black/10 py-5 text-sm"><div className="flex justify-between"><span className="text-black/60">Rạp</span><b>{cinema?.name || "VNUA Cinema Landmark 81"}</b></div><div className="flex justify-between"><span className="text-black/60">Suất chiếu</span><b>{days[dayIndex].short} · {selectedTime}</b></div><div className="flex justify-between"><span className="text-black/60">Ghế đã chọn</span><b>{selected.length ? selected.join(", ") : "Chưa chọn"}</b></div></div><VoucherBox draft={voucherDraft} setDraft={setVoucherDraft} appliedName={preview?.promotionName} error={voucherError || previewError} offers={promotionsQuery.data ?? []} onApply={handleApplyVoucher} onClear={() => { setVoucherCode(""); setVoucherDraft(""); setVoucherError(""); }} /><div className="mt-5 space-y-2 text-sm">{discount > 0 && <div className="flex justify-between text-black/60"><span>Tạm tính</span><span>{subtotal.toLocaleString("vi-VN")}đ</span></div>}{discount > 0 && <div className="flex justify-between"><span>Giảm giá</span><b>-{discount.toLocaleString("vi-VN")}đ</b></div>}<div className="flex items-end justify-between"><span className="text-sm text-black/60">Tổng cộng</span><strong className="text-2xl font-black">{total.toLocaleString("vi-VN")}đ</strong></div></div><button data-testid="continue-payment" disabled={!selected.length || previewQuery.isFetching} onClick={() => setLoginOpen(true)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-black py-4 text-sm font-bold text-white disabled:opacity-40">Tiếp tục thanh toán <ChevronRight size={16} /></button><p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] text-black/45"><ShieldCheck size={12} /> Thanh toán QR an toàn</p></aside>
          </div>
        ) : !movieQuery.isError ? (
          <div className="rounded-2xl border border-white/10 py-16 text-center text-white/40">Đang tải thông tin phim...</div>
        ) : null}
      </div>
      {loginOpen && <LoginModal name={customerName} email={customerEmail} setName={setCustomerName} setEmail={setCustomerEmail} onClose={() => setLoginOpen(false)} onContinue={() => { setLoginOpen(false); setPaymentOpen(true); }} />}
      {paymentOpen && <PaymentModal total={total} discount={discount} promotionName={preview?.promotionName} qrData={qrData} error={error} isPaying={isPaying} onClose={() => setPaymentOpen(false)} onSuccess={handlePay} />}
    </main>
  );
}

function MovieInfo({ title, image, duration, synopsis, rating, reviews, cinemaName }: { title: string; image: string; duration: string; synopsis: string; rating: string; reviews: string; cinemaName: string }) {
  return <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4"><div className="flex gap-4"><img src={image} alt={title} className="h-28 w-20 rounded-xl object-cover" /><div className="py-1"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{title}</h2><span className="font-bold text-[#e6ff54]">★ {rating} <span className="text-xs text-white/30">({reviews})</span></span></div><p className="mt-2 max-w-lg text-xs leading-5 text-white/45">{synopsis}</p><div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/40"><span className="flex items-center gap-1"><Clock3 size={13} /> {duration}</span><span className="flex items-center gap-1"><MapPin size={13} /> {cinemaName}</span></div></div></div><div className="mt-5 border-t border-white/10 pt-4"><p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-white/35">Đánh giá khán giả</p><div className="flex items-center gap-3"><span className="text-2xl font-black text-[#e6ff54]">{rating}</span><div><div className="text-sm tracking-[0.18em] text-[#e6ff54]">★★★★★</div><p className="mt-1 text-[10px] text-white/35">Dựa trên {reviews} lượt đánh giá từ người đã xem</p></div></div></div></div>;
}

function SeatMap({ selected, soldSeats, toggleSeat }: { selected: string[]; soldSeats: string[]; toggleSeat: (seat: string) => void }) {
  return <div className="rounded-3xl border border-white/10 bg-[#151515] p-5 sm:p-8"><div className="mb-8 text-center"><div className="mx-auto mb-3 h-1 w-1/2 rounded-full bg-[#e6ff54] shadow-[0_0_25px_5px_rgba(230,255,84,0.35)]" /><span className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">Màn hình</span></div><div className="mx-auto max-w-[470px] space-y-2.5">{rows.map((row) => <div key={row} className="grid grid-cols-[18px_1fr] items-center gap-3"><span className="text-[10px] font-bold text-white/25">{row}</span><div className="grid grid-cols-8 gap-1.5 sm:gap-2">{Array.from({ length: 8 }).map((_, index) => { const seat = `${row}${index + 1}`; const unavailable = soldSeats.includes(seat); return <button key={seat} aria-label={`Ghế ${seat}`} aria-pressed={selected.includes(seat)} disabled={unavailable} onClick={() => toggleSeat(seat)} className={`h-7 rounded-t-md text-[9px] font-bold sm:h-8 ${unavailable ? "bg-white/5 text-transparent" : selected.includes(seat) ? "bg-[#e6ff54] text-black" : "bg-white/10 text-white/40 hover:bg-white/25"}`}>{seat}</button>; })}</div></div>)}</div><div className="mt-8 flex justify-center gap-5 border-t border-white/10 pt-6 text-[10px] text-white/40"><span>● Trống</span><span className="text-[#e6ff54]">● Đang chọn</span><span>● Đã bán</span></div></div>;
}

function VoucherBox({
  draft,
  setDraft,
  appliedName,
  error,
  offers,
  onApply,
  onClear,
}: {
  draft: string;
  setDraft: (value: string) => void;
  appliedName?: string;
  error: string;
  offers: { id: string; name: string; sampleCode: string | null; discountType: "PERCENT" | "AMOUNT"; discountValue: number; remaining: number }[];
  onApply: (code?: string) => void;
  onClear: () => void;
}) {
  const usable = offers.filter((offer) => offer.sampleCode && offer.remaining > 0);
  return (
    <div className="rounded-2xl bg-black/5 p-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-black/45">Voucher</p>
      {usable.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {usable.map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => onApply(offer.sampleCode || "")}
              className="rounded-full bg-black px-3 py-1 text-[11px] font-bold text-[#e6ff54]"
            >
              {offer.sampleCode} · {formatDiscount(offer.discountType, offer.discountValue)}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value.toUpperCase())}
          placeholder="Nhập mã"
          aria-label="Mã voucher"
          className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-bold uppercase outline-none"
        />
        <button type="button" onClick={() => onApply()} className="rounded-xl bg-black px-3 py-2 text-xs font-bold text-white">Áp dụng</button>
      </div>
      {appliedName && <p className="mt-2 text-xs font-semibold">Đã áp dụng {appliedName}. <button type="button" onClick={onClear} className="underline">Bỏ mã</button></p>}
      {error && <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function LoginModal({ name, email, setName, setEmail, onClose, onContinue }: { name: string; email: string; setName: (value: string) => void; setEmail: (value: string) => void; onClose: () => void; onContinue: () => void }) {
  const [error, setError] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogle = async (credential: string) => {
    setError("");
    setIsGoogleLoading(true);
    try {
      const session = await cinemaApi.googleLogin(credential, "customer");
      setName(session.user.name);
      setEmail(session.user.email);
      onContinue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đăng nhập được bằng Google");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#1b1b1b] p-6 shadow-2xl sm:p-8">
        <button onClick={onClose} className="absolute right-5 top-5 text-white/40"><X size={18} /></button>
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e6ff54] text-black"><UserRound size={22} /></div>
        <h2 className="mt-5 text-2xl font-black">Đăng nhập để thanh toán</h2>
        <p className="mt-2 text-sm leading-6 text-white/45">Thông tin vé và mã QR sẽ được gửi đến email của bạn.</p>
        <div className="mt-6">
          <GoogleSignInButton onCredential={handleGoogle} onError={setError} />
        </div>
        <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/30">
          <span className="h-px flex-1 bg-white/10" />
          hoặc nhập tay
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <label className="block text-xs font-semibold text-white/60">Họ và tên<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nguyễn Văn A" className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#e6ff54]" /></label>
        <label className="mt-4 block text-xs font-semibold text-white/60">Email nhận vé<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ban@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#e6ff54]" /></label>
        {isGoogleLoading && <p className="mt-3 text-center text-xs text-white/40">Đang xác thực Google...</p>}
        {error && <p className="mt-3 text-center text-xs text-red-300">{error}</p>}
        <button data-testid="login-continue" disabled={!name || !email.includes("@") || isGoogleLoading} onClick={onContinue} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e6ff54] py-3.5 text-sm font-bold text-black disabled:opacity-40">Tiếp tục <ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

function PaymentModal({ total, discount = 0, promotionName, qrData, error, isPaying, onClose, onSuccess }: { total: number; discount?: number; promotionName?: string; qrData: string; error: string; isPaying: boolean; onClose: () => void; onSuccess: () => void }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm"><div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#1b1b1b] p-6 text-center shadow-2xl sm:p-8"><button onClick={onClose} className="absolute right-5 top-5 text-white/40"><X size={18} /></button><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e6ff54]">Thanh toán qua QR</p><h2 className="mt-3 text-2xl font-black">Quét mã để thanh toán</h2><p className="mt-2 text-sm text-white/45">Mở ứng dụng ngân hàng, chọn quét QR NAPAS</p><div className="mx-auto mt-6 w-fit rounded-2xl bg-white p-3"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${qrData}`} alt="Mã QR thanh toán NAPAS" className="h-52 w-52" /></div><div className="mt-5 space-y-2 rounded-xl bg-white/5 px-4 py-3 text-sm">{discount > 0 && <div className="flex justify-between text-white/45"><span>{promotionName || "Voucher"}</span><b className="text-[#e6ff54]">-{discount.toLocaleString("vi-VN")}đ</b></div>}<div className="flex justify-between"><span className="text-white/45">Số tiền cần thanh toán</span><b className="text-[#e6ff54]">{total.toLocaleString("vi-VN")}đ</b></div></div>{error && <p className="mt-3 text-xs text-red-300">{error}</p>}<p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/35"><Mail size={13} /> Sau khi thanh toán, mã vé sẽ gửi qua email</p><button data-testid="confirm-payment" disabled={isPaying} onClick={onSuccess} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e6ff54] py-3.5 text-sm font-bold text-black disabled:opacity-40"><Ticket size={16} /> {isPaying ? "Đang tạo vé..." : "Xác nhận thanh toán"}</button></div></div>;
}

function SuccessState({ title, customerEmail, ticketCode, qrData }: { title: string; customerEmail: string; ticketCode: string; qrData: string }) {
  return <div className="mx-auto max-w-xl rounded-3xl border border-[#e6ff54]/30 bg-[#e6ff54]/10 p-8 text-center sm:p-12"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#e6ff54] text-black"><Check size={30} /></div><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#e6ff54]">Thanh toán thành công</p><h2 className="mt-3 text-3xl font-black">Vé của bạn đã sẵn sàng</h2><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/50">Vé <b className="text-white">{title}</b> đã được tạo. Email và mã QR sẽ được gửi đến <b className="text-white">{customerEmail}</b>.</p><div className="mx-auto mt-7 w-fit rounded-2xl bg-white p-3"><img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${qrData}`} alt="Mã QR vé VNUA Cinema" className="h-44 w-44" /></div><p className="mt-5 text-xs text-white/40">Mã vé</p><p data-testid="ticket-code" className="mt-1 font-mono text-lg font-bold text-[#e6ff54]">{ticketCode}</p><Link to="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#e6ff54] px-5 py-3 text-sm font-bold text-black">Về trang chủ <ChevronRight size={16} /></Link></div>;
}
