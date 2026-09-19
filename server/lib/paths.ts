import path from "node:path";

export const rootDir = process.cwd();
export const dataDir = path.join(rootDir, "data");
export const dbPath = path.join(dataDir, "db.json");
export const sqlitePath = path.join(dataDir, "vnua-cinema.db");
export const uploadsDir = path.join(rootDir, "uploads");
export const trailersDir = path.join(uploadsDir, "trailers");
