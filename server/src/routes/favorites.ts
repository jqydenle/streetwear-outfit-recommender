import { Router, type Request } from "express";
import { MongoServerError, ObjectId, type Db, type WithId } from "mongodb";
import { publicPieces, toPieceResponse, type Piece } from "./pieces";

interface Favorite {
  _id: string;
  accountId: ObjectId;
  pieceId: ObjectId;
  savedAt: Date;
}

export async function createFavoritesRouter(
  db: Db,
  getAccountId: (req: Request) => Promise<ObjectId | undefined>,
) {
  const favorites = db.collection<Favorite>("favorites");
  const pieces = db.collection<Piece>("pieces");
  await favorites.createIndex({ accountId: 1, savedAt: -1, _id: -1 });

  const router = Router();
  router.use(async (req, res, next) => {
    const accountId = await getAccountId(req);
    if (!accountId) {
      res.status(401).json({ error: "Sign in to save pieces." });
      return;
    }
    res.locals.accountId = accountId;
    next();
  });

  router.get("/", async (_req, res) => {
    const items = await favorites.aggregate<WithId<Piece>>([
      { $match: { accountId: res.locals.accountId } },
      { $sort: { savedAt: -1, _id: -1 } },
      { $lookup: {
        from: pieces.collectionName,
        localField: "pieceId",
        foreignField: "_id",
        pipeline: [{ $match: publicPieces }],
        as: "piece",
      } },
      { $unwind: "$piece" },
      { $replaceWith: "$piece" },
    ]).toArray();
    res.json({ items: items.map(toPieceResponse) });
  });

  router.param("id", (req, res, next, id: string) => {
    if (!ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid piece ID." });
      return;
    }
    const pieceId = new ObjectId(id);
    res.locals.pieceId = pieceId;
    res.locals.favoriteId = `${res.locals.accountId.toHexString()}:${pieceId.toHexString()}`;
    next();
  });

  router.put("/:id", async (_req, res) => {
    const { accountId, pieceId, favoriteId } = res.locals;
    const piece = await pieces.findOne({ ...publicPieces, _id: pieceId });
    if (!piece) {
      res.status(404).json({ error: "Piece not found." });
      return;
    }

    try {
      await favorites.updateOne(
        { _id: favoriteId },
        { $setOnInsert: { accountId, pieceId, savedAt: new Date() } },
        { upsert: true },
      );
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    }
    res.json({ item: toPieceResponse(piece) });
  });

  router.delete("/:id", async (_req, res) => {
    await favorites.deleteOne({ _id: res.locals.favoriteId });
    res.json({ removed: true });
  });

  return router;
}
