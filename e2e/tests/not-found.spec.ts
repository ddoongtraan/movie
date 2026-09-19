import { expect, test } from "@playwright/test";

test.describe("Trang không tồn tại", () => {
  test("hiển thị 404 và cho phép về trang chủ", async ({ page }) => {
    await page.goto("/route-khong-ton-tai");
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    await expect(page.getByText("Oops! Page not found")).toBeVisible();

    await page.getByRole("link", { name: "Return to Home" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { name: /Những câu chuyện/ })).toBeVisible();
  });
});
