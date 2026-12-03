import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { MongoServerError, type Db, type ObjectId } from "mongodb";

import { createFavoritesRouter } from "./favorites";

interface Account {
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
}

interface Session {
  _id: string;
  accountId: ObjectId;
  expiresAt: Date;
}

interface AttemptWindow {
  _id: string;
  count: number;
  expiresAt: Date;
}

const cookieName = "piece_session";
const sessionDuration = 7 * 24 * 60 * 60 * 1000;
const attemptDuration = 15 * 60 * 1000;

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hashPassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

function readSessionId(req: Request) {
  const token = req.get("Cookie")?.match(/(?:^|;\s*)piece_session=([0-9a-f]{64})(?:;|$)/)?.[1];
  return token ? hash(token) : undefined;
}

function publicAccount(account: Account & { _id: ObjectId }) {
  return { id: account._id.toHexString(), name: account.name, email: account.email };
}

function readCredentials(body: unknown) {
  const { email, password } = (body ?? {}) as { email?: unknown; password?: unknown };
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    || typeof password !== "string" || password.length < 8 || password.length > 128) {
    return null;
  }
  return { email: normalizedEmail, password };
}

function meetsPasswordRequirements(password: string) {
  return /\p{Lu}/u.test(password)
    && /\p{Ll}/u.test(password)
    && /[0-9]/.test(password)
    && /[\p{P}\p{S}]/u.test(password);
}

export async function createAuthRoutes(db: Db) {
  const accounts = db.collection<Account>("accounts");
  const sessions = db.collection<Session>("sessions");
  const attempts = db.collection<AttemptWindow>("authAttempts");
  await Promise.all([
    accounts.createIndex({ email: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  const router = Router();
  const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (["POST", "PUT", "DELETE"].includes(req.method)) {
      if (!req.is("application/json")) {
        res.status(415).json({ error: "Send a JSON request." });
        return;
      }
      const fetchSite = req.get("Sec-Fetch-Site");
      if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
        res.status(403).json({ error: "Open PIECE to manage your account." });
        return;
      }
    }
    next();
  });

  async function allowAttempt(req: Request, res: Response) {
    const windowStart = Math.floor(Date.now() / attemptDuration) * attemptDuration;
    const id = hash(`${req.ip ?? "unknown"}:${windowStart}`);
    const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowStart + attemptDuration) } };
    let attempt;
    try {
      attempt = await attempts.findOneAndUpdate({ _id: id }, update, { upsert: true, returnDocument: "after" });
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      attempt = await attempts.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
    }
    if (attempt && attempt.count <= 30) return true;
    res.set("Retry-After", String(Math.max(1, Math.ceil((windowStart + attemptDuration - Date.now()) / 1000))));
    res.status(429).json({ error: "Too many account attempts. Try again shortly." });
    return false;
  }

  router.post("/signup", async (req, res) => {
    const credentials = readCredentials(req.body);
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!credentials || !name || name.length > 100) {
      res.status(400).json({ error: "Enter a name, a valid email, and a password between 8 and 128 characters." });
      return;
    }
    if (!meetsPasswordRequirements(credentials.password)) {
      res.status(400).json({ error: "Include an uppercase letter, a lowercase letter, a number, and a special character." });
      return;
    }
    if (!await allowAttempt(req, res)) return;

    const salt = randomBytes(16).toString("hex");
    const passwordHash = (await hashPassword(credentials.password, salt)).toString("hex");
    try {
      await accounts.insertOne({ name, email: credentials.email, salt, passwordHash });
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      res.status(409).json({ error: "An account with that email already exists." });
      return;
    }
    res.status(201).json({ created: true });
  });

  router.post("/login", async (req, res) => {
    const credentials = readCredentials(req.body);
    if (!credentials) {
      res.status(401).json({ error: "Email or password is incorrect." });
      return;
    }
    if (!await allowAttempt(req, res)) return;

    const account = await accounts.findOne({ email: credentials.email });
    const candidate = await hashPassword(credentials.password, account?.salt ?? "00000000000000000000000000000000");
    if (!account || !timingSafeEqual(candidate, Buffer.from(account.passwordHash, "hex"))) {
      res.status(401).json({ error: "Email or password is incorrect." });
      return;
    }

    const oldSession = readSessionId(req);
    if (oldSession) await sessions.deleteOne({ _id: oldSession });
    const token = randomBytes(32).toString("hex");
    await sessions.insertOne({ _id: hash(token), accountId: account._id, expiresAt: new Date(Date.now() + sessionDuration) });
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDuration });
    res.json({ user: publicAccount(account) });
  });

  async function getSession(req: Request) {
    const id = readSessionId(req);
    return id ? sessions.findOne({ _id: id, expiresAt: { $gt: new Date() } }) : null;
  }

  router.use("/favorites", await createFavoritesRouter(db, async (req) => {
    const session = await getSession(req);
    return session?.accountId;
  }));

  router.get("/me", async (req, res) => {
    const session = await getSession(req);
    const account = session ? await accounts.findOne({ _id: session.accountId }) : null;
    res.json({ user: account ? publicAccount(account) : null });
  });

  router.post("/logout", async (req, res) => {
    const id = readSessionId(req);
    if (id) await sessions.deleteOne({ _id: id });
    res.clearCookie(cookieName, cookieOptions);
    res.json({ user: null });
  });

  return router;
}
