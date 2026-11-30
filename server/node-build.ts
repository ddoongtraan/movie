import fs from "node:fs";
import path from "node:path";
import { createServer } from "./index";
import * as express from "express";

const app = createServer();
const port = Number(process.env.PORT || 3000);

const __dirname = import.meta.dirname;
const distPath = path.join(__dirname, "../spa");
const indexPath = path.join(distPath, "index.html");

if (fs.existsSync(indexPath)) {
  app.use(express.static(distPath));

  app.get("/{*path}", (req, res) => {
    if (
      req.path.startsWith("/api/") ||
      req.path.startsWith("/health") ||
      req.path.startsWith("/uploads/")
    ) {
      return res.status(404).json({ error: "API endpoint not found" });
    }

    res.sendFile(indexPath);
  });
}

app.listen(port, "0.0.0.0", () => {
  console.log(`🚀 Fusion Starter server running on port ${port}`);
  console.log(`📱 Frontend: http://localhost:${port}`);
  console.log(`🔧 API: http://localhost:${port}/api`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("🛑 Received SIGTERM, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("🛑 Received SIGINT, shutting down gracefully");
  process.exit(0);
});
