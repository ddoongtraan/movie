import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getGoogleConfig, loginWithGoogle, loginWithPassword } from "./auth";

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


describe("Admin password login", () => {
  const previous = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };
  beforeEach(() => { process.env.ADMIN_EMAIL = "admin@example.com"; process.env.ADMIN_PASSWORD = "test-only-secret"; });
  afterEach(() => {
    if (previous.email === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = previous.email;
    if (previous.password === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = previous.password;
  });
  async function login(body: unknown) {
    const res = mockResponse();
    await loginWithPassword({ body } as never, res as never, () => undefined);
    return res;
  }
  it("fails closed without configured credentials", async () => {
    delete process.env.ADMIN_PASSWORD;
    expect((await login({ email: "admin@example.com", password: "anything" })).statusCode).toBe(503);
  });
  it("rejects missing fields", async () => { expect((await login({})).statusCode).toBe(400); });
  it("rejects arbitrary credentials", async () => {
    expect((await login({ email: "attacker@example.com", password: "test-only-secret" })).statusCode).toBe(401);
    expect((await login({ email: "admin@example.com", password: "wrong" })).statusCode).toBe(401);
  });
  it("accepts only configured credentials", async () => {
    const res = await login({ email: "ADMIN@example.com", password: "test-only-secret" });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ authenticated: true });
  });
});
