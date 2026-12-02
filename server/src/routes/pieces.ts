import { Router } from "express";
import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

export interface Piece {
  name: string;
  brand: string;
  price: number | null;
  currency: string;
  imageUrl: string;
  productUrl: string;
  retailer: string;
  category: string;
  description: string;
  tags: string[];
  source: "api" | "import";
  importStatus?: "pending" | "approved" | "rejected";
  importProductUrl?: string;
  createdAt?: Date;
}

const publicPieces: Filter<Piece> = {
  $or: [{ importStatus: { $exists: false } }, { importStatus: "approved" }],
};

function toResponse({ _id, importStatus: _status, importProductUrl: _url, ...piece }: WithId<Piece>) {
  return { ...piece, id: _id.toHexString() };
}

export function createPiecesRouter(pieces: Collection<Piece>) {
  const router = Router();

  router.get("/", async (_req, res) => {
    const results = await pieces.find(publicPieces).sort({ _id: -1 }).limit(50).toArray();
    res.json(results.map(toResponse));
  });

  router.get("/:id", async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid piece ID" });
      return;
    }

    const piece = await pieces.findOne({ ...publicPieces, _id: new ObjectId(id) });
    if (!piece) {
      res.status(404).json({ error: "Piece not found" });
      return;
    }

    res.json(toResponse(piece));
  });

  return router;
}
