"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { fragmentShader, vertexShader } from "@/lib/silk-shader";

/**
 * Sayfayı kaplayan havlu. Kaydırdıkça bordürü ve dantel ucuyla kalkar ve altındaki fotoğraf görünür.
 * WebGL yoksa aynı hareketi düz bir CSS örtüsü yapar; içerik her durumda okunur.
 */
export function SilkHero({ photo, onSilk, onPhoto }: { photo: ReactNode; onSilk: ReactNode; onPhoto: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });

    let progress = 0;
    const readProgress = () => {
      const rect = section.getBoundingClientRect();
      progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      section.style.setProperty("--p", progress.toFixed(4));
    };
    readProgress();

    const program = gl && createProgram(gl);
    if (!gl || !program) {
      window.addEventListener("scroll", readProgress, { passive: true });
      return () => window.removeEventListener("scroll", readProgress);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uRes = uniform("uRes"), uTime = uniform("uTime"), uLift = uniform("uLift"), uPx = uniform("uPx"), uBand = uniform("uBand");

    // Geniş bordür, üst menü ile başlık arasındaki boşluğun ortasında durur ve ikisine de değmez.
    const copy = section.querySelector<HTMLElement>(".silk-copy")!;
    const title = copy.querySelector("h1");
    const placeBand = () => {
      const height = Math.max(1, copy.clientHeight);
      const menu = -parseFloat(getComputedStyle(section).marginTop) || 0;
      const top = title ? title.getBoundingClientRect().top - copy.getBoundingClientRect().top : height / 3;
      const thickness = Math.min(height * 0.112, Math.max(28, (top - menu) * 0.64));
      gl.uniform2f(uBand, 1 - (menu + top) / 2 / height, thickness / height);
    };

    let quality = 1;
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 1.5) * quality;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      placeBand();
    };

    let lift = progress;
    let frame = 0;
    let visible = false;
    let last = 0;
    let slowFrames = 0;
    const start = performance.now();

    const draw = (now: number) => {
      frame = 0;
      readProgress();
      const delta = last ? now - last : 16;
      last = now;
      // Zayıf telefonda çözünürlüğü düşür, akıcılığı koru.
      slowFrames = delta > 26 && delta < 200 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 14 && quality > 0.5) {
        quality -= 0.25;
        slowFrames = 0;
        resize();
      }
      lift += (progress - lift) * (still.matches ? 1 : 0.14);

      const liftEased = Math.min(1, lift / 0.82);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uPx, canvas.width / Math.max(1, canvas.clientWidth));
      gl.uniform1f(uTime, still.matches ? 4 : (now - start) / 1000 + 4);
      gl.uniform1f(uLift, liftEased);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.ready = "true";
      if (visible && !still.matches) frame = requestAnimationFrame(draw);
    };
    const request = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      visible = false;
      delete canvas.dataset.ready; // CSS örtüsü devreye girer.
      window.addEventListener("scroll", readProgress, { passive: true });
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      request();
    });
    const sizes = new ResizeObserver(() => {
      resize();
      request();
    });
    resize();
    observer.observe(section);
    sizes.observe(canvas);
    if (copy.firstElementChild) sizes.observe(copy.firstElementChild); // Yazı tipi yüklenince metin kayabilir.
    canvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("scroll", request, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      visible = false;
      observer.disconnect();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("scroll", request);
      window.removeEventListener("scroll", readProgress);
    };
  }, []);

  return (
    <section ref={sectionRef} className="silk-hero">
      <div className="silk-stage">
        {photo}
        <div className="silk-photo-copy">{onPhoto}</div>
        <canvas ref={canvasRef} className="silk-canvas" aria-hidden="true" />
        <div className="silk-fallback" aria-hidden="true" />
        <div className="silk-copy">{onSilk}</div>
      </div>
    </section>
  );
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(type);
    if (!program || !shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("İpek shader derlenemedi:", gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program!);
  return gl.getProgramParameter(program!, gl.LINK_STATUS) ? program : null;
}
