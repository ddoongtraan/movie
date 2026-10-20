import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil, Plus, Ticket, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { DiscountType, PromotionStatus, PromotionView, Voucher } from "@shared/api";
import { formatDiscount } from "@shared/discount";
import {
  cinemaApi,
  discountTypeLabel,
  formatLocalDate,
  promotionPhaseLabel,
  voucherStatusLabel,
} from "@/lib/cinema";

const inputClass =
  "w-full rounded-xl border border-black/10 bg-[#fafbf7] px-4 py-3 text-sm outline-none focus:border-[#809300]";

function shiftDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function PromotionAdmin({ openToken }: { openToken: number }) {
  const queryClient = useQueryClient();
  const promotionsQuery = useQuery({
    queryKey: ["promotions"],
    queryFn: cinemaApi.promotions,
  });
  const promotions = promotionsQuery.data ?? [];
  const [editor, setEditor] = useState<PromotionView | "new" | null>(null);
  const [voucherProgram, setVoucherProgram] = useState<PromotionView | null>(null);

  useEffect(() => {
    if (openToken > 0) setEditor("new");
  }, [openToken]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["promotions"] });
    await queryClient.invalidateQueries({ queryKey: ["promotions-active"] });
  };

  const totals = useMemo(() => {
    const active = promotions.filter((item) => item.phase === "ACTIVE").length;
    const remaining = promotions.reduce((sum, item) => sum + item.remaining, 0);
    const redeemed = promotions.reduce((sum, item) => sum + item.redeemed, 0);
    return { active, remaining, redeemed };
  }, [promotions]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Đang chạy" value={String(totals.active)} hint="Chương trình trong hạn" />
        <SummaryCard label="Voucher còn lại" value={String(totals.remaining)} hint="Mã chưa sử dụng" />
        <SummaryCard label="Đã giữ hoặc dùng" value={String(totals.redeemed)} hint="Tính vào số lượng đã phát" />
      </div>
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-black/5 p-5">
          <div>
            <h2 className="font-bold">Quản lý chương trình</h2>
            <p className="mt-1 text-xs text-black/40">Giảm giá, số lượng voucher và thời hạn áp dụng</p>
          </div>
          <span className="text-xs text-black/40">{promotions.length} chương trình</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[#fafbf7] text-xs text-black/40">
              <tr>
                <th className="px-5 py-4">Chương trình</th>
                <th>Ưu đãi</th>
                <th>Số lượng</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th className="pr-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {promotionsQuery.isLoading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-black/40">Đang tải...</td>
                </tr>
              )}
              {!promotionsQuery.isLoading && promotions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-black/40">Chưa có chương trình khuyến mại.</td>
                </tr>
              )}
              {promotions.map((promotion) => (
                <tr key={promotion.id} className="border-t border-black/5">
                  <td className="px-5 py-4">
                    <p className="font-bold">{promotion.name}</p>
                    <p className="mt-1 max-w-xs text-xs text-black/40">{promotion.description || "Không có mô tả"}</p>
                  </td>
                  <td className="text-black/60">
                    {formatDiscount(promotion.discountType, promotion.discountValue)}
                    <span className="mt-1 block text-xs text-black/35">Từ {promotion.minSeats} ghế</span>
                  </td>
                  <td>
                    <p className="font-bold">{promotion.redeemed} / {promotion.quantity}</p>
                    <p className="mt-1 text-xs text-black/40">Còn {promotion.remaining} mã</p>
                  </td>
                  <td className="text-black/50">{promotion.startDate} → {promotion.endDate}</td>
                  <td>
                    <span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">
                      {promotionPhaseLabel[promotion.phase]}
                    </span>
                  </td>
                  <td className="pr-5 text-right">
                    <button
                      onClick={() => setVoucherProgram(promotion)}
                      className="mr-3 text-xs font-bold text-[#718300]"
                    >
                      Voucher
                    </button>
                    <button onClick={() => setEditor(promotion)} className="mr-2 text-black/40 hover:text-black">
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm(`Xóa chương trình "${promotion.name}"?`)) return;
                        try {
                          await cinemaApi.deletePromotion(promotion.id);
                          toast.success("Đã xóa chương trình");
                          await refresh();
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Không xóa được chương trình");
                        }
                      }}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {editor && (
        <PromotionModal
          promotion={editor === "new" ? null : editor}
          onClose={() => setEditor(null)}
          onSaved={async () => {
            setEditor(null);
            await refresh();
          }}
        />
      )}
      {voucherProgram && (
        <VoucherModal
          promotion={promotions.find((item) => item.id === voucherProgram.id) ?? voucherProgram}
          onClose={() => setVoucherProgram(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff7c5] text-[#809300]">
        <Ticket size={18} />
      </span>
      <p className="mt-6 text-sm text-black/45">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
      <p className="mt-1 text-xs text-black/35">{hint}</p>
    </div>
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

function PromotionModal({
  promotion,
  onClose,
  onSaved,
}: {
  promotion: PromotionView | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(promotion?.name ?? "");
  const [description, setDescription] = useState(promotion?.description ?? "");
  const [discountType, setDiscountType] = useState<DiscountType>(promotion?.discountType ?? "PERCENT");
  const [discountValue, setDiscountValue] = useState(String(promotion?.discountValue ?? 10));
  const [quantity, setQuantity] = useState(String(promotion?.quantity ?? 20));
  const [startDate, setStartDate] = useState(promotion?.startDate ?? formatLocalDate());
  const [endDate, setEndDate] = useState(promotion?.endDate ?? shiftDate(30));
  const [status, setStatus] = useState<PromotionStatus>(promotion?.status ?? "ACTIVE");
  const [minSeats, setMinSeats] = useState(String(promotion?.minSeats ?? 1));

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        description: description.trim(),
        discountType,
        discountValue: Number(discountValue),
        quantity: Number(quantity),
        startDate,
        endDate,
        status,
        minSeats: Number(minSeats),
      };
      return promotion
        ? cinemaApi.updatePromotion(promotion.id, body)
        : cinemaApi.createPromotion(body);
    },
    onSuccess: () => {
      toast.success(promotion ? "Đã cập nhật chương trình" : "Đã tạo chương trình và voucher");
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">{promotion ? "Sửa chương trình" : "Thêm chương trình"}</h2>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Tên chương trình">
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} required />
          </Field>
          <Field label="Trạng thái">
            <select value={status} onChange={(event) => setStatus(event.target.value as PromotionStatus)} className={inputClass}>
              <option value="ACTIVE">Đang chạy</option>
              <option value="PAUSED">Tạm dừng</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Mô tả">
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className={inputClass} />
            </Field>
          </div>
          <Field label="Loại giảm">
            <select value={discountType} onChange={(event) => setDiscountType(event.target.value as DiscountType)} className={inputClass}>
              <option value="PERCENT">{discountTypeLabel.PERCENT}</option>
              <option value="AMOUNT">{discountTypeLabel.AMOUNT}</option>
            </select>
          </Field>
          <Field label={discountType === "PERCENT" ? "Phần trăm giảm" : "Số tiền giảm"}>
            <input
              type="number"
              min="1"
              max={discountType === "PERCENT" ? 100 : undefined}
              value={discountValue}
              onChange={(event) => setDiscountValue(event.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Số lượng voucher">
            <input type="number" min="1" max="500" value={quantity} onChange={(event) => setQuantity(event.target.value)} className={inputClass} required />
          </Field>
          <Field label="Số ghế tối thiểu">
            <input type="number" min="1" max="20" value={minSeats} onChange={(event) => setMinSeats(event.target.value)} className={inputClass} required />
          </Field>
          <Field label="Ngày bắt đầu">
            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className={inputClass} required />
          </Field>
          <Field label="Ngày kết thúc">
            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className={inputClass} required />
          </Field>
        </div>
        <p className="mt-4 text-xs leading-5 text-black/40">
          Hệ thống tạo đúng số lượng mã voucher. Tăng số lượng sẽ cấp thêm mã, giảm số lượng chỉ xóa mã chưa dùng.
        </p>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-black/10 py-3 text-sm font-bold">Hủy</button>
          <button type="submit" disabled={!name.trim() || saveMutation.isPending} className="flex-1 rounded-xl bg-[#171914] py-3 text-sm font-bold text-white disabled:opacity-40">
            {saveMutation.isPending ? "Đang lưu..." : "Lưu chương trình"}
          </button>
        </div>
      </form>
    </div>
  );
}

function VoucherModal({
  promotion,
  onClose,
  onChanged,
}: {
  promotion: PromotionView;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [count, setCount] = useState("10");
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState("");
  const vouchers = promotion.vouchers.filter((voucher) =>
    voucher.code.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const addMutation = useMutation({
    mutationFn: () => cinemaApi.addVouchers(promotion.id, Number(count)),
    onSuccess: async () => {
      toast.success("Đã cấp thêm voucher");
      await onChanged();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    toast.success(`Đã sao chép ${code}`);
  };

  const toggleVoucher = async (voucher: Voucher) => {
    const next = voucher.status === "DISABLED" ? "AVAILABLE" : "DISABLED";
    setPendingId(voucher.id);
    try {
      await cinemaApi.updateVoucher(voucher.id, next);
      toast.success(next === "DISABLED" ? "Đã vô hiệu voucher" : "Đã mở lại voucher");
      await onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không cập nhật được voucher");
    } finally {
      setPendingId("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 p-7 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#809300]">Voucher</p>
            <h2 className="mt-2 text-xl font-black">{promotion.name}</h2>
            <p className="mt-2 text-sm text-black/45">
              {formatDiscount(promotion.discountType, promotion.discountValue)} · đã dùng {promotion.redeemed}/{promotion.quantity} · còn {promotion.remaining}
            </p>
          </div>
          <button type="button" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="flex flex-col gap-3 px-7 sm:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm mã voucher"
            className={inputClass}
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              max="200"
              value={count}
              onChange={(event) => setCount(event.target.value)}
              aria-label="Số lượng cấp thêm"
              className="w-24 rounded-xl border border-black/10 bg-[#fafbf7] px-3 py-3 text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => addMutation.mutate()}
              disabled={addMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-[#171914] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
            >
              <Plus size={15} /> Cấp thêm
            </button>
          </div>
        </div>
        <div className="mt-4 overflow-auto px-7 pb-7">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-black/40">
              <tr>
                <th className="py-3">Mã</th>
                <th>Trạng thái</th>
                <th>Khách</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((voucher) => (
                <tr key={voucher.id} className="border-t border-black/5">
                  <td className="py-3 font-mono font-bold">{voucher.code}</td>
                  <td>
                    <span className="rounded-full bg-[#eff7c5] px-2.5 py-1 text-[11px] font-bold text-[#718300]">
                      {voucherStatusLabel[voucher.status]}
                    </span>
                  </td>
                  <td className="text-black/50">{voucher.customerEmail || "—"}</td>
                  <td className="text-right">
                    <button type="button" onClick={() => copyCode(voucher.code)} className="mr-3 text-black/40 hover:text-black" aria-label={`Sao chép ${voucher.code}`}>
                      <Copy size={15} />
                    </button>
                    {(voucher.status === "AVAILABLE" || voucher.status === "DISABLED") && (
                      <button
                        type="button"
                        disabled={pendingId === voucher.id}
                        onClick={() => toggleVoucher(voucher)}
                        className="text-xs font-bold text-[#718300] disabled:opacity-40"
                      >
                        {voucher.status === "DISABLED" ? "Mở lại" : "Vô hiệu"}
                      </button>
                    )}
                    {voucher.status === "USED" && (
                      <span className="text-xs text-black/35">Đã gắn đơn</span>
                    )}
                  </td>
                </tr>
              ))}
              {vouchers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-black/40">Không có mã phù hợp.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
