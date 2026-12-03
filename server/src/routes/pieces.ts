import { Router } from "express";
import { ObjectId, type Collection, type Document, type Filter, type WithId } from "mongodb";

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

export const publicPieces: Filter<Piece> = {
  $or: [{ importStatus: { $exists: false } }, { importStatus: "approved" }],
};

export function toPieceResponse({ _id, importStatus: _status, importProductUrl: _url, ...piece }: WithId<Piece>) {
  return { ...piece, id: _id.toHexString() };
}

const pageSize = 50;

function textQuery(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 250) : "";
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?${}()|[\]\\]/g, "\\$&");
}

function catalogFilter(query: Record<string, unknown>): Filter<Piece> {
  const conditions: Filter<Piece>[] = [publicPieces];
  const search = textQuery(query.search);
  const brand = textQuery(query.brand);
  const category = textQuery(query.category);

  if (search) {
    const match = new RegExp(escapeRegex(search), "i");
    conditions.push({ $or: [{ name: match }, { brand: match }, { category: match }, { tags: match }] });
  }
  if (brand) conditions.push({ brand: new RegExp(escapeRegex(brand), "i") });
  if (category) conditions.push({ category: new RegExp(`^${escapeRegex(category)}$`, "i") });
  for (const tag of [textQuery(query.color), textQuery(query.style)]) {
    if (tag) conditions.push({ tags: new RegExp(`^${escapeRegex(tag)}$`, "i") });
  }

  const min = textQuery(query.minPrice);
  const max = textQuery(query.maxPrice);
  if (min || max) {
    conditions.push({
      price: {
        ...(min ? { $gte: Number(min) } : {}),
        ...(max ? { $lte: Number(max) } : {}),
      },
    });
  }
  return { $and: conditions };
}

export function createPiecesRouter(pieces: Collection<Piece>) {
  const router = Router();

  router.get("/", async (_req, res) => {
    const results = await pieces.find(publicPieces).sort({ _id: -1 }).limit(50).toArray();
    res.json(results.map(toPieceResponse));
  });

  router.get("/search", async (req, res) => {
    const page = req.query.page === undefined ? 1 : Number(textQuery(req.query.page));
    const offset = (page - 1) * pageSize;
    const invalidPrice = [req.query.minPrice, req.query.maxPrice].some((value) =>
      value !== undefined && (typeof value !== "string" || !Number.isFinite(Number(value)) || Number(value) < 0),
    );
    if (page < 1 || page > 1000 || !Number.isSafeInteger(offset) || !Number.isSafeInteger(page) || invalidPrice) {
      res.status(400).json({ error: "Enter a valid page and non-negative prices." });
      return;
    }

    const filter = catalogFilter(req.query);
    const sort = req.query.sort;
    const pipeline: Document[] = [{ $match: filter }];
    if (sort === "price-asc" || sort === "price-desc") {
      pipeline.push(
        { $set: { missingPrice: { $eq: [{ $ifNull: ["$price", null] }, null] } } },
        { $sort: { missingPrice: 1, price: sort === "price-asc" ? 1 : -1, _id: -1 } },
        { $unset: "missingPrice" },
      );
    } else {
      pipeline.push({ $sort: { _id: -1 } });
    }
    pipeline.push({ $skip: offset }, { $limit: pageSize });

    const [rows, total] = await Promise.all([
      pieces.aggregate<WithId<Piece>>(pipeline, { maxTimeMS: 5000 }).toArray(),
      pieces.countDocuments(filter, { maxTimeMS: 5000 }),
    ]);
    res.json({ items: rows.map(toPieceResponse), total, page, pageSize });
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

    res.json(toPieceResponse(piece));
  });

  return router;
}
