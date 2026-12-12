"use client";
import { BUCKET } from "@/lib/images";
import { contentBox, enhance, portraitIn } from "@/lib/photo-fix";
import { browserClient } from "@/lib/supabase/browser";

export type CropArea = { x: number; y: number; width: number; height: number };

const MAX_EDGE = 1600;
const WORK_EDGE = 2400;
const QUALITY = 0.8;

/** Uzun kenarı 1600 pikseli geçmeyecek hedef ölçü. Küçük fotoğraf büyütülmez. */
export function targetSize(width: number, height: number, max = MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Bu dosya açılamadı. JPG ya da PNG bir fotoğraf seçin."));
    image.src = src;
  });
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality = QUALITY) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export type PreparedPhoto = { original: string; enhanced: string; frame: CropArea; screenshot: boolean };

/** Kırpma penceresi için hazırlar: ışığı düzeltilmiş kopya, boşlukları dışarıda bırakan çerçeve, ekran görüntüsü tahmini. */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const source = URL.createObjectURL(file);
  try {
    const image = await loadImage(source);
    const { width, height } = targetSize(image.naturalWidth, image.naturalHeight, WORK_EDGE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Tarayıcı fotoğrafı işleyemedi. Sayfayı yenileyip tekrar deneyin.");
    context.fillStyle = "#fff"; // Saydam PNG'lerin zemini siyah çıkmasın.
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);

    let box = contentBox(pixels);
    const trimmed = box.width < width || box.height < height;
    const phoneShaped = height / width >= 1.9;
    const screenshot = /screen|ekran/i.test(file.name) || (phoneShaped && (trimmed || file.type === "image/png"));
    // Fotoğraf ekranı kaplıyorsa saat ve geri düğmesi üstüne biner; üst ve alt şeridi çerçeveye alma.
    if (screenshot && phoneShaped && !trimmed) box = { x: 0, y: Math.round(height * 0.08), width, height: Math.round(height * 0.84) };

    const save = async () => {
      const blob = await toBlob(canvas, "image/jpeg", 0.95);
      if (!blob) throw new Error("Fotoğraf hazırlanamadı. Daha küçük bir fotoğraf deneyin.");
      return blob;
    };
    const original = await save();
    enhance(pixels, box);
    context.putImageData(pixels, 0, 0);
    const enhanced = await save();
    return { original: URL.createObjectURL(original), enhanced: URL.createObjectURL(enhanced), frame: portraitIn(box), screenshot };
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function releasePhoto(photo: PreparedPhoto) {
  URL.revokeObjectURL(photo.original);
  URL.revokeObjectURL(photo.enhanced);
}

/** Seçilen alanı kırpar, küçültür ve sıkıştırır. */
async function cropToBlob(src: string, area: CropArea): Promise<Blob> {
  const image = await loadImage(src);
  const size = targetSize(area.width, area.height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Tarayıcı fotoğrafı işleyemedi. Sayfayı yenileyip tekrar deneyin.");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, size.width, size.height);
  // Safari WebP üretemeyince sessizce PNG verir; o durumda JPEG kullan.
  let blob = await toBlob(canvas, "image/webp");
  if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg");
  if (!blob) throw new Error("Fotoğraf sıkıştırılamadı. Daha küçük bir fotoğraf deneyin.");
  return blob;
}

/** Kırpılmış fotoğrafı depoya yükler ve kayda yazılacak yolu döner. Hata olursa fırlatır. */
export async function cropAndUpload(src: string, area: CropArea, folder: "urun" | "kategori"): Promise<string> {
  const blob = await cropToBlob(src, area);
  const path = `${folder}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await browserClient()
    .storage.from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw new Error(`Fotoğraf yüklenemedi: ${error.message}`);
  return path;
}
