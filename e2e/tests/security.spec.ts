import { test, expect } from "@playwright/test";

for (const path of ["/api/users", "/api/bookings", "/api/stats", "/api/promotions"]) {
  test("SEC-01 - Từ chối truy cập khi chưa đăng nhập: " + path, async ({request}) => {
    const response = await request.get(path);
    expect([401,403]).toContain(response.status());
  });
  test("SEC-02 - Từ chối token không hợp lệ: " + path, async ({request}) => {
    const response = await request.get(path,{headers:{Authorization:"Bearer invalid-qa-token"}});
    expect([401,403]).toContain(response.status());
  });
}
