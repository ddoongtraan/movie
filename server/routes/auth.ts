import { timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { RequestHandler } from "express";
import { z } from "zod";
import { AuthIntent, User } from "@shared/api";
import { createId } from "../lib/ids";
import { store } from "../lib/store";

const loginSchema = z.object({
  credential: z.string().min(1),
  intent: z.enum(["admin", "customer"]).default("customer"),
});

export function googleClientId(): string | undefined {
  const value = process.env.GOOGLE_CLIENT_ID?.trim();
  return value || undefined;
}

export const getGoogleConfig: RequestHandler = (_req, res) => {
  res.json({ clientId: googleClientId() ?? null });
};

export const loginWithGoogle: RequestHandler = async (req, res) => {
  const audience = googleClientId();
  if (!audience) {
    return res.status(503).json({
      error: "Chưa cấu hình GOOGLE_CLIENT_ID",
    });
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Thiếu mã đăng nhập Google" });
  }

  const profile = await verifyGoogleCredential(
    parsed.data.credential,
    audience,
  );
  if (!profile) {
    return res.status(401).json({
      error: "Không xác thực được tài khoản Google",
    });
  }

  const user = await findOrCreateGoogleUser(profile, parsed.data.intent);
  if (user === "forbidden") {
    return res.status(403).json({
      error:
        parsed.data.intent === "admin"
          ? "Tài khoản Google này không có quyền quản trị"
          : "Tài khoản đã bị khóa",
    });
  }

  return res.json({ user });
};

async function verifyGoogleCredential(
  credential: string,
  audience: string,
): Promise<{ email: string; name: string } | null> {
  try {
    const client = new OAuth2Client(audience);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || payload.email_verified === false) return null;
    const email = payload.email.toLowerCase();
    const name = payload.name?.trim() || email.split("@")[0];
    return { email, name };
  } catch {
    return null;
  }
}

async function findOrCreateGoogleUser(
  profile: { email: string; name: string },
  intent: AuthIntent,
): Promise<User | "forbidden"> {
  return store.update((db) => {
    const existing = db.users.find(
      (item) => item.email.toLowerCase() === profile.email,
    );

    if (intent === "admin") {
      if (!existing || existing.role !== "ADMIN" || existing.status !== "ACTIVE") {
        return "forbidden";
      }
      return existing;
    }

    if (existing) {
      if (existing.status === "LOCKED") return "forbidden";
      return existing;
    }

    const created: User = {
      id: createId("usr"),
      name: profile.name,
      email: profile.email,
      role: "CUSTOMER",
      status: "ACTIVE",
    };
    db.users.push(created);
    return created;
  });
}


export const loginWithPassword: RequestHandler = async (req, res) => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    return res.status(503).json({ error: "Chưa cấu hình đăng nhập admin trên server" });
  }
  const supplied = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!supplied.success) return res.status(400).json({ error: "Email hoặc mật khẩu không hợp lệ" });
  const expected = Buffer.from(password);
  const actual = Buffer.from(supplied.data.password);
  if (supplied.data.email.trim().toLowerCase() !== email || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return res.status(401).json({ error: "Email hoặc mật khẩu không đúng" });
  }
  return res.json({ authenticated: true });
};
