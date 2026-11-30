import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectToDatabase } from "./config/database";
import { createPiecesRouter, type Piece } from "./routes/pieces";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  try {
    const db = await connectToDatabase();
    app.use("/api/pieces", createPiecesRouter(db.collection<Piece>("pieces")));

    const handleError: ErrorRequestHandler = (error, _req, res, next) => {
      if (res.headersSent) {
        next(error);
        return;
      }

      if (error.type === "entity.parse.failed") {
        res.status(400).json({ error: "Invalid JSON" });
        return;
      }

      console.error(error);
      res.status(500).json({ error: "Internal server error" });
    };
    app.use(handleError);

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error);
    process.exit(1);
  }
}

startServer();
