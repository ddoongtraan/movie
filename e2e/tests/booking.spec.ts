import { expect, test } from "@playwright/test";
import { ensureSeatSelected, openBookingFromHome, selectTomorrowShowtime } from "../helpers";

test.describe("Đặt vé", () => {
  test("không cho thanh toán khi chưa chọn ghế", async ({ page }) => {
    await openBookingFromHome(page);
    await selectTomorrowShowtime(page);

    const continueButton = page.getByTestId("continue-payment");
    const selectedSeats = page.locator('button[aria-label^="Ghế "][aria-pressed="true"]');
    const count = await selectedSeats.count();
    for (let index = 0; index < count; index += 1) {
      await selectedSeats.nth(0).click();
    }

    await expect(continueButton).toBeDisabled();
    await expect(page.getByText("Chưa chọn")).toBeVisible();
  });

  test("hoàn tất luồng chọn suất, ghế và thanh toán QR", async ({ page }) => {
    await openBookingFromHome(page);
    await expect(page.getByText("Tóm tắt đặt vé")).toBeVisible();

    await selectTomorrowShowtime(page);
    await ensureSeatSelected(page);

    const movieTitle = (await page.locator("section h2").first().innerText()).trim();
    await page.getByTestId("continue-payment").click();

    await expect(page.getByRole("heading", { name: "Đăng nhập để thanh toán" })).toBeVisible();
    await page.getByLabel("Họ và tên").fill("Nguyễn E2E");
    await page.getByLabel("Email nhận vé").fill("e2e.booking@vnuacinema.vn");
    await page.getByTestId("login-continue").click();

    await expect(page.getByRole("heading", { name: "Quét mã để thanh toán" })).toBeVisible();
    await expect(page.getByAltText("Mã QR thanh toán NAPAS")).toBeVisible();
    await page.getByTestId("confirm-payment").click();

    await expect(page.getByText("Thanh toán thành công")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Vé của bạn đã sẵn sàng" })).toBeVisible();
    await expect(page.getByText(movieTitle)).toBeVisible();
    await expect(page.getByTestId("ticket-code")).toHaveText(/\S+/);
    await expect(page.getByAltText("Mã QR vé VNUA Cinema")).toBeVisible();

    await page.getByRole("link", { name: "Về trang chủ" }).click();
    await expect(page).toHaveURL("/");
  });

  test("quay lại khám phá từ trang đặt vé", async ({ page }) => {
    await openBookingFromHome(page);
    await page.getByRole("link", { name: "Quay lại khám phá" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { name: /Những câu chuyện/ })).toBeVisible();
  });
});
