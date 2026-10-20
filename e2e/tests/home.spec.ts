import { expect, test } from "@playwright/test";
import { openHome } from "../helpers";

test.describe("Trang chủ", () => {
  test("hiển thị thương hiệu, hero và danh sách phim", async ({ page }) => {
    await openHome(page);

    await expect(page.getByRole("link", { name: "VNUA Cinema home" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Đặt vé ngay" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Phim đang chiếu" })).toBeVisible();
    await expect.poll(() => page.getByTestId("movie-card").count()).toBeGreaterThan(0);
    await expect(page.getByText("© 2026 VNUA Cinema")).toBeVisible();
  });

  test("tìm kiếm lọc đúng phim và hiện empty state", async ({ page }) => {
    await openHome(page);
    const firstTitle = (await page.locator("[data-testid='movie-card'] h3").first().innerText()).trim();

    await page.getByRole("button", { name: "Tìm kiếm" }).click();
    const search = page.getByTestId("movie-search");
    await expect(search).toBeFocused();

    await search.fill("zzz-khong-ton-tai-xyz");
    await expect(page.getByText("Không tìm thấy phim phù hợp.")).toBeVisible();
    await expect(page.getByTestId("movie-card")).toHaveCount(0);

    await search.fill(firstTitle.slice(0, Math.min(4, firstTitle.length)));
    await expect(page.getByTestId("movie-card").filter({ hasText: firstTitle })).toBeVisible();
  });

  test("bộ lọc trạng thái chỉ giữ phim phù hợp", async ({ page }) => {
    await openHome(page);
    const moviesSection = page.locator("#movies");

    await moviesSection.getByRole("button", { name: "Sắp chiếu", exact: true }).click();
    const comingSoonCards = moviesSection.getByTestId("movie-card");
    await expect(comingSoonCards.first()).toBeVisible();
    await expect(comingSoonCards.first().getByText("Sắp chiếu")).toBeVisible();
    await expect(comingSoonCards.first().getByText("Đang chiếu", { exact: true })).toHaveCount(0);

    await moviesSection.getByRole("button", { name: "Tất cả", exact: true }).click();
    await expect.poll(() => comingSoonCards.count()).toBeGreaterThan(1);
  });

  test("mở trailer nổi bật và đóng modal", async ({ page }) => {
    await openHome(page);
    await page.getByRole("button", { name: "Trailer nổi bật" }).click();
    await expect(page.getByRole("button", { name: "Đóng trailer" })).toBeVisible();
    await expect(page.getByText("Trailer nổi bật").nth(1)).toBeVisible();
    await page.getByRole("button", { name: "Đóng trailer" }).click();
    await expect(page.getByRole("button", { name: "Đóng trailer" })).toHaveCount(0);
  });

  test("đăng nhập trên header đi tới trang quản trị", async ({ page }) => {
    await openHome(page);
    await page.getByRole("link", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
  });
});
