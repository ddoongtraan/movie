import { test, expect } from "@playwright/test";

for (const path of ["/api/users", "/api/bookings", "/api/stats", "/api/promotions"]) {
  test("SEC-01 anonymous access denied: " + path, async ({request}) => {
    const response = await request.get(path);
    expect([401,403]).toContain(response.status());
  });
  test("SEC-02 invalid bearer denied: " + path, async ({request}) => {
    const response = await request.get(path,{headers:{Authorization:"Bearer invalid-qa-token"}});
    expect([401,403]).toContain(response.status());
  });
}
