import { expect, test } from "@playwright/test";
import { apiJson, createTestPromotion, deleteTestPromotion, localDate } from "../helpers";

test.describe("API khuyến mại", () => {
  test("danh sách đang chạy và toàn bộ chương trình đều đọc được", async ({ request }) => {
    const active = await apiJson<{
      data: Array<{ id: string; name: string; sampleCode: string | null; remaining: number }>;
    }>(request, "/api/promotions/active");
    const all = await apiJson<{
      data: Array<{ id: string; name: string; vouchers: Array<{ code: string }> }>;
    }>(request, "/api/promotions");

    expect(Array.isArray(active.data)).toBeTruthy();
    expect(all.data.length).toBeGreaterThan(0);
    for (const promotion of active.data) {
      expect(promotion.name).toBeTruthy();
      expect(promotion.remaining).toBeGreaterThanOrEqual(0);
    }
  });

  test("tạo, xem trước, tạm dừng, vô hiệu mã rồi xóa", async ({ request }) => {
    const promotion = await createTestPromotion(request, {
      discountValue: 20,
      quantity: 2,
      minSeats: 1,
    });

    try {
      const preview = await request.post("/api/vouchers/preview", {
        data: { code: promotion.codes[0], seats: 1 },
      });
      expect(preview.ok()).toBeTruthy();
      const quoted = (await preview.json()) as {
        data: { promotionName: string; subtotal: number; discount: number; total: number };
      };
      expect(quoted.data.promotionName).toBe(promotion.name);
      expect(quoted.data.subtotal).toBe(95_000);
      expect(quoted.data.discount).toBe(19_000);
      expect(quoted.data.total).toBe(76_000);

      const tooFew = await request.post("/api/vouchers/preview", {
        data: { code: promotion.codes[0], seats: 0 },
      });
      expect(tooFew.status()).toBe(400);

      const added = await request.post(`/api/promotions/${promotion.id}/vouchers`, {
        data: { count: 1 },
      });
      expect(added.ok()).toBeTruthy();
      const addedBody = (await added.json()) as {
        data: { quantity: number; vouchers: Array<{ id: string; code: string; status: string }> };
      };
      expect(addedBody.data.quantity).toBe(3);

      const target = addedBody.data.vouchers.find((voucher) => voucher.code === promotion.codes[1]);
      expect(target).toBeTruthy();
      const disabled = await request.patch(`/api/vouchers/${target?.id}`, {
        data: { status: "DISABLED" },
      });
      expect(disabled.ok()).toBeTruthy();

      const blocked = await request.post("/api/vouchers/preview", {
        data: { code: promotion.codes[1], seats: 1 },
      });
      expect(blocked.status()).toBe(400);
      const blockedBody = (await blocked.json()) as { error: string };
      expect(blockedBody.error).toContain("vô hiệu");

      const paused = await request.patch(`/api/promotions/${promotion.id}`, {
        data: { status: "PAUSED" },
      });
      expect(paused.ok()).toBeTruthy();
      const active = await apiJson<{ data: Array<{ id: string }> }>(request, "/api/promotions/active");
      expect(active.data.some((item) => item.id === promotion.id)).toBeFalsy();

      const pausedPreview = await request.post("/api/vouchers/preview", {
        data: { code: promotion.codes[0], seats: 1 },
      });
      expect(pausedPreview.status()).toBe(400);
    } finally {
      const removed = await deleteTestPromotion(request, promotion.id);
      expect(removed.status()).toBe(204);
      const missing = await request.delete(`/api/promotions/${promotion.id}`);
      expect(missing.status()).toBe(404);
    }
  });

  test("từ chối dữ liệu chương trình và mã không tồn tại", async ({ request }) => {
    const percent = await request.post("/api/promotions", {
      data: {
        name: "Quá phần trăm",
        description: "",
        discountType: "PERCENT",
        discountValue: 150,
        quantity: 1,
        startDate: localDate(0),
        endDate: localDate(7),
        status: "ACTIVE",
        minSeats: 1,
      },
    });
    expect(percent.status()).toBe(400);

    const dates = await request.post("/api/promotions", {
      data: {
        name: "Sai ngày",
        description: "",
        discountType: "AMOUNT",
        discountValue: 10000,
        quantity: 1,
        startDate: localDate(10),
        endDate: localDate(1),
        status: "ACTIVE",
        minSeats: 1,
      },
    });
    expect(dates.status()).toBe(400);

    const unknown = await request.post("/api/vouchers/preview", {
      data: { code: "KHONG-TON-TAI", seats: 1 },
    });
    expect(unknown.status()).toBe(400);
    const body = (await unknown.json()) as { error: string };
    expect(body.error).toContain("Không tìm thấy");
  });
});
