import { expect, test } from "@playwright/test";
import { openBookingFromHome, selectTomorrowShowtime, openHome, localDate } from "../helpers";

const selected = (page: import("@playwright/test").Page) => page.locator('button[aria-label^="Ghế "][aria-pressed="true"]');
const free = (page: import("@playwright/test").Page) => page.locator('button[aria-label^="Ghế "][aria-pressed="false"]:not([disabled])');
async function clearSeats(page: import("@playwright/test").Page) {
  while (await selected(page).count()) await selected(page).first().click();
}
test("HOME-04 lịch chiếu đủ 7 ngày", async ({ page }) => {
  await openHome(page);
  const days = page.locator("#schedule button").filter({ hasText: /Hôm nay|Ngày mai|Thứ|Chủ Nhật/i });
  await expect(days).toHaveCount(7);
  await expect(days.first()).toContainText("Hôm nay");
  await expect(days.nth(1)).toContainText("Ngày mai");
});
test("SRCH-02 SRCH-04 tìm không phân biệt hoa thường và xóa lọc", async ({ page }) => {
  await openHome(page);
  const cards = page.getByTestId("movie-card");
  const count = await cards.count();
  const title = await cards.first().locator("h3").innerText();
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  const input = page.getByTestId("movie-search");
  await input.fill(title.toLowerCase());
  await expect(cards.filter({ has: page.getByRole("heading", { name: title, exact: true }) })).toBeVisible();
  await input.clear();
  await expect(cards).toHaveCount(count);
});
for (const width of [390, 768, 1280]) {
  test(`HOME-12 responsive ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openHome(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test("BOOK-06 BOOK-07 BOOK-08 BOOK-14 sơ đồ ghế và tổng tiền", async ({ page }) => {
  await openBookingFromHome(page);
  await selectTomorrowShowtime(page);
  await clearSeats(page);
  await expect(page.getByRole("button", { name: /^Ghế [A-H][1-8]$/ })).toHaveCount(64);
  for (const row of "ABCDEFGH") for (let i = 1; i <= 8; i++) {
    await expect(page.getByRole("button", { name: `Ghế ${row}${i}`, exact: true })).toHaveCount(1);
  }
  const seat = free(page).first();
  const label = await seat.getAttribute("aria-label");
  await seat.click();
  await expect(page.getByRole("button", { name: label!, exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("aside strong")).toHaveText("95.000đ");
  await page.getByRole("button", { name: label!, exact: true }).click();
  await expect(page.locator("aside strong")).toHaveText("0đ");
  for (let i = 0; i < 3; i++) await free(page).first().click();
  await expect(selected(page)).toHaveCount(3);
  await expect(page.locator("aside strong")).toHaveText("285.000đ");
});
test("BOOK-03 ngày mobile giới hạn hôm nay đến ngày thứ 7", async ({ page }) => {
  await openBookingFromHome(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const date = page.locator('input[type=date]');
  await expect(date).toBeVisible();
  await expect(date).toHaveAttribute("min", localDate());
  await expect(date).toHaveAttribute("max", localDate(6));
});
test("BOOK-13 phim không tồn tại", async ({ page }) => {
  await page.goto("/booking/e2e-missing-movie");
  await expect(page.getByText("Không tìm thấy phim này.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ghế / })).toHaveCount(0);
});
test("PAY-04 thiếu tên hoặc email không có @", async ({ page }) => {
  await openBookingFromHome(page);
  await selectTomorrowShowtime(page);
  if (!(await selected(page).count())) await free(page).first().click();
  await page.getByTestId("continue-payment").click();
  const next = page.getByTestId("login-continue");
  await expect(next).toBeDisabled();
  await page.getByLabel("Họ và tên").fill("QA Cinema");
  await page.getByLabel("Email nhận vé").fill("abc");
  await expect(next).toBeDisabled();
  await page.getByLabel("Email nhận vé").fill("qa@example.invalid");
  await expect(next).toBeEnabled();
  await page.getByLabel("Họ và tên").clear();
  await expect(next).toBeDisabled();
});
test("AUTHA-02 thiếu một trường đăng nhập", async ({ page }) => {
  await page.goto("/admin");
  const button = page.getByTestId("admin-login");
  await page.getByLabel("Email").fill("qa@example.invalid");
  await expect(button).toBeDisabled();
  await page.getByLabel("Email").clear();
  await page.getByLabel("Mật khẩu").fill("not-a-password");
  await expect(button).toBeDisabled();
});
