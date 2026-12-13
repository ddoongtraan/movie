import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  createBooking,
  createCinema,
  createMovie,
  createShowtime,
  createUser,
  deleteBooking,
  deleteCinema,
  deleteMovie,
  deleteShowtime,
  deleteUser,
  getFeaturedMovie,
  getMovie,
  getShowtime,
  getStats,
  handleUploadError,
  listBookings,
  listCinemas,
  listMovies,
  listShowtimes,
  listUsers,
  payBooking,
  updateBooking,
  updateCinema,
  updateMovie,
  updateShowtime,
  updateUser,
} from "./routes/cinema";
import {
  addPromotionVouchers,
  createPromotion,
  deletePromotion,
  listActivePromotions,
  listPromotions,
  previewVoucher,
  updatePromotion,
  updateVoucher,
} from "./routes/promotions";
import { uploadTrailer } from "./lib/upload";
import { uploadsDir, trailersDir } from "./lib/paths";
import { getDatabaseInfo, getPool, initDatabase } from "./lib/db";
import { store } from "./lib/store";
import { getGoogleConfig, loginWithGoogle, loginWithPassword } from "./routes/auth";

export function createServer() {
  fs.mkdirSync(trailersDir, { recursive: true });
  const databaseReady = initDatabase().then(async () => {
    await store.read();
  });

  databaseReady.catch((error) => {
    console.error("Không kết nối được PostgreSQL:", error);
  });

  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use("/uploads", express.static(path.resolve(uploadsDir)));

  app.use(async (_req, res, next) => {
    try {
      await databaseReady;
      next();
    } catch (error) {
      res.status(503).json({
        error: "Không kết nối được PostgreSQL",
        details: error instanceof Error ? error.message : String(error),
        hint: "Kiểm tra DATABASE_URL trong file .env",
      });
    }
  });

  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/health", async (_req, res) => {
    try {
      await getPool().query("SELECT 1");
      res.json({ ok: true, database: getDatabaseInfo() });
    } catch {
      res.status(503).json({ ok: false, error: "Database unavailable" });
    }
  });

  app.get("/api/demo", handleDemo);
  app.get("/api/auth/google/config", getGoogleConfig);
  app.post("/api/auth/google", loginWithGoogle);
  app.post("/api/auth/admin/login", loginWithPassword);
  app.get("/api/stats", getStats);

  app.get("/api/movies", listMovies);
  app.get("/api/movies/featured", getFeaturedMovie);
  app.get("/api/movies/:id", getMovie);
  app.post("/api/movies", uploadTrailer.single("trailer"), createMovie);
  app.patch("/api/movies/:id", uploadTrailer.single("trailer"), updateMovie);
  app.delete("/api/movies/:id", deleteMovie);

  app.get("/api/cinemas", listCinemas);
  app.post("/api/cinemas", createCinema);
  app.patch("/api/cinemas/:id", updateCinema);
  app.delete("/api/cinemas/:id", deleteCinema);

  app.get("/api/showtimes", listShowtimes);
  app.get("/api/showtimes/:id", getShowtime);
  app.post("/api/showtimes", createShowtime);
  app.patch("/api/showtimes/:id", updateShowtime);
  app.delete("/api/showtimes/:id", deleteShowtime);

  app.get("/api/users", listUsers);
  app.post("/api/users", createUser);
  app.patch("/api/users/:id", updateUser);
  app.delete("/api/users/:id", deleteUser);

  app.get("/api/bookings", listBookings);
  app.post("/api/bookings", createBooking);
  app.patch("/api/bookings/:id", updateBooking);
  app.delete("/api/bookings/:id", deleteBooking);
  app.post("/api/bookings/:id/pay", payBooking);

  app.get("/api/promotions/active", listActivePromotions);
  app.get("/api/promotions", listPromotions);
  app.post("/api/promotions", createPromotion);
  app.post("/api/promotions/:id/vouchers", addPromotionVouchers);
  app.patch("/api/promotions/:id", updatePromotion);
  app.delete("/api/promotions/:id", deletePromotion);
  app.post("/api/vouchers/preview", previewVoucher);
  app.patch("/api/vouchers/:id", updateVoucher);

  app.use(handleUploadError);

  return app;
}
