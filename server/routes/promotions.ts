import { RequestHandler } from "express";
import { z } from "zod";
import {
  Promotion,
  PromotionPublic,
  PromotionView,
  Voucher,
} from "../../shared/api";
import { promotionPhase } from "../../shared/discount";
import { createId, formatLocalDate } from "../lib/ids";
import {
  buildVouchers,
  isPublicPromotion,
  promotionCounts,
  quoteVoucher,
  takenCodes,
} from "../lib/promotions";
import { store } from "../lib/store";

const promotionSchema = z
  .object({
    name: z.string().trim().min(1),
    description: z.string().trim().default(""),
    discountType: z.enum(["PERCENT", "AMOUNT"]),
    discountValue: z.coerce.number().positive(),
    quantity: z.coerce.number().int().min(1).max(500),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: z.enum(["ACTIVE", "PAUSED"]).default("ACTIVE"),
    minSeats: z.coerce.number().int().min(1).max(20).default(1),
  })
  .refine((value) => value.endDate >= value.startDate, {
    message: "Ngày kết thúc phải từ ngày bắt đầu trở đi",
  })
  .refine((value) => value.discountType !== "PERCENT" || value.discountValue <= 100, {
    message: "Phần trăm giảm không được vượt quá 100",
  });

const promotionUpdateSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().trim().optional(),
    discountType: z.enum(["PERCENT", "AMOUNT"]).optional(),
    discountValue: z.coerce.number().positive().optional(),
    quantity: z.coerce.number().int().min(1).max(500).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    status: z.enum(["ACTIVE", "PAUSED"]).optional(),
    minSeats: z.coerce.number().int().min(1).max(20).optional(),
  });

const addVoucherSchema = z.object({
  count: z.coerce.number().int().min(1).max(200),
});

const voucherUpdateSchema = z.object({
  status: z.enum(["AVAILABLE", "DISABLED"]),
});

const previewSchema = z.object({
  code: z.string().trim().min(1),
  seats: z.coerce.number().int().min(1),
});

function routeId(req: { params: { id?: string | string[] } }): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : String(id ?? "");
}

function toView(promotion: Promotion, vouchers: Voucher[], today: string): PromotionView {
  const counts = promotionCounts(vouchers, promotion.id);
  return {
    ...promotion,
    quantity: counts.total,
    phase: promotionPhase(promotion, today),
    redeemed: counts.redeemed,
    remaining: counts.remaining,
    vouchers: vouchers
      .filter((voucher) => voucher.promotionId === promotion.id)
      .sort((left, right) => left.code.localeCompare(right.code)),
  };
}

function toPublic(promotion: Promotion, vouchers: Voucher[]): PromotionPublic {
  const counts = promotionCounts(vouchers, promotion.id);
  const sample = vouchers.find(
    (voucher) => voucher.promotionId === promotion.id && voucher.status === "AVAILABLE",
  );
  return {
    id: promotion.id,
    name: promotion.name,
    description: promotion.description,
    discountType: promotion.discountType,
    discountValue: promotion.discountValue,
    quantity: counts.total,
    redeemed: counts.redeemed,
    remaining: counts.remaining,
    startDate: promotion.startDate,
    endDate: promotion.endDate,
    minSeats: promotion.minSeats,
    sampleCode: sample?.code ?? null,
  };
}

function resizeVouchers(
  vouchers: Voucher[],
  promotion: Promotion,
  nextQuantity: number,
): { error: string } | null {
  const owned = vouchers.filter((voucher) => voucher.promotionId === promotion.id);
  if (nextQuantity === owned.length) {
    promotion.quantity = owned.length;
    return null;
  }
  if (nextQuantity > owned.length) {
    const extra = buildVouchers(
      promotion.id,
      nextQuantity - owned.length,
      takenCodes(vouchers),
    ).map((voucher, index) => ({
      ...voucher,
      id: createId(`voucher_${index}`),
    }));
    vouchers.push(...extra);
    promotion.quantity = nextQuantity;
    return null;
  }

  const removeCount = owned.length - nextQuantity;
  const removable = owned.filter((voucher) => voucher.status === "AVAILABLE");
  if (removable.length < removeCount) {
    return {
      error: "Không thể giảm số lượng vì voucher đã được giữ hoặc sử dụng",
    };
  }
  const removeIds = new Set(removable.slice(0, removeCount).map((voucher) => voucher.id));
  for (let index = vouchers.length - 1; index >= 0; index -= 1) {
    if (removeIds.has(vouchers[index].id)) vouchers.splice(index, 1);
  }
  promotion.quantity = nextQuantity;
  return null;
}

export const listActivePromotions: RequestHandler = async (_req, res) => {
  const db = await store.read();
  const today = formatLocalDate();
  const data = db.promotions
    .filter((promotion) => isPublicPromotion(promotion, today))
    .map((promotion) => toPublic(promotion, db.vouchers));
  res.json({ data });
};

export const listPromotions: RequestHandler = async (_req, res) => {
  const db = await store.read();
  const today = formatLocalDate();
  const data = db.promotions
    .map((promotion) => toView(promotion, db.vouchers, today))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  res.json({ data });
};

export const createPromotion: RequestHandler = async (req, res) => {
  const parsed = promotionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || "Dữ liệu chương trình không hợp lệ",
    });
  }

  const promotion = await store.update((db) => {
    const created: Promotion = {
      id: createId("promo"),
      name: parsed.data.name,
      description: parsed.data.description,
      discountType: parsed.data.discountType,
      discountValue: Math.round(parsed.data.discountValue),
      quantity: parsed.data.quantity,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      status: parsed.data.status,
      minSeats: parsed.data.minSeats,
      createdAt: new Date().toISOString(),
    };
    db.promotions.push(created);
    db.vouchers.push(
      ...buildVouchers(created.id, created.quantity, takenCodes(db.vouchers)).map(
        (voucher, index) => ({
          ...voucher,
          id: createId(`voucher_${index}`),
        }),
      ),
    );
    return toView(created, db.vouchers, formatLocalDate());
  });

  return res.status(201).json({ data: promotion });
};

export const updatePromotion: RequestHandler = async (req, res) => {
  const parsed = promotionUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || "Dữ liệu chương trình không hợp lệ",
    });
  }

  const result = await store.update((db) => {
    const current = db.promotions.find((item) => item.id === routeId(req));
    if (!current) return { error: "Không tìm thấy chương trình", status: 404 as const };

    const { quantity, ...rest } = parsed.data;
    const next = { ...current, ...rest };
    if (parsed.data.discountValue !== undefined) {
      next.discountValue = Math.round(parsed.data.discountValue);
    }
    if (next.endDate < next.startDate) {
      return { error: "Ngày kết thúc phải từ ngày bắt đầu trở đi", status: 400 as const };
    }
    if (next.discountType === "PERCENT" && next.discountValue > 100) {
      return { error: "Phần trăm giảm không được vượt quá 100", status: 400 as const };
    }
    if (quantity !== undefined) {
      const owned = db.vouchers.filter((voucher) => voucher.promotionId === current.id);
      const removable = owned.filter((voucher) => voucher.status === "AVAILABLE").length;
      if (quantity < owned.length && owned.length - quantity > removable) {
        return {
          error: "Không thể giảm số lượng vì voucher đã được giữ hoặc sử dụng",
          status: 400 as const,
        };
      }
    }

    Object.assign(current, next);
    if (quantity !== undefined) {
      const resized = resizeVouchers(db.vouchers, current, quantity);
      if (resized) return { error: resized.error, status: 400 as const };
    } else {
      current.quantity = promotionCounts(db.vouchers, current.id).total;
    }
    return { data: toView(current, db.vouchers, formatLocalDate()) };
  });

  if ("error" in result) return res.status(result.status).json({ error: result.error });
  return res.json(result);
};

export const deletePromotion: RequestHandler = async (req, res) => {
  const result = await store.update((db) => {
    const index = db.promotions.findIndex((item) => item.id === routeId(req));
    if (index < 0) return { error: "Không tìm thấy chương trình", status: 404 as const };
    const promotion = db.promotions[index];
    const locked = db.vouchers.some(
      (voucher) =>
        voucher.promotionId === promotion.id &&
        (voucher.status === "USED" || voucher.status === "RESERVED"),
    );
    if (locked) {
      return {
        error: "Chương trình đã có voucher được dùng. Hãy tạm dừng thay vì xóa.",
        status: 409 as const,
      };
    }
    db.promotions.splice(index, 1);
    for (let cursor = db.vouchers.length - 1; cursor >= 0; cursor -= 1) {
      if (db.vouchers[cursor].promotionId === promotion.id) db.vouchers.splice(cursor, 1);
    }
    return { ok: true as const };
  });

  if ("error" in result) return res.status(result.status).json({ error: result.error });
  return res.status(204).send();
};

export const addPromotionVouchers: RequestHandler = async (req, res) => {
  const parsed = addVoucherSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Số lượng voucher không hợp lệ" });
  }

  const result = await store.update((db) => {
    const promotion = db.promotions.find((item) => item.id === routeId(req));
    if (!promotion) return { error: "Không tìm thấy chương trình", status: 404 as const };
    const current = promotionCounts(db.vouchers, promotion.id).total;
    const next = current + parsed.data.count;
    if (next > 500) {
      return { error: "Mỗi chương trình tối đa 500 voucher", status: 400 as const };
    }
    const resized = resizeVouchers(db.vouchers, promotion, next);
    if (resized) return { error: resized.error, status: 400 as const };
    return { data: toView(promotion, db.vouchers, formatLocalDate()) };
  });

  if ("error" in result) return res.status(result.status).json({ error: result.error });
  return res.json(result);
};

export const updateVoucher: RequestHandler = async (req, res) => {
  const parsed = voucherUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Trạng thái voucher không hợp lệ" });
  }

  const voucher = await store.update((db) => {
    const current = db.vouchers.find((item) => item.id === routeId(req));
    if (!current) return null;
    if (current.status === "USED" || current.status === "RESERVED") return current;
    current.status = parsed.data.status;
    if (parsed.data.status === "AVAILABLE") {
      current.bookingId = null;
      current.customerEmail = null;
      current.usedAt = null;
    }
    return current;
  });

  if (!voucher) return res.status(404).json({ error: "Không tìm thấy voucher" });
  if (voucher.status !== parsed.data.status && (voucher.status === "USED" || voucher.status === "RESERVED")) {
    return res.status(409).json({ error: "Không thể đổi voucher đang giữ hoặc đã dùng" });
  }
  return res.json({ data: voucher });
};

export const previewVoucher: RequestHandler = async (req, res) => {
  const parsed = previewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Thiếu mã voucher hoặc số ghế" });
  }
  const db = await store.read();
  const quoted = quoteVoucher(db, parsed.data.code, parsed.data.seats);
  if ("error" in quoted) return res.status(400).json({ error: quoted.error });
  return res.json({ data: quoted.preview });
};
