import { describe, expect, it } from "vitest";
import { getGoogleConfig, loginWithGoogle } from "./auth";

function mockResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
}

describe("Google auth", () => {
  it("trả clientId rỗng khi chưa cấu hình", () => {
    const previous = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;
    const res = mockResponse();
    getGoogleConfig({} as never, res as never, () => undefined);
    expect(res.body).toEqual({ clientId: null });
    if (previous === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previous;
  });

  it("từ chối đăng nhập khi chưa có GOOGLE_CLIENT_ID", async () => {
    const previous = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;
    const res = mockResponse();
    await loginWithGoogle(
      { body: { credential: "token", intent: "customer" } } as never,
      res as never,
      () => undefined,
    );
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ error: "Chưa cấu hình GOOGLE_CLIENT_ID" });
    if (previous === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previous;
  });

  it("từ chối khi thiếu mã Google", async () => {
    const previous = process.env.GOOGLE_CLIENT_ID;
    process.env.GOOGLE_CLIENT_ID = "test-client-id";
    const res = mockResponse();
    await loginWithGoogle(
      { body: { intent: "admin" } } as never,
      res as never,
      () => undefined,
    );
    expect(res.statusCode).toBe(400);
    if (previous === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previous;
  });
});
