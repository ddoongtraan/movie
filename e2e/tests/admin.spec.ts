import { expect, test } from "@playwright/test";
import { loginAdmin } from "../helpers";

test.describe("Trang quản trị", () => {
  test("yêu cầu đăng nhập trước khi vào dashboard", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
    await expect(page.getByTestId("admin-login")).toBeDisabled();
  });

  test("đăng nhập demo và xem tổng quan", async ({ page }) => {
    await loginAdmin(page);
    await expect(page.getByText("Hệ thống quản trị VNUA Cinema")).toBeVisible();
    await expect(page.getByText("Vé hôm nay", { exact: true })).toBeVisible();
    await expect(page.getByText("Doanh thu", { exact: true })).toBeVisible();
    await expect(page.getByText("Phim đang chiếu", { exact: true })).toBeVisible();
    await expect(page.getByText("Người dùng", { exact: true }).first()).toBeVisible();
  });

  test("điều hướng các mục quản trị", async ({ page }) => {
    await loginAdmin(page);

    await page.getByTestId("admin-nav-Phim").click();
    await expect(page.getByRole("heading", { name: "Phim", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Danh sách phim" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Thêm phim mới" })).toBeVisible();

    await page.getByTestId("admin-nav-Lịch chiếu").click();
    await expect(page.getByRole("heading", { name: "Quản lý lịch chiếu" })).toBeVisible();

    await page.getByTestId("admin-nav-Rạp chiếu").click();
    await expect(page.getByRole("heading", { name: "Quản lý rạp chiếu" })).toBeVisible();

    await page.getByTestId("admin-nav-Người dùng").click();
    await expect(page.getByRole("heading", { name: "Quản lý người dùng" })).toBeVisible();

    await page.getByTestId("admin-nav-Đơn vé").click();
    await expect(page.getByRole("heading", { name: "Quản lý đơn vé" })).toBeVisible();
  });

  test("thêm rồi xóa người dùng từ giao diện", async ({ page, request }) => {
    const stamp = Date.now();
    const name = `E2E User ${stamp}`;
    const email = `e2e.user.${stamp}@vnuacinema.vn`;

    await loginAdmin(page);
    await page.getByTestId("admin-nav-Người dùng").click();
    await page.getByRole("button", { name: "Thêm người dùng" }).click();

    await expect(page.getByRole("heading", { name: "Thêm người dùng" })).toBeVisible();
    await page.getByLabel("Họ và tên").fill(name);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Lưu" }).click();

    const row = page.locator("tr", { hasText: email });
    await expect(row).toBeVisible();
    await expect(row.getByText(name)).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await row.locator("button").last().click();
    await expect(page.locator("tr", { hasText: email })).toHaveCount(0);

    const users = await request.get("/api/users");
    const body = (await users.json()) as { data: Array<{ email: string }> };
    expect(body.data.some((user) => user.email === email)).toBeFalsy();
  });

  test("đăng xuất đưa về màn hình đăng nhập", async ({ page }) => {
    await loginAdmin(page);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
  });
});
