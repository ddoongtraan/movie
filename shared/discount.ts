import { DiscountType, Promotion, PromotionPhase } from "./api";

export function calcDiscount(
  subtotal: number,
  type: DiscountType,
  value: number,
): number {
  if (subtotal <= 0 || value <= 0) return 0;
  const raw =
    type === "PERCENT" ? Math.round((subtotal * value) / 100) : Math.round(value);
  return Math.max(0, Math.min(subtotal, raw));
}

export function formatDiscount(type: DiscountType, value: number): string {
  if (type === "PERCENT") return `Giảm ${value}%`;
  return `Giảm ${Math.round(value).toLocaleString("vi-VN")}đ`;
}

export function promotionPhase(promotion: Promotion, today: string): PromotionPhase {
  if (promotion.status === "PAUSED") return "PAUSED";
  if (today < promotion.startDate) return "SCHEDULED";
  if (today > promotion.endDate) return "ENDED";
  return "ACTIVE";
}
