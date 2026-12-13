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
  await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
  await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL || "admin@vnuacinema.vn");
  await page.getByLabel("Mật khẩu").fill(process.env.ADMIN_PASSWORD || "admin123");
  await page.getByTestId("admin-login").click();
  await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
}

export function localDate(offsetDays = 0): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export interface CreatedPromotion {
  id: string;
  name: string;
  codes: string[];
}

export async function createTestPromotion(
  request: APIRequestContext,
  overrides: Record<string, unknown> = {},
): Promise<CreatedPromotion> {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const response = await request.post("/api/promotions", {
    data: {
      name: `E2E ${stamp}`,
      description: "Chương trình kiểm thử e2e",
      discountType: "PERCENT",
      discountValue: 20,
      quantity: 2,
      startDate: localDate(-1),
      endDate: localDate(30),
      status: "ACTIVE",
      minSeats: 1,
      ...overrides,
    },
  });
  const raw = await response.text();
  expect(response.status(), raw).toBe(201);
  const body = JSON.parse(raw) as {
    data: { id: string; name: string; vouchers: Array<{ code: string }> };
  };
  return {
    id: body.data.id,
    name: body.data.name,
    codes: body.data.vouchers.map((voucher) => voucher.code),
  };
}

export async function deleteBookingsForEmail(request: APIRequestContext, email: string) {
  const response = await request.get("/api/bookings");
  if (!response.ok()) return;
  const body = (await response.json()) as { data: Array<{ id: string; customerEmail: string }> };
  for (const booking of body.data) {
    if (booking.customerEmail === email) {
      await request.delete(`/api/bookings/${booking.id}`);
    }
  }
}

export async function deleteTestPromotion(request: APIRequestContext, id: string) {
  return request.delete(`/api/promotions/${id}`);
}

export async function ensureSingleSeat(page: Page) {
  await expect(page.getByText("Màn hình")).toBeVisible();
  const selected = page.locator('button[aria-label^="Ghế "][aria-pressed="true"]');
  const free = page.locator('button[aria-label^="Ghế "]:not([disabled])[aria-pressed="false"]');

  await expect.poll(async () => (await selected.count()) + (await free.count())).toBeGreaterThan(0);
  while ((await selected.count()) > 1) {
    await selected.first().click();
  }
  if ((await selected.count()) === 0) {
    await free.last().click();
  }
  await expect(selected).toHaveCount(1);
  await expect(page.getByTestId("continue-payment")).toBeEnabled();
}

export async function apiJson<T>(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.ok(), `GET ${path} failed: ${response.status()}`).toBeTruthy();
  return (await response.json()) as T;
}
