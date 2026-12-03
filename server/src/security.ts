import type { RequestHandler } from "express";

// Bounded, process-local limits. Use a shared gateway limit for multiple replicas.
export function rateLimit(max: number, windowMs: number): RequestHandler {
  const buckets = new Map<string, { count: number; until: number }>();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? "unknown";
    let bucket = buckets.get(key);
    if (!bucket || bucket.until <= now) {
      if (buckets.size >= 10000) {
        for (const [id, entry] of buckets) if (entry.until <= now) buckets.delete(id);
        if (buckets.size >= 10000) {
          res.status(503).json({ error: "Server busy. Try again later." });
          return;
        }
      }
      bucket = { count: 0, until: now + windowMs };
      buckets.set(key, bucket);
    }
    if (++bucket.count > max) {
      res.set("Retry-After", String(Math.ceil((bucket.until - now) / 1000)));
      res.status(429).json({ error: "Too many requests. Try again later." });
      return;
    }
    next();
  };
}

export function mutationGuard(origins: Set<string>): RequestHandler {
  return (req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const origin = req.get("Origin");
    const site = req.get("Sec-Fetch-Site");
    if ((origin && !origins.has(origin)) || (site && site !== "same-origin" && site !== "none")) {
      res.status(403).json({ error: "Request origin is not allowed." });
      return;
    }
    if (!req.is("application/json")) {
      res.status(415).json({ error: "Send a JSON request." });
      return;
    }
    next();
  };
}
