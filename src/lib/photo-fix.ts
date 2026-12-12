/** Fotoğraf düzeltmenin saf hesapları. Hem paneldeki yükleme hem taşıma betiği kullanır. */
export type Pixels = { data: Uint8ClampedArray | Uint8Array; width: number; height: number };
export type Box = { x: number; y: number; width: number; height: number };

// Ekran görüntülerindeki ve dar fotoğrafların kenarındaki dolgu: neredeyse tam beyaz ya da tam siyah.
const isFiller = (d: Pixels["data"], i: number) =>
  (d[i] >= 242 && d[i + 1] >= 242 && d[i + 2] >= 242) || (d[i] <= 22 && d[i + 1] <= 22 && d[i + 2] <= 22);

/** Beyaz/siyah boşlukları ve telefon arayüzünü dışarıda bırakan asıl fotoğraf alanı (RGBA). */
export function contentBox({ data, width, height }: Pixels): Box {
  const full = { x: 0, y: 0, width, height };
  const step = Math.max(1, Math.floor(Math.max(width, height) / 600));
  const filler = (from: number, to: number, index: (n: number) => number) => {
    let hits = 0;
    let total = 0;
    for (let n = from; n < to; n += step, total++) if (isFiller(data, index(n) * 4)) hits++;
    return hits / total;
  };

  // Saat, yazı ve düğme satırları kısa kesitler bırakır; en uzun dolu kesit fotoğrafın kendisidir.
  let y = 0;
  let bottom = 0;
  for (let row = 0, start = 0; row <= height; row++) {
    if (row < height && filler(0, width, (x) => row * width + x) < 0.8) continue;
    if (row - start > bottom - y) [y, bottom] = [start, row];
    start = row + 1;
  }
  let x = 0;
  let right = width;
  const emptyColumn = (column: number) => filler(y, bottom, (row) => row * width + column) >= 0.9;
  while (x < right && emptyColumn(x)) x++;
  while (right > x && emptyColumn(right - 1)) right--;

  const box = { x, y, width: right - x, height: bottom - y };
  if (box.width < width * 0.3 || box.height < height * 0.2) return full; // Beyaz zeminde küçük ürün: dokunma.
  if (box.width > width * 0.98 && box.height > height * 0.98) return full;
  // Sıkıştırma izi taşıyan kenar çizgisini de at.
  const trim = (size: number, whole: number) => (size < whole ? Math.ceil(whole * 0.004) : 0);
  const [dx, dy] = [trim(box.width, width), trim(box.height, height)];
  return { x: box.x + dx, y: box.y + dy, width: box.width - 2 * dx, height: box.height - 2 * dy };
}

/** Alanın ortasına sığan en büyük 3:4 çerçeve. */
export function portraitIn(box: Box): Box {
  const width = Math.min(box.width, box.height * 0.75);
  const height = width / 0.75;
  return { x: Math.round(box.x + (box.width - width) / 2), y: Math.round(box.y + (box.height - height) / 2), width: Math.floor(width), height: Math.floor(height) };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * Sarı mağaza ışığını ve karanlığı hafifçe giderir. Sınırlar bilerek dardır:
 * müşteri rengi fotoğrafa bakarak seçer, ürünün rengi değişmemeli.
 * Ölçüm yalnızca `box` içinden yapılır; kenardaki beyaz boşluk hesabı yanıltmasın.
 */
export function enhance({ data, width, height }: Pixels, box: Box = { x: 0, y: 0, width, height }): void {
  const step = Math.max(1, Math.floor(Math.sqrt((box.width * box.height) / 40_000)));
  const picks: number[] = [];
  for (let y = box.y; y < box.y + box.height; y += step) for (let x = box.x; x < box.x + box.width; x += step) picks.push((y * width + x) * 4);
  const samples = picks.length;
  const histogram = new Uint32Array(256);
  for (const i of picks) histogram[Math.round(luma(data[i], data[i + 1], data[i + 2]))]++;
  const percentile = (share: number) => {
    let seen = 0;
    for (let v = 0; v < 256; v++) if ((seen += histogram[v]) >= samples * share) return v;
    return 255;
  };
  const low = percentile(0.01);
  const high = percentile(0.99);
  if (high - low < 40) return; // Düz renk ya da boş fotoğraf.

  // Beyaz dengesi: açık ve zaten nötre yakın alanların ortalaması.
  const bright = percentile(0.6);
  const sum = [0, 0, 0];
  let neutral = 0;
  for (const i of picks) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b);
    if (max > 250 || luma(r, g, b) < bright || (max - Math.min(r, g, b)) / max > 0.28) continue;
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
    neutral++;
  }
  const grey = (sum[0] + sum[1] + sum[2]) / 3;
  const gain = sum.map((channel) => (neutral > samples * 0.05 ? clamp(1 + (grey / channel - 1) * 0.6, 0.9, 1.12) : 1));

  const black = Math.min(low, 24);
  const white = Math.max(high, 205);
  const scale = Math.max(white, 248) / (white - black);
  const middle = clamp(((percentile(0.5) - black) * scale) / 255, 0.05, 0.95);
  const gamma = clamp(1 + (Math.log(0.52) / Math.log(middle) - 1) * 0.5, 0.78, 1);

  const curves = gain.map((g) => Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * clamp(((v * g - black) * scale) / 255, 0, 1) ** gamma));
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = curves[c][data[i + c]];
}
