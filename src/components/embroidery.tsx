import type { CSSProperties } from "react";

/** Çeyiz örtülerindeki lale dalı. Kaydırdıkça alttan üste işlenir, ekranın ortasında tamdır, geçerken sökülür. */
const branch = [
  "M200 630 C188 520 214 420 200 300 C196 260 200 235 200 214",
  // yaprak çiftleri ve damarları
  "M200 560 C150 560 104 530 78 478 C134 476 180 504 200 560",
  "M200 560 C172 536 138 506 78 478",
  "M201 535 C250 530 296 498 318 446 C262 448 218 480 201 535",
  "M201 535 C226 506 262 474 318 446",
  "M205 440 C158 436 118 404 100 354 C152 358 192 388 205 440",
  "M205 440 C182 412 150 380 100 354",
  "M204 410 C250 402 288 368 302 318 C252 326 214 358 204 410",
  "M204 410 C226 380 256 350 302 318",
  // kıvrık filizler
  "M199 318 C168 316 140 292 142 262 C144 240 172 238 174 258 C175 270 162 274 156 266",
  "M200 300 C232 296 260 270 256 242 C253 220 226 222 226 242 C227 254 240 256 245 248",
  // lale
  "M200 214 C150 204 136 150 152 92 C170 112 186 132 200 168 C214 132 230 112 248 92 C264 150 250 204 200 214",
  "M200 168 C180 126 184 84 200 48 C216 84 220 126 200 168",
  "M200 200 C188 190 186 178 200 168 C214 178 212 190 200 200",
];

export function Embroidery({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="60 30 280 610" className={`nakis ${className}`} aria-hidden="true" fill="none" strokeLinecap="round">
      <mask id="nakis-maske" maskUnits="userSpaceOnUse" x="40" y="20" width="320" height="630">
        {branch.map((d, i) => (
          <path key={d} d={d} pathLength={1} stroke="#fff" strokeWidth={9} className="nakis-cizgi" style={{ "--i": i } as CSSProperties} />
        ))}
      </mask>
      <g mask="url(#nakis-maske)" stroke="currentColor" strokeWidth={2.6} strokeDasharray="7 5.5">
        {branch.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
