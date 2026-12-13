import { expect, test } from "@playwright/test";

test("arbitrary admin credentials cannot open dashboard", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("Email", { exact: true }).fill("unknown@example.com");
  await page.getByLabel("Mật khẩu").fill("invalid-password");
  await page.getByTestId("admin-login").click();
  await expect(page.getByText(/Email hoặc mật khẩu|Chưa cấu hình đăng nhập/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tổng quan", exact: true })).toHaveCount(0);
});
