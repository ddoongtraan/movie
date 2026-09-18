import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { createBooking, createMovie, deleteMovie, listBookings, listCinemas, listMovies, listShowtimes, listUsers, payBooking, updateMovie } from "./routes/cinema";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  app.get("/api/movies", listMovies);
  app.post("/api/movies", createMovie);
  app.patch("/api/movies/:id", updateMovie);
  app.delete("/api/movies/:id", deleteMovie);
  app.get("/api/cinemas", listCinemas);
  app.get("/api/showtimes", listShowtimes);
  app.get("/api/users", listUsers);
  app.get("/api/bookings", listBookings);
  app.post("/api/bookings", createBooking);
  app.post("/api/bookings/:id/pay", payBooking);

  return app;
}
