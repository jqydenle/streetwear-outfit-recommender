import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { load } from "cheerio";

export function webUrl(value: string, base?: string) {
  if (!value || value.length > 2048) throw new Error("Invalid URL");
  const url = new URL(value, base);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) {
    throw new Error("Invalid web URL");
  }
  url.hash = "";
  return url;
}

async function fetchPage(url: URL, signal: AbortSignal, redirects = 0): Promise<{ body: string; url: URL }> {
  signal.throwIfAborted();
  const address = (await lookup(url.hostname, { family: 4 })).address;
  signal.throwIfAborted();
  const [a, b, c] = address.split(".").map(Number);
  const reserved =
    [0, 10, 127].includes(a) || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113);

  if (reserved) throw new Error("Address is not public");
  const transport = url.protocol === "https:" ? https : http;
  const response = await new Promise<http.IncomingMessage>((resolve, reject) => {
    const request = transport.get(url, {
      signal,
      agent: false,
      family: 4,
      autoSelectFamily: false,
      headers: {
        Accept: "*/*",
        "Accept-Language": "*",
        "User-Agent": "node",
      },
      // Use the validated address for the connection while preserving the HTTP host and TLS identity.
      lookup: (_host, _options, callback) => callback(null, address, 4),
    }, resolve);
    request.on("error", reject);
  });

  const status = response.statusCode ?? 0;
  if ([301, 302, 303, 307, 308].includes(status) && response.headers.location && redirects < 4) {
    response.destroy();
    return fetchPage(webUrl(response.headers.location, url.href), signal, redirects + 1);
  }
  if (status !== 200) {
    response.destroy();
    throw new Error(`Retailer returned HTTP ${status}`);
  }

  const contentType = response.headers["content-type"] ?? "";
  if (!/^(text\/html|application\/(?:json|xhtml\+xml))(?:;|$)/i.test(contentType)) {
    response.destroy();
    throw new Error("Unsupported retailer response");
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > 2_000_000) {
      response.destroy();
      throw new Error("Page is too large");
    }
    chunks.push(chunk);
  }
  return { body: Buffer.concat(chunks).toString("utf8"), url };
}

function field(value: unknown, max = 250) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function price(value: unknown) {
  if (typeof value !== "number" && (typeof value !== "string" || !/^\d+(\.\d+)?$/.test(value))) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function imageUrl(value: unknown, base: URL) {
  try {
    return webUrl(field(value, 2048), base.href).href;
  } catch {
    return "";
  }
}

type JsonObject = Record<string, unknown>;

function object(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : {};
}

function findProduct(value: unknown, depth = 0): JsonObject | undefined {
  if (depth > 20) return;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const result = findProduct(entry, depth + 1);
      if (result) return result;
    }
    return;
  }
  const node = object(value);
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  if (types.some((type) => type === "Product" || type === "https://schema.org/Product")) return node;
  return findProduct(node.mainEntity ?? node["@graph"], depth + 1);
}

function first(value: unknown) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseProduct(body: string, url: URL) {
  const $ = load(body);
  const meta = (key: string) => $(`meta[property="${key}"], meta[name="${key}"]`).first().attr("content");
  let product: JsonObject = {};
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    try {
      const result = findProduct(JSON.parse($(script).text()));
      if (result) {
        product = result;
        break;
      }
    } catch {
      continue;
    }
  }
  const offer = object(first(product.offers));
  const image = first(product.image);
  const description = field(product.description ?? meta("og:description") ?? meta("description"), 4000);
  return {
    name: field(product.name) || field(meta("og:title")) || field($("title").first().text()),
    brand: field(object(product.brand).name ?? product.brand) || field(meta("product:brand")),
    price: price(offer.price ?? meta("product:price:amount")),
    currency: field(offer.priceCurrency ?? meta("product:price:currency"), 3).toUpperCase(),
    imageUrl: imageUrl(object(image).url ?? object(image).contentUrl ?? image, url) || imageUrl(meta("og:image"), url),
    description: field(load(description).text(), 2000),
  };
}

async function shopifyProduct(url: URL, signal: AbortSignal) {
  const endpoint = new URL(url);
  endpoint.pathname += ".js";
  endpoint.search = "";
  const page = await fetchPage(endpoint, signal);
  const product = object(JSON.parse(page.body));
  if (!field(product.title)) throw new Error("Missing product");
  const variantId = url.searchParams.get("variant");
  const variants = Array.isArray(product.variants) ? product.variants.map(object) : [];
  const variant = variants.find((item) => String(item.id) === variantId);
  const cents = price(variantId ? variant?.price : product.price);
  return {
    name: field(product.title),
    brand: field(product.vendor),
    price: cents === null ? null : cents / 100,
    imageUrl: imageUrl(object(variant?.featured_image).src ?? product.featured_image, url),
  };
}

export async function previewProduct(url: URL) {
  const draft = {
    name: "", brand: "", price: null as number | null, currency: "", imageUrl: "",
    description: "", productUrl: url.href, retailer: url.hostname.replace(/^www\./, ""),
  };
  const knownShopify = /(^|\.)(aelfriceden\.com|myshopify\.com)$/.test(url.hostname);
  const isProductPath = (target: URL) => /\/products\/[^/]+$/.test(target.pathname);
  const failures: string[] = [];
  function recordFailure(source: string) {
    return (error: unknown) => {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push(`${source}: ${reason}`);
      return undefined;
    };
  }

  const tryShopify = (target: URL) =>
    shopifyProduct(target, AbortSignal.timeout(8000)).catch(recordFailure("Shopify"));

  const [initialShopify, page] = await Promise.all([
    knownShopify && isProductPath(url) ? tryShopify(url) : undefined,
    fetchPage(url, AbortSignal.timeout(8000)).catch(recordFailure("Product page")),
  ]);
  if (!page) {
    if (!initialShopify) console.warn(`[piece-import] ${url.hostname}: ${failures.join("; ")}`);
    // Shopify amounts use the storefront currency, which may be unavailable without page metadata.
    return initialShopify ? { ...draft, ...initialShopify, price: null } : draft;
  }

  const parsed = parseProduct(page.body, page.url);
  const detectedShopify = /cdn\.shopify\.com|Shopify\.shop\s*=/.test(page.body);
  const retryShopify = isProductPath(page.url) &&
    ((!knownShopify && detectedShopify) || page.url.pathname !== url.pathname || page.url.hostname !== url.hostname);
  const shopify = initialShopify ?? (retryShopify ? await tryShopify(page.url) : undefined);
  if (!shopify?.imageUrl && !parsed.imageUrl) {
    failures.push("No product image metadata found");
    console.warn(`[piece-import] ${url.hostname}: ${failures.join("; ")}`);
  }

  return {
    ...draft, ...parsed,
    name: shopify?.name || parsed.name,
    brand: shopify?.brand || parsed.brand,
    price: parsed.currency && shopify?.price != null ? shopify.price : parsed.price,
    imageUrl: shopify?.imageUrl || parsed.imageUrl,
  };
}
