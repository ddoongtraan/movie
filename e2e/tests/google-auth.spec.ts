import { expect, test, type Page } from "@playwright/test";

async function expectGoogleEntry(page: Page) {
  const fallback = page.getByRole("button", { name: "Đăng nhập bằng Google" });
  const widget = page.locator('iframe[src*="accounts.google.com"]');
  await expect(fallback.or(widget).first()).toBeVisible();
}

test.describe("Đăng nhập Google", () => {
  test("config và credential giả bị từ chối", async ({ request }) => {
    const config = await request.get("/api/auth/google/config");
    expect(config.ok()).toBeTruthy();
    const body = (await config.json()) as { clientId: string | null };
    expect(body.clientId === null || typeof body.clientId === "string").toBeTruthy();

    const missing = await request.post("/api/auth/google", {
      data: { intent: "customer" },
    });
    expect([400, 503]).toContain(missing.status());

    const fake = await request.post("/api/auth/google", {
      data: { credential: "khong-phai-token-google", intent: "admin" },
    });
    expect([401, 503]).toContain(fake.status());
    const error = (await fake.json()) as { error: string };
    expect(error.error).toBeTruthy();
  });

  test("màn quản trị có lối đăng nhập Google", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
    await expect(page.getByText("hoặc", { exact: true })).toBeVisible();
    await expectGoogleEntry(page);
  });
});
