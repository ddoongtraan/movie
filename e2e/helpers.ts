import { expect, type APIRequestContext, type Page } from "@playwright/test";

export async function waitForMovies(page: Page) {
  await expect(page.getByTestId("movie-card").first()).toBeVisible();
}

export async function openHome(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Những câu chuyện/ })).toBeVisible();
  await waitForMovies(page);
}

export async function openBookingFromHome(page: Page, movieTitle?: string) {
  await openHome(page);
  const card = movieTitle
    ? page.getByTestId("movie-card").filter({ hasText: movieTitle }).first()
    : page.getByTestId("movie-card").first();

  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await card.getByTestId("book-movie").click();
  await expect(page).toHaveURL(/\/booking\//);
  await expect(page.getByRole("heading", { name: "Đặt vé xem phim" })).toBeVisible();
  await expect(page.getByText("Tóm tắt đặt vé")).toBeVisible();
}

export async function selectTomorrowShowtime(page: Page) {
  const tomorrow = page.getByRole("button", { name: /Ngày mai/ });
  await expect(tomorrow).toBeVisible();

  const tomorrowDate = new Date();
  tomorrowDate.setHours(0, 0, 0, 0);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const dateQuery = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, "0")}-${String(tomorrowDate.getDate()).padStart(2, "0")}`;

  const waitShowtimes = page.waitForResponse((response) => {
    const url = response.url();
    return url.includes("/api/showtimes") && url.includes(`date=${dateQuery}`) && response.ok();
  }, { timeout: 15_000 });

  await tomorrow.click();
  await waitShowtimes;

  const available = page.getByRole("button", {
    name: /^\d{2}:\d{2}$/,
    disabled: false,
  });
  await expect(available.last()).toBeVisible();
  await available.last().click();
}

export async function ensureSeatSelected(page: Page) {
  await expect(page.getByText("Màn hình")).toBeVisible();
  const continueButton = page.getByTestId("continue-payment");
  const freeSeats = page.locator('button[aria-label^="Ghế "]:not([disabled])[aria-pressed="false"]');

  await expect.poll(async () => freeSeats.count()).toBeGreaterThan(0);
  await freeSeats.last().click();
  await expect(continueButton).toBeEnabled();
  await expect(page.getByText("Chưa chọn")).toHaveCount(0);
}

export async function loginAdmin(page: Page) {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Đăng nhập quản trị" })).toBeVisible();
  await page.getByLabel("Email").fill("admin@vnuacinema.vn");
  await page.getByLabel("Mật khẩu").fill("admin123");
  await page.getByTestId("admin-login").click();
  await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
}

export async function apiJson<T>(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.ok(), `GET ${path} failed: ${response.status()}`).toBeTruthy();
  return (await response.json()) as T;
}
