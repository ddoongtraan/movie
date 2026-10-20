import { expect, test } from "@playwright/test";
import {
  createTestPromotion,
  deleteBookingsForEmail,
  deleteTestPromotion,
  ensureSingleSeat,
  loginAdmin,
  openBookingFromHome,
  openHome,
  selectTomorrowShowtime,
} from "../helpers";

test.describe("Khuyến mại trên giao diện", () => {
  test("trang chủ hiện chương trình đang chạy", async ({ page, request }) => {
    const promotion = await createTestPromotion(request, {
      description: "Giảm giá kiểm thử trang chủ",
    });

    try {
      await openHome(page);
      const section = page.locator("#offers");
      await section.scrollIntoViewIfNeeded();
      await expect(section.getByRole("heading", { name: "Chương trình đang mở" })).toBeVisible();
      const card = section.getByRole("article").filter({ hasText: promotion.name });
      await expect(card).toBeVisible();
      await expect(card.getByText(promotion.codes[0])).toBeVisible();
      await expect(card.getByText("Giảm 20%")).toBeVisible();
      await card.getByRole("link", { name: "Dùng khi đặt vé" }).click();
      await expect(page).toHaveURL(/\/booking\//);
    } finally {
      await deleteTestPromotion(request, promotion.id);
    }
  });

  test("quản trị tạo, sửa voucher và xóa chương trình", async ({ page }) => {
    const stamp = Date.now();
    const name = `E2E KM ${stamp}`;
    const renamed = `${name} sửa`;

    await loginAdmin(page);
    await page.getByTestId("admin-nav-Khuyến mại").click();
    await expect(page.getByRole("heading", { name: "Khuyến mại", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Quản lý chương trình" })).toBeVisible();
    await expect(page.getByText("Đang chạy", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Thêm chương trình" }).click();
    await expect(page.getByRole("heading", { name: "Thêm chương trình" })).toBeVisible();
    await page.getByLabel("Tên chương trình").fill(name);
    await page.getByLabel("Mô tả").fill("Tạo từ e2e");
    await page.getByLabel("Loại giảm").selectOption("PERCENT");
    await page.getByLabel("Phần trăm giảm").fill("15");
    await page.getByLabel("Số lượng voucher").fill("2");
    await page.getByLabel("Số ghế tối thiểu").fill("1");
    await page.getByRole("button", { name: "Lưu chương trình" }).click();

    const row = page.locator("tr", { hasText: name });
    await expect(row).toBeVisible();
    await expect(row.getByText("Giảm 15%")).toBeVisible();
    await expect(row.getByText("Đang chạy")).toBeVisible();

    await row.getByRole("button", { name: "Voucher" }).click();
    const voucherPanel = page.locator("div.fixed").filter({ has: page.getByLabel("Số lượng cấp thêm") });
    await expect(voucherPanel.getByRole("heading", { name })).toBeVisible();
    const codeCell = voucherPanel.locator("td.font-mono").first();
    await expect(codeCell).toBeVisible();
    const code = (await codeCell.innerText()).trim();
    await voucherPanel.getByRole("button", { name: "Vô hiệu" }).first().click();
    await expect(voucherPanel.getByRole("button", { name: "Mở lại" }).first()).toBeVisible();
    await voucherPanel.getByRole("button", { name: "Mở lại" }).first().click();
    await expect(voucherPanel.getByRole("button", { name: "Vô hiệu" }).first()).toBeVisible();

    await voucherPanel.getByLabel("Số lượng cấp thêm").fill("1");
    await voucherPanel.getByRole("button", { name: "Cấp thêm" }).click();
    await expect(voucherPanel.getByText(/đã dùng 0\/3/)).toBeVisible();
    await voucherPanel.getByRole("button").first().click();
    await expect(page.getByLabel("Số lượng cấp thêm")).toHaveCount(0);

    await row.getByRole("button").nth(1).click();
    await expect(page.getByRole("heading", { name: "Sửa chương trình" })).toBeVisible();
    await page.getByLabel("Tên chương trình").fill(renamed);
    await page.getByLabel("Trạng thái").selectOption("PAUSED");
    await page.getByRole("button", { name: "Lưu chương trình" }).click();

    const updated = page.locator("tr", { hasText: renamed });
    await expect(updated).toBeVisible();
    await expect(updated.getByText("Tạm dừng")).toBeVisible();

    page.once("dialog", (dialogEvent) => dialogEvent.accept());
    await updated.locator("button").last().click();
    await expect(page.locator("tr", { hasText: renamed })).toHaveCount(0);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });

  test("đặt vé áp dụng voucher và từ chối mã sai", async ({ page, request }) => {
    test.setTimeout(90_000);
    const email = `e2e.voucher.${Date.now()}@vnuacinema.vn`;
    const percent = await createTestPromotion(request, {
      discountType: "PERCENT",
      discountValue: 20,
      minSeats: 1,
      quantity: 2,
    });
    const pair = await createTestPromotion(request, {
      name: `E2E 2 ghế ${Date.now()}`,
      discountType: "AMOUNT",
      discountValue: 30000,
      minSeats: 2,
      quantity: 1,
    });

    try {
      await openBookingFromHome(page);
      await selectTomorrowShowtime(page);
      await ensureSingleSeat(page);

      const voucherInput = page.getByLabel("Mã voucher");
      await voucherInput.fill("KHONG-TON-TAI");
      await page.getByRole("button", { name: "Áp dụng" }).click();
      await expect(page.getByText("Không tìm thấy voucher")).toBeVisible();

      await voucherInput.fill(pair.codes[0]);
      await page.getByRole("button", { name: "Áp dụng" }).click();
      await expect(page.getByText(/áp dụng khi đặt từ 2 ghế/)).toBeVisible();

      await page.getByRole("button", { name: pair.codes[0] }).click();
      await expect(page.getByText(/áp dụng khi đặt từ 2 ghế/)).toBeVisible();

      const offer = page.getByRole("button", { name: new RegExp(percent.codes[0]) });
      await expect(offer).toBeVisible();
      await offer.click();
      await expect(page.getByText(`Đã áp dụng ${percent.name}`)).toBeVisible();
      await expect(page.getByText("Giảm giá")).toBeVisible();
      await expect(page.getByText(/-19\.000đ/)).toBeVisible();
      await expect(page.getByText(/76\.000đ/)).toBeVisible();

      await page.getByRole("button", { name: "Bỏ mã" }).click();
      await expect(page.getByText(`Đã áp dụng ${percent.name}`)).toHaveCount(0);

      await offer.click();
      await expect(page.getByText(`Đã áp dụng ${percent.name}`)).toBeVisible();
      await page.getByTestId("continue-payment").click();

      await expect(page.getByRole("heading", { name: "Đăng nhập để thanh toán" })).toBeVisible();
      await expect(page.getByText("hoặc nhập tay")).toBeVisible();
      const googleFallback = page.getByRole("button", { name: "Đăng nhập bằng Google" });
      const googleWidget = page.locator('iframe[src*="accounts.google.com"]');
      await expect(googleFallback.or(googleWidget).first()).toBeVisible();

      await page.getByLabel("Họ và tên").fill("Nguyễn Voucher");
      await page.getByLabel("Email nhận vé").fill(email);
      await page.getByTestId("login-continue").click();

      await expect(page.getByRole("heading", { name: "Quét mã để thanh toán" })).toBeVisible();
      await expect(page.getByText(percent.name)).toBeVisible();
      await expect(page.getByText(/-19\.000đ/)).toBeVisible();
      await expect(page.getByText(/76\.000đ/)).toBeVisible();
      await page.getByTestId("confirm-payment").click();

      await expect(page.getByText("Thanh toán thành công")).toBeVisible();
      await expect(page.getByTestId("ticket-code")).toHaveText(/\S+/);
    } finally {
      await deleteBookingsForEmail(request, email);
      await deleteTestPromotion(request, percent.id);
      await deleteTestPromotion(request, pair.id);
    }
  });
});
