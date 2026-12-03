import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { ObjectId, MongoServerError, type Collection, type Filter } from "mongodb";
import { previewProduct, webUrl } from "../product-preview";
import { escapeRegex, publicPieces, type Piece } from "./pieces";

import { rateLimit } from "../security";

const categories = ["Tops", "Bottoms", "Outerwear", "Footwear", "Accessories"];

type Submission = Piece & {
  source: "import";
  importStatus: "pending";
  importProductUrl: string;
  createdAt: Date;
};

function field(value: unknown, limit: number) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function readTags(value: unknown) {
  return field(value, 500).split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20);
}

function readListingFields(body: Record<string, unknown>) {
  const image = webUrl(field(body.imageUrl, 2049));
  const name = field(body.name, 250);
  const category = field(body.category, 30);
  const currency = field(body.currency, 4).toUpperCase();
  const price = body.price;
  if (!name || !categories.includes(category)) throw new Error("Enter a name and choose a category.");
  if (price !== null && (typeof price !== "number" || !Number.isFinite(price) || price < 0 || !/^[A-Z]{3}$/.test(currency))) {
    throw new Error("Enter a valid price and a three-letter currency code.");
  }

  return {
    name, category, price: price as number | null,
    currency: price === null ? "" : currency,
    brand: field(body.brand, 250),
    description: field(body.description, 2000),
    tags: readTags(body.tags),
    imageUrl: image.href,
  };
}

function readSubmission(body: Record<string, unknown>): Submission {
  const product = webUrl(field(body.productUrl, 2049));
  return {
    ...readListingFields(body),
    retailer: product.hostname.replace(/^www\./, ""),
    source: "import",
    productUrl: product.href,
    importStatus: "pending",
    importProductUrl: product.href,
    createdAt: new Date(),
  };
}

export async function createImportRoutes(pieces: Collection<Piece>) {
  await pieces.createIndex({ importProductUrl: 1 }, { unique: true, sparse: true });

  const router = Router();
  let activePreviews = 0;
  router.post("/imports/preview", rateLimit(10, 60_000), async (req, res) => {
    let url: URL;
    try {
      url = webUrl(field(req.body?.productUrl, 2049));
    } catch {
      res.status(400).json({ error: "Enter a valid product URL." });
      return;
    }
    if (activePreviews >= 8) {
      res.status(503).json({ error: "Product previews are busy. Try again shortly." });
      return;
    }
    activePreviews++;
    try {
      res.json(await previewProduct(url));
    } finally {
      activePreviews--;
    }
  });

  router.post("/imports", rateLimit(10, 60_000), async (req, res) => {
    let submission: Submission;
    try {
      submission = readSubmission(req.body ?? {});
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Check the product details." });
      return;
    }
    try {
      const existing = await pieces.findOne(
        { productUrl: submission.productUrl, importStatus: { $ne: "rejected" } },
        { projection: { _id: 1 } },
      );
      if (existing) {
        res.status(409).json({ error: "This product link is already in PIECE or awaiting review." });
        return;
      }
      // Free the unique URL key held by a past rejection. Each retry gets a new review ID.
      await pieces.updateOne(
        { importProductUrl: submission.importProductUrl, importStatus: "rejected" },
        { $unset: { importProductUrl: "" } },
      );
      const result = await pieces.insertOne(submission);
      res.status(201).json({ id: result.insertedId.toHexString() });
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      res.status(409).json({ error: "This product link is already in PIECE or awaiting review." });
    }
  });

  router.use("/admin/imports", rateLimit(120, 60_000), (req, res, next) => {
    const token = process.env.PIECE_IMPORT_ADMIN_TOKEN;
    if (!token) {
      res.status(503).json({ error: "Import review is not configured." });
      return;
    }
    const expected = Buffer.from(`Bearer ${token}`);
    const supplied = Buffer.from(req.get("Authorization") ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      res.status(401).json({ error: "Enter the admin token to review imports." });
      return;
    }
    next();
  });

  function serialize({ _id, importStatus: _status, importProductUrl: _url, ...submission }: Piece & { _id: ObjectId }) {
    return { ...submission, id: _id.toHexString() };
  }

  router.get("/admin/imports", async (req, res) => {
    const filter: Filter<Piece> = req.query.view === "published"
      ? { ...publicPieces }
      : { importStatus: "pending" };
    if (typeof req.query.after === "string" && /^[0-9a-f]{24}$/i.test(req.query.after)) {
      filter._id = { $gt: new ObjectId(req.query.after) };
    }
    const search = field(req.query.search, 250);
    if (search) {
      const match = new RegExp(escapeRegex(search), "i");
      filter.$and = [{ $or: [{ name: match }, { brand: match }, { retailer: match }, { productUrl: match }] }];
    }
    const rows = await pieces.find(filter).sort({ _id: 1 }).limit(51).toArray();
    const items = rows.slice(0, 50).map(serialize);
    res.json({ items, next: rows.length > 50 ? items.at(-1)?.id : null });
  });

  router.put("/admin/imports/:id", async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid import ID." });
      return;
    }
    let fields: ReturnType<typeof readListingFields>;
    try {
      fields = readListingFields(req.body ?? {});
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Check the product details." });
      return;
    }
    const updated = await pieces.findOneAndUpdate(
      { _id: new ObjectId(id), importStatus: "pending" },
      { $set: fields },
      { returnDocument: "after" },
    );
    if (!updated) {
      res.status(409).json({ error: "This submission is no longer pending." });
      return;
    }
    res.json(serialize(updated));
  });

  router.patch("/admin/imports/:id/tags", async (req, res) => {
    const { id } = req.params;
    const tags = req.body?.tags;
    if (!ObjectId.isValid(id) || typeof tags !== "string" || tags.length > 500) {
      res.status(400).json({ error: "Enter a valid listing ID and up to 500 characters of comma-separated tags." });
      return;
    }

    const updated = await pieces.findOneAndUpdate(
      { ...publicPieces, _id: new ObjectId(id) },
      { $set: { tags: readTags(tags) } },
      { returnDocument: "after" },
    );
    if (!updated) {
      res.status(404).json({ error: "Published listing not found." });
      return;
    }
    res.json(serialize(updated));
  });

  router.patch("/admin/imports/:id", async (req, res) => {
    const { id } = req.params;
    const status = req.body?.status;
    if (!/^[0-9a-f]{24}$/i.test(id) || (status !== "approved" && status !== "rejected")) {
      res.status(400).json({ error: "Invalid review decision." });
      return;
    }
    const result = await pieces.updateOne(
      { _id: new ObjectId(id), importStatus: "pending" },
      { $set: { importStatus: status } },
    );
    if (result.matchedCount === 0) {
      res.status(409).json({ error: "This submission is no longer pending." });
      return;
    }
    res.json({ status });
  });

  return router;
}
