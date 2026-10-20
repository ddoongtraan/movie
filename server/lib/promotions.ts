import {
  Promotion,
  SEAT_PRICE,
  Voucher,
  VoucherPreview,
} from "../../shared/api";
import { calcDiscount, promotionPhase } from "../../shared/discount";
import { formatLocalDate } from "./ids";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface PromotionState {
  promotions: Promotion[];
  vouchers: Voucher[];
}

export function createVoucherCode(prefix: string, taken: Set<string>): string {
  const normalized = prefix.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 6) || "VNUA";
  for (let attempt = 0; attempt < 24; attempt += 1) {
    let body = "";
    for (let index = 0; index < 6; index += 1) {
      body += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    const code = `${normalized}${body}`;
    if (!taken.has(code)) {
      taken.add(code);
      return code;
    }
  }
  const fallback = `${normalized}${Date.now().toString(36).toUpperCase()}`;
  taken.add(fallback);
  return fallback;
}

export function buildVouchers(
  promotionId: string,
  quantity: number,
  taken: Set<string>,
  preferred: string[] = [],
): Voucher[] {
  const vouchers: Voucher[] = [];
  for (let index = 0; index < quantity; index += 1) {
    const preferredCode = preferred[index]?.trim().toUpperCase();
    const code =
      preferredCode && !taken.has(preferredCode)
        ? (taken.add(preferredCode), preferredCode)
        : createVoucherCode("VNUA", taken);
    vouchers.push({
      id: `voucher_${promotionId}_${index + 1}`,
      promotionId,
      code,
      status: "AVAILABLE",
      customerEmail: null,
      bookingId: null,
      usedAt: null,
    });
  }
  return vouchers;
}

export function seedPromotions(now = new Date()): PromotionState {
  const startDate = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const endDate = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 45));
  const createdAt = now.toISOString();
  const weekend: Promotion = {
    id: "promo-weekend",
    name: "Cuối tuần giảm 20%",
    description: "Giảm 20% giá vé cho mọi suất trong thời gian chương trình.",
    discountType: "PERCENT",
    discountValue: 20,
    quantity: 12,
    startDate,
    endDate,
    status: "ACTIVE",
    minSeats: 1,
    createdAt,
  };
  const flat: Promotion = {
    id: "promo-flat",
    name: "Giảm 30.000đ",
    description: "Giảm thẳng 30.000đ khi đặt từ 2 ghế trở lên.",
    discountType: "AMOUNT",
    discountValue: 30000,
    quantity: 8,
    startDate,
    endDate,
    status: "ACTIVE",
    minSeats: 2,
    createdAt,
  };
  const taken = new Set<string>();
  const vouchers = [
    ...buildVouchers(weekend.id, weekend.quantity, taken, ["VNUA20"]),
    ...buildVouchers(flat.id, flat.quantity, taken, ["GIAM30K"]),
  ];
  return { promotions: [weekend, flat], vouchers };
}

export function takenCodes(vouchers: Voucher[]): Set<string> {
  return new Set(vouchers.map((voucher) => voucher.code.toUpperCase()));
}

function findVoucher(vouchers: Voucher[], code: string): Voucher | undefined {
  const normalized = code.trim().toUpperCase();
  return vouchers.find((voucher) => voucher.code.toUpperCase() === normalized);
}

export function quoteVoucher(
  state: PromotionState,
  code: string,
  seats: number,
  today = formatLocalDate(),
): { error: string } | { preview: VoucherPreview; voucher: Voucher } {
  const voucher = findVoucher(state.vouchers, code);
  if (!voucher) return { error: "Không tìm thấy voucher" };
  if (voucher.status === "USED") return { error: "Voucher đã được sử dụng" };
  if (voucher.status === "RESERVED") return { error: "Voucher đang được giữ cho đơn khác" };
  if (voucher.status === "DISABLED") return { error: "Voucher đã bị vô hiệu" };

  const promotion = state.promotions.find((item) => item.id === voucher.promotionId);
  if (!promotion) return { error: "Không tìm thấy chương trình khuyến mại" };
  if (promotion.status !== "ACTIVE") return { error: "Chương trình đang tạm dừng" };
  if (today < promotion.startDate) return { error: "Chương trình chưa bắt đầu" };
  if (today > promotion.endDate) return { error: "Chương trình đã kết thúc" };
  if (seats < promotion.minSeats) {
    return { error: `Voucher này áp dụng khi đặt từ ${promotion.minSeats} ghế` };
  }

  const subtotal = seats * SEAT_PRICE;
  const discount = calcDiscount(subtotal, promotion.discountType, promotion.discountValue);
  const remaining = state.vouchers.filter(
    (item) => item.promotionId === promotion.id && item.status === "AVAILABLE",
  ).length;

  return {
    voucher,
    preview: {
      code: voucher.code,
      promotionId: promotion.id,
      promotionName: promotion.name,
      discountType: promotion.discountType,
      discountValue: promotion.discountValue,
      subtotal,
      discount,
      total: subtotal - discount,
      remaining,
    },
  };
}

export function reserveVoucher(vouchers: Voucher[], code: string, bookingId: string): void {
  const voucher = findVoucher(vouchers, code);
  if (!voucher || voucher.status !== "AVAILABLE") return;
  voucher.status = "RESERVED";
  voucher.bookingId = bookingId;
  voucher.customerEmail = null;
  voucher.usedAt = null;
}

export function consumeVoucher(vouchers: Voucher[], bookingId: string, email: string): void {
  const voucher = vouchers.find((item) => item.bookingId === bookingId);
  if (!voucher || voucher.status !== "RESERVED") return;
  voucher.status = "USED";
  voucher.customerEmail = email;
  voucher.usedAt = new Date().toISOString();
}

export function releaseVoucher(vouchers: Voucher[], bookingId: string): void {
  const voucher = vouchers.find((item) => item.bookingId === bookingId);
  if (!voucher) return;
  if (voucher.status !== "RESERVED" && voucher.status !== "USED") return;
  voucher.status = "AVAILABLE";
  voucher.bookingId = null;
  voucher.customerEmail = null;
  voucher.usedAt = null;
}

export function promotionCounts(vouchers: Voucher[], promotionId: string) {
  const owned = vouchers.filter((voucher) => voucher.promotionId === promotionId);
  const redeemed = owned.filter(
    (voucher) => voucher.status === "USED" || voucher.status === "RESERVED",
  ).length;
  const remaining = owned.filter((voucher) => voucher.status === "AVAILABLE").length;
  return { redeemed, remaining, total: owned.length };
}

export function isPublicPromotion(promotion: Promotion, today = formatLocalDate()): boolean {
  return promotionPhase(promotion, today) === "ACTIVE";
}
