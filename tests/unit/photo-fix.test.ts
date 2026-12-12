import { describe, expect, it } from "vitest";
import { contentBox, enhance, portraitIn, type Pixels } from "@/lib/photo-fix";

const paint = (width: number, height: number, color: (x: number, y: number) => number[]): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([...color(x, y), 255], (y * width + x) * 4);
  return { data, width, height };
};
const average = ({ data }: Pixels) => [0, 1, 2].map((c) => Array.from(data).reduce((sum, v, i) => (i % 4 === c ? sum + v : sum), 0) / (data.length / 4));

describe("contentBox", () => {
  it("ekran görüntüsünde fotoğrafı bulur, saat ve yazıyı dışarıda bırakır", () => {
    const shot = paint(200, 430, (x, y) => {
      if (y >= 100 && y < 300) return [150, 110, 90];
      if ((y > 8 && y < 16 && x < 60) || (y > 330 && y < 345 && x < 150)) return [40, 40, 40];
      return [255, 255, 255];
    });
    const box = contentBox(shot);
    expect(box.y).toBeGreaterThanOrEqual(100);
    expect(box.y + box.height).toBeLessThanOrEqual(300);
    expect(box.height).toBeGreaterThan(190);
  });
  it("boşluksuz fotoğrafa dokunmaz", () => expect(contentBox(paint(90, 120, (x) => [100 + x, 90, 80]))).toEqual({ x: 0, y: 0, width: 90, height: 120 }));
  it("beyaz zemindeki küçük ürünü büyütmez", () =>
    expect(contentBox(paint(100, 100, (x, y) => (x > 45 && x < 55 && y > 45 && y < 55 ? [90, 90, 90] : [255, 255, 255])))).toEqual({ x: 0, y: 0, width: 100, height: 100 }));
});

it("portraitIn 3:4 çerçeveyi ortalar", () => expect(portraitIn({ x: 10, y: 0, width: 400, height: 400 })).toEqual({ x: 60, y: 0, width: 300, height: 400 }));

describe("enhance", () => {
  it("sarı ışığı azaltır ve karanlığı açar", () => {
    const photo = paint(100, 100, (x, y) => [40 + x * 1.2, (40 + x * 1.2) * 0.94, (40 + x * 1.2) * 0.8 + (y % 3)]);
    const before = average(photo);
    enhance(photo);
    const after = average(photo);
    expect(after[0] / after[2]).toBeLessThan(before[0] / before[2]);
    expect(after[1]).toBeGreaterThan(before[1]);
  });
  it("dengeli fotoğrafı neredeyse aynı bırakır", () => {
    const photo = paint(256, 40, (x) => [x, x, x]);
    const before = average(photo);
    enhance(photo);
    expect(Math.abs(average(photo)[1] - before[1])).toBeLessThan(8);
  });
  it("beyaz boşluk ölçümü yanıltmaz", () => {
    const tone = (x: number) => [40 + x, 38 + x, 32 + x * 0.9];
    const alone = paint(100, 100, tone);
    const framed = paint(100, 200, (x, y) => (y < 100 ? tone(x) : [255, 255, 255]));
    enhance(alone);
    enhance(framed, { x: 0, y: 0, width: 100, height: 100 });
    expect(framed.data.slice(0, alone.data.length)).toEqual(alone.data);
  });
  it("düz renge dokunmaz", () => {
    const photo = paint(20, 20, () => [150, 104, 66]);
    enhance(photo);
    expect(average(photo)).toEqual([150, 104, 66]);
  });
});
