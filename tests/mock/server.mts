/**
 * Testler ve yerel geliştirme için küçük bir sahte Supabase (REST + Auth + Storage).
 * Veriyi bellekte tutar, gerçek projeye hiç bağlanmaz. RLS'in özünü taklit eder:
 * ziyaretçi sadece aktif kayıtları okur, yazma yalnızca admin, müşteri yalnızca kendi adresini ve siparişini görür.
 */
import { createHmac, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage } from "node:http";
import { createServer as createTcpServer } from "node:net";
import path from "node:path";
import { TEST_ADMIN, TEST_CODE } from "./credentials.mts";

const PORT = Number(process.env.MOCK_PORT ?? 54399);
const SMTP_PORT = 54398;
const SECRET = "sadece-yerel-test";
const IMAGES = path.resolve(".data/images");
const FIXTURE = path.resolve("tests/mock/fixture.json");
const REAL_COPY = path.resolve(".data/katalog.json");

type Row = Record<string, unknown>;
type Tables = Record<"categories" | "products" | "settings" | "orders" | "customers", Row[]>;
const now = new Date().toISOString();

function load(): Tables {
  const file = process.env.MOCK_DATA === "fixture" || !existsSync(REAL_COPY) ? FIXTURE : REAL_COPY;
  const data = JSON.parse(readFileSync(file, "utf8")) as Tables;
  data.orders = [];
  data.customers = [];
  for (const row of data.products) Object.assign(row, { options: row.options ?? [], image_options: row.image_options ?? {}, brand: row.brand ?? null, stock: row.stock ?? null, price_checked_at: now });
  for (const row of data.products) countStock(row);
  for (const rows of Object.values(data)) for (const row of rows) Object.assign(row, { created_at: now, updated_at: now });
  return data;
}

/** Veritabanında in_stock hesaplanan sütundur. */
const countStock = (row: Row) => Object.assign(row, { in_stock: row.stock === null || (row.stock as number) > 0 });
/** private.return_stock tetikleyicisi ve siparişteki düşüş. */
function moveStock(items: Row[], direction: 1 | -1) {
  for (const line of items) {
    const product = tables.products.find((r) => r.id === line.id);
    if (product && line.counted) countStock(Object.assign(product, { stock: Math.max(0, (product.stock as number) + direction * (line.qty as number)) }));
  }
}

let tables = load();
let nextId = 1000;
const uploads = new Map<string, Buffer>();

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (head: string) => createHmac("sha256", SECRET).update(head).digest("base64url");
type User = { id: string; email: string; password: string; confirmed: boolean; app_metadata: { role?: string } };
const admin: User = { id: "00000000-0000-4000-8000-000000000001", ...TEST_ADMIN, confirmed: true, app_metadata: { role: "admin" } };
let users: User[] = [admin];
const refreshTokens = new Map<string, User>();
const publicUser = (user: User, identities: unknown[] = [{ provider: "email" }]) => ({
  id: user.id, aud: "authenticated", role: "authenticated", email: user.email, app_metadata: user.app_metadata, user_metadata: {}, identities, created_at: now,
});

function session(user: User) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, aud: "authenticated", role: "authenticated", email: user.email, app_metadata: user.app_metadata, exp })}`;
  const refresh_token = randomUUID();
  refreshTokens.set(refresh_token, user);
  return { access_token: `${head}.${sign(head)}`, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token, user: publicUser(user) };
}

function currentUser(req: IncomingMessage): User | undefined {
  const [head, body, signature] = (req.headers.authorization ?? "").replace("Bearer ", "").split(".");
  if (!signature || sign(`${head}.${body}`) !== signature) return undefined;
  const { sub } = JSON.parse(Buffer.from(body, "base64url").toString());
  return users.find((user) => user.id === sub);
}
const isAdmin = (req: IncomingMessage) => currentUser(req)?.app_metadata.role === "admin";

/** private.place_order işlevinin kısa taklidi. Asıl kurallar supabase/tests/siparis_denemesi.sql ile denenir. */
function placeOrder(p: Record<string, string> & { items: { id: number; option: string; qty: number }[] }, userId: string | null): string {
  const settings = Object.fromEntries(tables.settings.map((s) => [s.key, s.value])) as Record<string, string>;
  if (settings.shop_open !== "1") return "KC_KAPALI";
  const items: Row[] = [];
  let subtotal = 0;
  for (const line of p.items) {
    const product = tables.products.find((r) => r.id === line.id && r.is_active && r.in_stock);
    if (!product) return `KC_URUN:${line.id}`;
    const options = product.options as string[];
    if (options.length ? !options.includes(line.option) : line.option) return `KC_SECENEK:${line.id}`;
    const images = product.images as string[];
    const colors = product.image_options as Record<string, string>;
    items.push({ id: line.id, name: [product.brand, product.name].filter(Boolean).join(" "), slug: product.slug, image: images.find((i) => line.option && colors[i] === line.option) ?? images[0] ?? null, option: line.option, price: product.price, qty: line.qty, ...(product.stock !== null && { counted: true }) });
    subtotal += (product.price as number) * line.qty;
  }
  const shipping = settings.shipping_free_over && subtotal >= Number(settings.shipping_free_over) ? 0 : Number(settings.shipping_fee);
  if (Number(p.total) !== subtotal + shipping) return "KC_FIYAT";
  for (const { id, stock } of tables.products) {
    const wanted = items.reduce((sum, line) => sum + (line.id === id ? (line.qty as number) : 0), 0);
    if (stock !== null && wanted > (stock as number)) return `KC_STOK:${id}`;
  }
  moveStock(items, -1);
  const stamp = new Date().toISOString();
  const token = randomUUID();
  tables.orders.push({
    id: 1001 + tables.orders.length, token, status: "yeni", payment_method: "havale", customer_name: p.name, phone: p.phone, email: p.email, city: p.city, district: p.district,
    address: p.address, note: p.note || null, items, subtotal, shipping, total: subtotal + shipping, seller: settings, tracking: null, admin_note: null, user_id: userId, customer_cancelled_at: null, shipped_mail_at: null, created_at: stamp, updated_at: stamp,
  });
  return token;
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function applyFilters(rows: Row[], query: URLSearchParams): Row[] {
  let out = rows;
  for (const [column, expression] of query) {
    if (["select", "order", "limit", "on_conflict", "columns", "offset"].includes(column)) continue;
    const [, op, value] = /^(\w+)\.(.*)$/s.exec(expression) ?? [];
    if (op === "eq") out = out.filter((r) => String(r[column]) === value);
    else if (op === "neq") out = out.filter((r) => String(r[column]) !== value);
    else if (op === "in") out = out.filter((r) => value.slice(1, -1).split(",").includes(String(r[column])));
    else if (op === "like") out = out.filter((r) => new RegExp(`^${value.replace(/[%*]/g, ".*")}$`).test(String(r[column])));
    else throw new Error(`Sahte sunucu bu filtreyi bilmiyor: ${column}=${expression}`);
  }
  const order = query.get("order");
  if (order) {
    const keys = order.split(",").map((k) => k.split("."));
    out = [...out].sort((a, b) => {
      for (const [key, dir] of keys) {
        const x = a[key] as number | string, y = b[key] as number | string;
        if (x !== y) return (x < y ? -1 : 1) * (dir === "desc" ? -1 : 1);
      }
      return 0;
    });
  }
  return out;
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
  const json = (status: number, body: unknown, extra = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...cors, ...extra });
    res.end(status === 204 ? undefined : JSON.stringify(body));
  };
  try {
    if (req.method === "OPTIONS") return json(204, null);
    if (url.pathname === "/health") return json(200, { ok: true });
    if (url.pathname === "/mails") return json(200, mails);
    if (url.pathname === "/reset") {
      mails = [];
      tables = load();
      uploads.clear();
      users = [admin];
      return json(200, { ok: true });
    }

    if (url.pathname.startsWith("/auth/v1/") && url.pathname !== "/auth/v1/logout") {
      const body = JSON.parse((await readBody(req)).toString() || "{}") as Record<string, string>;
      const found = users.find((user) => user.email === body.email);
      switch (url.pathname.slice("/auth/v1/".length)) {
        case "token": {
          if (url.searchParams.get("grant_type") === "refresh_token") {
            const owner = refreshTokens.get(body.refresh_token);
            return owner ? json(200, session(owner)) : json(400, { code: "refresh_token_not_found", error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
          }
          if (!found || found.password !== body.password) return json(400, { code: "invalid_credentials", error_code: "invalid_credentials", msg: "Invalid login credentials" });
          return json(200, session(found));
        }
        case "signup": {
          // Gerçek sunucu gibi: kayıtlı e-postada hata vermez, kimlik listesini boş döner.
          if (found?.confirmed) return json(200, publicUser({ ...found, id: randomUUID() }, []));
          const user = found ?? { id: randomUUID(), email: body.email, password: body.password, confirmed: false, app_metadata: {} };
          if (!found) users.push(user);
          return json(200, publicUser(user));
        }
        case "recover":
          return json(200, {});
        case "verify":
          if (!found || body.token !== TEST_CODE) return json(403, { code: "otp_expired", error_code: "otp_expired", msg: "Token has expired or is invalid" });
          found.confirmed = true;
          return json(200, session(found));
        case "user": {
          const user = currentUser(req);
          if (!user) return json(401, { msg: "invalid token" });
          if (req.method === "PUT" && body.password) user.password = body.password;
          return json(200, publicUser(user));
        }
      }
      return json(404, { msg: "not found" });
    }
    if (url.pathname === "/auth/v1/logout") return json(204, null);

    const publicPrefix = "/storage/v1/object/public/catalog/";
    if (url.pathname.startsWith(publicPrefix)) {
      const name = decodeURIComponent(url.pathname.slice(publicPrefix.length));
      const file = path.resolve(IMAGES, name);
      const body = uploads.get(name) ?? (file.startsWith(IMAGES) && existsSync(file) ? readFileSync(file) : null);
      if (!body) return json(404, { message: "not found" });
      res.writeHead(200, { "content-type": "image/webp", "cache-control": "public, max-age=31536000", ...cors });
      return res.end(body);
    }
    if (url.pathname.startsWith("/storage/v1/object/catalog")) {
      const raw = await readBody(req);
      if (!isAdmin(req)) return json(403, { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" });
      if (req.method === "DELETE") {
        const { prefixes = [] } = JSON.parse(raw.toString() || "{}") as { prefixes?: string[] };
        prefixes.forEach((name) => uploads.delete(name));
        return json(200, prefixes.map((name) => ({ name })));
      }
      const name = decodeURIComponent(url.pathname.slice("/storage/v1/object/catalog/".length));
      const form = await new Response(new Uint8Array(raw), { headers: { "content-type": req.headers["content-type"] ?? "" } }).formData();
      const part = [...form.values()].find((value) => value instanceof Blob) as Blob;
      uploads.set(name, Buffer.from(await part.arrayBuffer()));
      return json(200, { Id: randomUUID(), Key: `catalog/${name}` });
    }

    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const args = JSON.parse((await readBody(req)).toString() || "{}");
      if (url.pathname.endsWith("/get_order")) {
        const order = tables.orders.find((o) => o.token === args.p_token);
        return json(200, order ? { ...order, admin_note: undefined, updated_at: undefined } : null);
      }
      if (url.pathname.endsWith("/cancel_order")) {
        const order = tables.orders.find((o) => o.token === args.p_token && o.status === "yeni");
        if (order) moveStock(order.items as Row[], 1);
        if (order) Object.assign(order, { status: "iptal", customer_cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString() });
        return json(200, !!order);
      }
      const member = currentUser(req);
      if (url.pathname.endsWith("/my_orders")) {
        return json(200, tables.orders.filter((o) => member && (o.user_id === member.id || (!o.user_id && String(o.email).toLowerCase() === member.email))).reverse());
      }
      if (url.pathname.endsWith("/delete_my_account")) {
        if (!member || member === admin) return json(200, false);
        users = users.filter((user) => user !== member);
        tables.customers = tables.customers.filter((c) => c.user_id !== member.id);
        for (const order of tables.orders) if (order.user_id === member.id) order.user_id = null;
        return json(200, true);
      }
      const result = placeOrder(args.p, member?.id ?? null);
      return result.startsWith("KC_") ? json(400, { code: "P0001", message: result }) : json(200, result);
    }

    const table = /^\/rest\/v1\/(categories|products|settings|orders|customers)$/.exec(url.pathname)?.[1] as keyof Tables | undefined;
    if (!table) return json(404, { message: `Bilinmeyen adres: ${url.pathname}` });
    const member = currentUser(req);
    const byAdmin = isAdmin(req);
    const visible = tables[table].filter((r) => (table === "customers" ? r.user_id === member?.id : byAdmin || (table !== "orders" && r.is_active !== false)));
    const reply = (rows: Row[], status: number) => {
      const single = String(req.headers.accept).includes("vnd.pgrst.object+json");
      if (single && rows.length !== 1) return json(406, { code: "PGRST116", message: "not a single row", details: `The result contains ${rows.length} rows` });
      return json(status, single ? rows[0] : rows, { "content-range": `0-${rows.length}/${rows.length}` });
    };

    if (req.method === "GET" || req.method === "HEAD") return reply(applyFilters(visible, url.searchParams), 200);
    const raw = (await readBody(req)).toString();
    if (table === "customers" && req.method === "POST" && member) {
      const row = JSON.parse(raw) as Row;
      if (row.user_id === member.id) {
        tables.customers = [...tables.customers.filter((c) => c.user_id !== member.id), { ...row, created_at: now, updated_at: new Date().toISOString() }];
        return json(201, null);
      }
    }
    if (!byAdmin) return json(403, { code: "42501", message: `new row violates row-level security policy for table "${table}"` });

    const taken = (row: Row) => "slug" in row && tables[table].some((r) => r.slug === row.slug && r.id !== row.id);
    const duplicate = () => json(409, { code: "23505", message: "duplicate key value violates unique constraint" });
    if (req.method === "POST") {
      const rows = ([] as Row[]).concat(JSON.parse(raw));
      const out: Row[] = [];
      for (const row of rows) {
        const conflict = url.searchParams.get("on_conflict");
        const existing = conflict && tables[table].find((r) => r[conflict] === row[conflict]);
        if (existing) out.push(Object.assign(existing, row));
        else {
          if (taken(row)) return duplicate();
          const created: Row = { ...(table === "settings" ? {} : { id: nextId++, sort_order: 0, is_active: true }), created_at: now, updated_at: now, ...row };
          if (table === "products") countStock(Object.assign(created, { price_checked_at: row.price_checked_at ?? new Date().toISOString() }));
          tables[table].push(created);
          out.push(created);
        }
      }
      return reply(out, 201);
    }
    const targets = applyFilters(visible, url.searchParams);
    if (req.method === "PATCH") {
      const patch = JSON.parse(raw) as Row;
      if (targets.some((r) => taken({ ...r, ...patch }))) return duplicate();
      for (const r of targets) {
        if (table === "orders" && patch.status && (r.status === "iptal") !== (patch.status === "iptal")) moveStock(r.items as Row[], patch.status === "iptal" ? 1 : -1);
      }
      if (table === "products" && "price" in patch) for (const r of targets) if (r.price !== patch.price) r.price_checked_at = new Date().toISOString();
      targets.forEach((r) => Object.assign(r, patch, { updated_at: new Date().toISOString() }));
      if (table === "products") targets.forEach(countStock);
      return reply(targets, 200);
    }
    if (req.method === "DELETE") {
      if (table === "categories" && tables.products.some((p) => targets.some((c) => c.id === p.category_id))) {
        return json(409, { code: "23503", message: "violates foreign key constraint" });
      }
      tables[table] = tables[table].filter((r) => !targets.includes(r));
      return reply(targets, 200);
    }
    return json(405, { message: "method" });
  } catch (error) {
    console.error(error);
    json(500, { message: String(error) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Sahte Supabase hazır: http://127.0.0.1:${PORT}`));

/** Gönderilen e-postaları saklayan en küçük SMTP sunucusu. Testler /mails adresinden okur. */
let mails: string[] = [];
createTcpServer((socket) => {
  let buffer = "";
  let inData = false;
  socket.write("220 sahte\r\n");
  socket.on("error", () => {});
  socket.on("data", (chunk) => {
    buffer += chunk;
    for (;;) {
      const end = inData ? "\r\n.\r\n" : "\r\n";
      const at = buffer.indexOf(end);
      if (at < 0) return;
      const part = buffer.slice(0, at);
      buffer = buffer.slice(at + end.length);
      if (inData) {
        mails.push(part);
        inData = false;
        socket.write("250 ok\r\n");
      } else if (/^EHLO/i.test(part)) socket.write("250-sahte\r\n250 AUTH PLAIN\r\n");
      else if (/^AUTH/i.test(part)) socket.write("235 ok\r\n");
      else if (/^DATA/i.test(part)) {
        inData = true;
        socket.write("354 yaz\r\n");
      } else if (/^QUIT/i.test(part)) socket.end("221 hoşça kal\r\n");
      else socket.write("250 ok\r\n");
    }
  });
}).listen(SMTP_PORT, "127.0.0.1");
