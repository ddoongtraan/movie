import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { trailersDir } from "./paths";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(trailersDir, { recursive: true });
    cb(null, trailersDir);
  },
  filename: (_req, _file, cb) => {
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`);
  },
});

export const uploadTrailer = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isMp4 =
      file.mimetype === "video/mp4" ||
      file.originalname.toLowerCase().endsWith(".mp4");
    if (!isMp4) {
      cb(new Error("Trailer phải là file MP4"));
      return;
    }
    cb(null, true);
  },
});

export function trailerPublicUrl(filename: string): string {
  return `/uploads/trailers/${filename}`;
}

export function deleteUploadedFile(filePath?: string): void {
  if (!filePath) return;
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

export function deleteTrailerFile(trailerUrl?: string | null): void {
  if (!trailerUrl?.startsWith("/uploads/trailers/")) return;
  const fullPath = path.join(trailersDir, path.basename(trailerUrl));
  deleteUploadedFile(fullPath);
}
