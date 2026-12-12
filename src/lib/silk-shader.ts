// Havlu: tek tek ilmekli hav, yumuşak kabarıklık, altta dokuma bordür ve dantel uç. Tek üçgen, doku yok, kütüphane yok.
export const vertexShader = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

export const fragmentShader = `
precision highp float;
uniform vec2 uRes;
uniform float uPx;
uniform float uTime;
uniform float uLift;
uniform float uBelow; // telefonda tuvalin ekranın altında kalan kısmı (piksel); masaüstünde 0
uniform float uOpen;  // telefonda 1: kenar baştan açılmış hâliyle çizilir, o sırada zaten ekranın altındadır
uniform vec2 uBand; // geniş bordür: x orta noktası (alttan), y kalınlığı; ekran yüksekliğine oran

const float PI = 3.14159265;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Havlunun altındaki yumuşak kabarıklık. Yerinde durur, akmaz.
float body(vec2 p) {
  vec2 q = p + 0.25 * vec2(noise(p * 0.9 + 3.0), noise(p * 0.9 + 8.0));
  return 0.46 * noise(q * vec2(0.9, 1.25) + 1.0) + 0.15 * noise(q * vec2(1.9, 2.8) + 6.0);
}

// Hav: her hücre, rastgele yöne yatmış kabarık bir iplik ilmeğidir.
// x: ışığa dönüklük, y: ilmekler arası çukur, z: ilmeğin kendi tonu.
vec3 terry(vec2 q, vec2 light, vec2 lean) {
  vec2 cell = floor(q), f = fract(q);
  float best = 9.0, second = 9.0;
  vec2 toward = vec2(0.0);
  float tone = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 id = cell + o;
      float r = hash(id), r2 = hash(id + 41.7);
      vec2 v = f - o - 0.5 - 0.96 * (vec2(r, r2) - 0.5);
      float turn = (r * 1.7 + r2 * 2.3) * PI;
      vec2 along = normalize(vec2(cos(turn), sin(turn)) + lean);
      vec2 local = vec2(dot(v, along), dot(v, vec2(-along.y, along.x)));
      float dist = length(local * vec2(0.62, 1.55));
      if (dist < best) { second = best; best = dist; toward = v * 0.45 + vec2(-along.y, along.x) * local.y * 1.1; tone = r2; }
      else if (dist < second) second = dist;
    }
  }
  return vec3(dot(toward, light), smoothstep(-0.10, 0.46, second - best), tone);
}

// Bez ayağı dokuma: ipler sırayla üstten ve alttan geçer, her ip biraz farklı kalınlıktadır.
float weave(vec2 q) {
  vec2 id = floor(q), f = fract(q);
  vec2 round_ = sin(PI * f);
  float over = mod(id.x + id.y, 2.0);
  float yarn = mix(round_.y * (0.62 + 0.38 * round_.x), round_.x * (0.62 + 0.38 * round_.y), over);
  float slub = mix(noise(vec2(q.x * 0.045, id.y * 3.7)), noise(vec2(id.x * 3.7, q.y * 0.045)), over);
  return (yarn - 0.52) * 0.95 + (slub - 0.5) * 0.75;
}

float disc(vec2 p, float r) { return length(p) - r; }

void main() {
  vec2 uv = (gl_FragCoord.xy - vec2(0.0, uBelow)) / uRes;
  float aspect = uRes.x / uRes.y;
  float pixel = 1.0 / uRes.y;
  // Dar ekranda doku küçülmesin diye ölçek yüksekliğe bağlı.
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - uLift * 1.31) * 1.75;
  float x = uv.x * aspect;

  float h = body(p);
  float open = max(uOpen, smoothstep(0.0, 0.16, uLift));
  float edge = -0.25 + uLift * 1.31 + open * (0.030 * (uv.x - 0.5) - 0.050 * (h - 0.22) + 0.003 * sin(uTime * 0.6 + x * 2.0));
  float rise = uv.y - edge;

  // Dantel uç: dilimli kenar ve delikler.
  float cell = 0.058;
  float cx = (fract(x / cell) - 0.5) * 2.0;
  float above = rise - cell * 0.42 * (1.0 - sqrt(max(0.0, 1.0 - cx * cx * 0.94)));
  vec2 eye = vec2(cx * cell * 0.5, rise - cell * 0.50);
  float ring = abs(length(eye) - cell * 0.30) - cell * 0.030;
  float hole = min(disc(eye, cell * 0.15), disc(vec2((fract(x / cell + 0.5) - 0.5) * cell, rise - cell * 0.90), cell * 0.085));
  for (int i = 0; i < 5; i++) {
    float t = (float(i) + 0.5) / 5.0 * PI + PI;
    hole = min(hole, disc(eye - cell * 0.30 * vec2(cos(t), sin(t)), cell * 0.052));
  }
  float cover = smoothstep(-pixel, pixel, above) * smoothstep(-pixel, pixel, hole);

  // Havlunun altındaki fotoğrafa düşen gölge.
  float shade = 0.55 * exp(min(0.0, above) * 12.0) * max(uOpen, smoothstep(0.0, 0.1, uLift));
  vec4 under = vec4(vec3(0.17, 0.11, 0.06) * shade, shade);
  if (cover <= 0.0) {
    gl_FragColor = under;
    return;
  }

  // Pencereden gelen ışık çok yavaş kayar; hareketi kumaş değil ışık yapar.
  vec3 light = normalize(vec3(-0.60 + 0.16 * sin(uTime * 0.22), 0.52 + 0.08 * cos(uTime * 0.17), 0.62));
  float e = 0.02;
  vec3 n = normalize(vec3(h - body(p + vec2(e, 0.0)), h - body(p + vec2(0.0, e)), e * 0.95));
  float lit = smoothstep(0.34, 0.98, dot(n, light) * 0.5 + 0.5);

  vec2 cssPx = p / 1.75 * uRes.y / uPx;
  vec3 deep = vec3(0.765, 0.680, 0.585);
  vec3 tone = vec3(0.918, 0.872, 0.805);
  vec3 high = vec3(0.988, 0.965, 0.928);

  // El gezdirilmiş gibi: yer yer bir yöne yatan hav ton değiştirir.
  float brushed = smoothstep(0.38, 0.66, noise(p * vec2(1.5, 2.6) + 21.0));
  vec2 lean = vec2(0.5, -0.4) * brushed;

  // İlmekler ip ip dizili kalmasın, tutam tutam kabarsın.
  vec2 drift = vec2(noise(cssPx / 23.0), noise(cssPx / 23.0 + 50.0));
  float tuft = 0.6 * noise(cssPx / 13.0 + 7.0) + 0.4 * noise(cssPx / 34.0 + 3.0);
  vec3 big = terry(cssPx / 6.4 + drift * 2.6, light.xy, lean);
  vec3 fine = terry(cssPx / 3.7 + drift * 3.4 + 17.3, light.xy, lean);
  float pile = 0.60 * big.x + 0.40 * fine.x;
  float gap = 0.58 * big.y + 0.42 * fine.y;
  float v = 0.20 + 0.54 * lit + 0.52 * pile + 0.13 * (gap - 0.5) + 0.10 * (big.z - 0.5) + 0.17 * (tuft - 0.5) - 0.07 * brushed;
  v = mix(v, v * 0.86, 1.0 - gap);
  vec3 towel = mix(deep, tone, smoothstep(0.02, 0.48, v));
  towel = mix(towel, high, smoothstep(0.42, 0.88, v));
  vec3 color = towel;

  // Dokuma bordürler: biri açılışta menü ile başlığın arasında geniş, biri dantelin hemen üstünde dar.
  float ragged = (big.z - 0.5) * 0.0032;
  float wide = step(0.5, rise);
  float tall = mix(0.092, uBand.y, wide);
  float low = mix(cell * 1.95, uBand.x + 0.25 - 0.5 * tall + 0.03 * (h - 0.3), wide);
  // Telefonda kenar baştan eğik çizildiği için geniş bordür ona uymaz, düz durur.
  float along = mix(rise, uv.y + 0.25 - uLift * 1.31, wide * uOpen);
  float band = (along - low) / tall;
  float inBand = smoothstep(-pixel, pixel, along - low - ragged) * smoothstep(-pixel, pixel, low + tall - along - ragged);
  vec3 flatCloth = mix(vec3(0.765, 0.670, 0.565), vec3(0.965, 0.932, 0.880), 0.25 + 0.75 * lit);
  flatCloth *= 1.0 + 0.13 * weave(cssPx / 2.6);
  float rib = 0.92 + 0.08 * sin(cssPx.x * 2.2);
  float rim2 = abs(abs(band - 0.5) - 0.37);
  float stripe = smoothstep(0.030, 0.015, rim2) + smoothstep(0.014, 0.004, abs(abs(band - 0.5) - 0.30));
  vec3 thread = vec3(0.610, 0.435, 0.290) * (0.74 + 0.36 * lit) * rib;
  flatCloth = mix(flatCloth, thread, clamp(stripe, 0.0, 1.0) * 0.90);
  // Motif, dokumadaki gibi kare kare yükselir.
  float unit = tall / 31.0;
  vec2 sq = vec2(floor(x / unit), floor((along - low - tall * 0.5) / unit));
  float mx = abs(mod(sq.x, 20.0) - 10.0);
  float my = abs(sq.y + 0.5);
  float shape = mx + my;
  float motif = step(shape, 7.6) * step(4.6, shape) + step(shape, 2.6) + step(9.0, mx) * step(my, 1.0);
  flatCloth = mix(flatCloth, thread, clamp(motif, 0.0, 1.0) * 0.82);
  // Kabarık hav, bandın kenarlarına sıcak bir gölge düşürür.
  float well = 0.85 * exp(-max(0.0, low + tall - along) * 170.0) + 0.45 * exp(-max(0.0, along - low) * 240.0);
  flatCloth *= mix(vec3(1.0), vec3(0.70, 0.59, 0.48), well);
  color = mix(color, flatCloth, inBand);

  // Dantel: düz beyaz pamuk, delik çevreleri sarma işli.
  float seam = cell * 1.18;
  float lace = 1.0 - smoothstep(-pixel, pixel, rise - seam - ragged);
  vec3 cotton = vec3(0.965, 0.935, 0.890) * (0.80 + 0.20 * lit) * (1.0 + 0.13 * weave(cssPx / 2.4));
  float strand = 0.5 + 0.5 * sin(atan(eye.y, eye.x) * 56.0);
  float rim = max(max(1.0 - smoothstep(0.0036, 0.0048, above), 1.0 - smoothstep(0.0026, 0.0038, hole)), 1.0 - smoothstep(0.0, 0.0012, ring));
  cotton = mix(cotton, vec3(1.0, 0.982, 0.950) * (0.88 + 0.12 * strand), rim);
  cotton *= mix(vec3(1.0), vec3(0.70, 0.59, 0.48), 0.85 * exp(-max(0.0, seam - rise) * 190.0));
  color = mix(color, cotton, lace);

  gl_FragColor = mix(under, vec4(color, 1.0), cover);
}
`;
