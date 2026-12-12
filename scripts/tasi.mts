/**
 * Eski Koreli Çeyiz verisini yeni projeye taşır.
 *
 *   npm run tasi:hazirla  Eski projeden SADECE OKUR, görselleri WebP'ye küçültüp .data/ altına yazar.
 *   npm run tasi:yukle    .data/ altındakileri yeni projeye yükler (SUPABASE_SECRET_KEY gerekir).
 *
 * İkisi de kaldığı yerden devam eder; tekrar çalıştırmak güvenlidir.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import { contentBox, portraitIn } from "../src/lib/photo-fix.ts";
import { slugify } from "../src/lib/slug.ts";
import { tidyName, tidyText } from "../src/lib/tidy.ts";

const DATA = path.resolve(".data");
const IMAGES = path.join(DATA, "images");
const MAX_EDGE = 1600;
const MIN_COVER_WIDTH = 400;

type OldCategory = { id: number; name: string; description: string | null; image_url: string | null };
type OldProduct = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  old_price: number | null;
  image_url: string | null;
  gallery_urls: string[] | null;
  stock_quantity: number | null;
  is_active: boolean | null;
  category_id: number;
};
type Catalog = {
  categories: Record<string, unknown>[];
  products: Record<string, unknown>[];
  settings: { key: string; value: string }[];
};

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} tanımlı değil. .env.local dosyasına ekleyin.`);
  return value;
}

/** Eski panelde kalmış harf hataları. Slug'ları değiştirmez. */
const TYPOS: [string, string][] = [["uyku deti", "uyku seti"], ["kişkik", "kişilik"], ["sımply", "Simply"], ["spıdey", "Spidey"]];
const clean = (text: string | null) => TYPOS.reduce((t, [from, to]) => t.replaceAll(from, to), text?.trim().replace(/[ \t]+/g, " ") ?? "");
/** Başka siteden açıklamayla birlikte kopyalanmış puan ve yorum sayısı. Mağazanın kendi yorumu değildir. */
const COPIED_RATING = /\d[.,]\d\s*\n\s*star\s+\d+\s*\n\s*Değerlendirme\s+\d+\s*\n\s*Yorum\s*\n/gi;
const cleanText = (text: string | null) => tidyText(clean(text).replace(COPIED_RATING, "")) || null;

/** Kenarındaki beyaz boşluğu atar. 3:4 çerçeve asıl fotoğrafın üçte birine yakınını kesecekse dokunmaz. */
async function trimBars(file: string) {
  const input = await readFile(file);
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const box = contentBox({ data, width: info.width, height: info.height });
  if (box.width === info.width && box.height === info.height) return false;
  const frame = portraitIn(box);
  if (frame.width * frame.height < box.width * box.height * 0.7) return false;
  await writeFile(`${file}.tmp`, await sharp(input).extract({ left: frame.x, top: frame.y, width: frame.width, height: frame.height }).webp({ quality: 88 }).toBuffer());
  await rename(`${file}.tmp`, file);
  return true;
}

/** Aynı anda en fazla `limit` iş çalıştırır. */
async function pool<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
    }),
  );
}

async function readOld<T>(table: string): Promise<T[]> {
  const res = await fetch(`${env("OLD_SUPABASE_URL")}/rest/v1/${table}?select=*&order=${table === "settings" ? "key" : "id"}`, {
    headers: { apikey: env("OLD_SUPABASE_PUBLISHABLE_KEY") },
  });
  if (!res.ok) throw new Error(`Eski "${table}" tablosu okunamadı: HTTP ${res.status}`);
  return res.json() as Promise<T[]>;
}

async function prepare() {
  await mkdir(IMAGES, { recursive: true });
  const [oldCategories, oldProducts, oldSettings] = await Promise.all([
    readOld<OldCategory>("categories"),
    readOld<OldProduct>("products"),
    readOld<{ key: string; value: string }>("settings"),
  ]);
  console.log(`Okundu: ${oldCategories.length} kategori, ${oldProducts.length} ürün`);

  const refs = new Map<string, string>(); // eski URL -> yeni depo yolu
  const add = (url: string | null, target: string) => {
    if (url && !refs.has(url)) refs.set(url, target);
  };
  for (const c of oldCategories) add(c.image_url, `kategori/${c.id}.webp`);
  for (const p of oldProducts) {
    [p.image_url, ...(p.gallery_urls ?? [])].forEach((url, i) => add(url, `urun/${p.id}-${i + 1}.webp`));
  }

  const failed = new Map<string, string>();
  const tooSmall = new Set<string>();
  let done = 0;
  let bytesIn = 0;
  let bytesOut = 0;
  await pool([...refs], 6, async ([url, target]) => {
    const file = path.join(IMAGES, target);
    try {
      if (!existsSync(file)) {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const input = Buffer.from(await res.arrayBuffer());
        const output = await sharp(input)
          .rotate()
          .resize(MAX_EDGE, MAX_EDGE, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer();
        await mkdir(path.dirname(file), { recursive: true });
        // Önce geçici ada yaz: yarıda kesilirse bozuk dosya "tamam" sayılmasın.
        await writeFile(`${file}.tmp`, output);
        await rename(`${file}.tmp`, file);
        bytesIn += input.length;
        bytesOut += output.length;
      }
      if (await trimBars(file)) console.log(`  boşluğu atıldı: ${target}`);
      const { width = 0 } = await sharp(await readFile(file)).metadata();
      if (width < MIN_COVER_WIDTH) tooSmall.add(url);
    } catch (error) {
      failed.set(url, error instanceof Error ? error.message : String(error));
    }
    if (++done % 25 === 0 || done === refs.size) console.log(`  görsel ${done}/${refs.size}`);
  });

  const usable = (url: string | null) => (url && refs.has(url) && !failed.has(url) ? refs.get(url)! : null);
  const slugCounts = new Map<string, number>();
  for (const p of oldProducts) slugCounts.set(slugify(p.name), (slugCounts.get(slugify(p.name)) ?? 0) + 1);

  const catalog: Catalog = {
    categories: oldCategories.map((c) => ({
      id: c.id,
      name: tidyName(clean(c.name)),
      slug: slugify(c.name),
      description: cleanText(c.description),
      // Çok küçük kapaklar büyütülünce bozuluyor; boş kalırsa site ilk ürünün fotoğrafını gösterir.
      image: c.image_url && tooSmall.has(c.image_url) ? null : usable(c.image_url),
      sort_order: c.id,
      is_active: true,
    })),
    products: oldProducts.map((p) => {
      const base = slugify(p.name) || "urun";
      return {
        id: p.id,
        category_id: p.category_id,
        name: tidyName(clean(p.name)),
        slug: (slugCounts.get(base) ?? 0) > 1 ? `${base}-${p.id}` : base,
        description: clean(p.description) === "Açıklama girilmedi." ? null : cleanText(p.description),
        price: p.price,
        old_price: p.old_price && p.old_price > p.price ? p.old_price : null,
        images: [...new Set([p.image_url, ...(p.gallery_urls ?? [])].map(usable).filter((x): x is string => !!x))],
        in_stock: (p.stock_quantity ?? 0) > 0,
        is_active: p.is_active ?? true,
        sort_order: 0,
      };
    }),
    settings: oldSettings.map((s) => ({ key: s.key, value: s.value.replace(/^\*\s*/, "") })),
  };
  await writeFile(path.join(DATA, "katalog.json"), JSON.stringify(catalog, null, 2));

  const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
  console.log(`Hazır: ${refs.size - failed.size}/${refs.size} görsel. Bu turda ${mb(bytesIn)} -> ${mb(bytesOut)}`);
  if (tooSmall.size) console.log(`Çözünürlüğü düşük görseller (${tooSmall.size}):\n  ${[...tooSmall].map((u) => refs.get(u)).join("\n  ")}`);
  if (failed.size) {
    console.error(`İNDİRİLEMEYEN ${failed.size} görsel:`);
    for (const [url, why] of failed) console.error(`  ${refs.get(url)}  ${why}  ${url}`);
    process.exitCode = 1;
  }
}

async function upload() {
  const file = path.join(DATA, "katalog.json");
  if (!existsSync(file)) throw new Error("Önce `npm run tasi:hazirla` çalıştırın.");
  const catalog = JSON.parse(await readFile(file, "utf8")) as Catalog;
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  if (url === process.env.OLD_SUPABASE_URL) throw new Error("Hedef eski proje olamaz.");
  const db = createClient(url, env("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });

  // Taşımadan sonra panelden yapılan değişikliklerin üstüne yazma.
  const { count, error: countError } = await db.from("products").select("id", { count: "exact", head: true });
  if (countError) throw new Error(`Yeni veritabanına bağlanılamadı: ${countError.message}`);
  if (count && !process.argv.includes("--uzerine-yaz")) {
    throw new Error(`Yeni veritabanında zaten ${count} ürün var. Üzerine yazmak için: npm run tasi:yukle -- --uzerine-yaz`);
  }

  const names = (await readdir(IMAGES, { recursive: true })).map((n) => n.replaceAll("\\", "/")).filter((n) => n.endsWith(".webp"));
  const errors: string[] = [];
  let done = 0;
  await pool(names, 6, async (name) => {
    const { error } = await db.storage.from("catalog").upload(name, await readFile(path.join(IMAGES, name)), {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });
    if (error) errors.push(`${name}: ${error.message}`);
    if (++done % 25 === 0 || done === names.length) console.log(`  yüklendi ${done}/${names.length}`);
  });
  if (errors.length) throw new Error(`${errors.length} görsel yüklenemedi, tablolara dokunulmadı. Tekrar çalıştırın:\n  ${errors.join("\n  ")}`);

  for (const [table, conflict] of [["categories", "id"], ["products", "id"], ["settings", "key"]] as const) {
    const { error } = await db.from(table).upsert(catalog[table], { onConflict: conflict });
    if (error) throw new Error(`${table} yazılamadı: ${error.message}`);
    console.log(`  ${table}: ${catalog[table].length} kayıt`);
  }
  console.log('Taşıma tamam. Site yayındaysa panelde Ayarlar > "Siteyi yenile" düğmesine basın.');
}

const commands: Record<string, () => Promise<void>> = { hazirla: prepare, yukle: upload };
const command = commands[process.argv[2]];
if (!command) {
  console.error("Kullanım: npm run tasi:hazirla | npm run tasi:yukle");
  process.exit(1);
}
command().catch((error: Error) => {
  console.error(`HATA: ${error.message}`);
  process.exit(1);
});
