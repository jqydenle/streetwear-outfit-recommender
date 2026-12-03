import express, { type ErrorRequestHandler } from "express";
import dotenv from "dotenv";
import { connectToDatabase } from "./config/database";
import { createAuthRoutes } from "./routes/auth";
import { createImportRoutes } from "./routes/imports";
import { createPiecesRouter, type Piece } from "./routes/pieces";

import { mutationGuard, rateLimit } from "./security";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const production = process.env.NODE_ENV === "production";
const origins = new Set(production ? [process.env.PIECE_ORIGIN ?? ""] : ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"]);
if (production) {
  const origin = process.env.PIECE_ORIGIN;
  if (!origin || new URL(origin).protocol !== "https:" || new URL(origin).origin !== origin) {
    throw new Error("PIECE_ORIGIN must be the exact HTTPS frontend origin");
  }
  if (process.env.PIECE_IMPORT_ADMIN_TOKEN && process.env.PIECE_IMPORT_ADMIN_TOKEN.length < 32) {
    throw new Error("Admin token must contain at least 32 characters");
  }
}
// Enable only when the backend is reachable exclusively through a trusted single proxy.
if (process.env.PIECE_TRUST_PROXY === "1") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" });
  if (production) res.set("Strict-Transport-Security", "max-age=31536000");
  next();
});
app.use("/api", rateLimit(300, 60_000), mutationGuard(origins));
app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  try {
    const db = await connectToDatabase();
    const pieces = db.collection<Piece>("pieces");
    app.use("/api/auth", await createAuthRoutes(db));
    app.use("/api/pieces", createPiecesRouter(pieces));
    app.use("/api", await createImportRoutes(pieces));

    const handleError: ErrorRequestHandler = (error, _req, res, next) => {
      if (res.headersSent) {
        next(error);
        return;
      }

      if (error.type === "entity.parse.failed") {
        res.status(400).json({ error: "Invalid JSON" });
        return;
      }

      if (error.type === "entity.too.large") {
        res.status(413).json({ error: "Request too large" });
        return;
      }
      console.error("API request failed", error instanceof Error ? error.name : "UnknownError");
      res.status(500).json({ error: "Internal server error" });
    };
    app.use(handleError);

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error instanceof Error ? error.name : "UnknownError");
    process.exit(1);
  }
}

startServer();
