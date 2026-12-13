"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useImperativeHandle, useRef, useState, ViewTransition, type KeyboardEvent, type MouseEvent } from "react";
import { imageUrl } from "@/lib/images";
import { useChoice } from "./shop/product-choice";

type Point = { x: number; y: number };

function relativePoint(event: MouseEvent<HTMLElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return { x: ((event.clientX - rect.left) / rect.width) * 100, y: ((event.clientY - rect.top) / rect.height) * 100 };
}

export function Gallery({ id, name }: { id: number; name: string }) {
  const { images, imageOptions, showPhoto } = useChoice();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState<Point | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const many = images.length > 1;

  const go = (next: number, smooth = true) => {
    const target = (next + images.length) % images.length;
    setIndex(target);
    setZoom(null);
    const el = strip.current;
    el?.scrollTo({ left: target * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
  };
  useImperativeHandle(showPhoto, () => go);
  const alt = (i: number) => [name, imageOptions[images[i]], i > 0 && `${i + 1}. fotoğraf`].filter(Boolean).join(", ");
  const onKeys = (event: KeyboardEvent) => {
    if (!many) return;
    if (event.key === "ArrowRight") go(index + 1, false);
    if (event.key === "ArrowLeft") go(index - 1, false);
  };

  if (images.length === 0) {
    return <div className="grid aspect-3/4 place-items-center bg-krem text-gri">Fotoğrafı yakında eklenecek</div>;
  }

  const arrow = "absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-krem/90 hover:bg-krem";

  return (
    <div className={many ? "lg:grid lg:grid-cols-[5rem_1fr] lg:gap-4" : ""}>
      <div className="relative lg:order-2">
        <ViewTransition name={`urun-${id}`} share="auto" default="none">
          <div
            ref={strip}
            className="flex aspect-3/4 snap-x snap-mandatory overflow-x-auto bg-krem [scrollbar-width:none]"
            onScrollEnd={(event) => {
              const el = event.currentTarget;
              setIndex(Math.min(images.length - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))));
            }}
          >
            {images.map((image, i) => (
              <button
                type="button"
                key={image}
                className="relative h-full w-full shrink-0 cursor-zoom-in snap-center"
                aria-label={`${i + 1}. fotoğrafı büyüt`}
                tabIndex={i === index ? 0 : -1}
                onClick={() => {
                  setIndex(i);
                  setZoom(null);
                  setOpen(true);
                  dialog.current?.showModal();
                }}
              >
                <Image
                  src={imageUrl(image)}
                  alt={alt(i)}
                  fill
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </ViewTransition>
        <span className="pointer-events-none absolute top-3 left-3 grid size-11 place-items-center rounded-full bg-keten/90" aria-hidden="true">
          <ZoomIn size={18} strokeWidth={1.6} />
        </span>
        {imageOptions[images[index]] && <p className="pointer-events-none absolute bottom-3 left-3 max-w-[60%] bg-keten/90 px-2.5 py-1 text-sm">{imageOptions[images[index]]}</p>}
        {many && (
          <p className="absolute right-3 bottom-3 bg-keten/90 px-2.5 py-1 text-sm tabular-nums" aria-live="polite">
            <span className="sr-only">Fotoğraf </span>
            {index + 1} / {images.length}
          </p>
        )}
      </div>

      {many && (
        <ul className="mt-3 flex gap-2.5 overflow-x-auto p-0.5 [scrollbar-width:thin] max-lg:px-5 lg:order-1 lg:mt-0 lg:max-h-[52rem] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
          {images.map((image, i) => (
            <li key={image} className="shrink-0">
              <button
                type="button"
                aria-label={`${i + 1}. fotoğrafı göster`}
                aria-current={i === index}
                onClick={() => go(i)}
                className={`relative block aspect-3/4 w-16 overflow-clip transition-[opacity,box-shadow] lg:w-[4.5rem] ${i === index ? "shadow-[0_0_0_2px_var(--color-kahve)]" : "opacity-60 hover:opacity-100"}`}
              >
                <Image src={imageUrl(image)} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog ref={dialog} className="ortu h-dvh bg-keten" aria-label={`${name} fotoğrafları`} onKeyDown={onKeys} onClose={() => setOpen(false)}>
        {open && (
          <button
            type="button"
            className={`relative h-full w-full overflow-clip ${zoom ? "cursor-zoom-out touch-none" : "cursor-zoom-in"}`}
            aria-label={zoom ? "Uzaklaştır" : "Yakınlaştır"}
            onClick={(event) => {
              // Klavyeyle (Enter) açılınca koordinat yoktur: ortadan yakınlaş.
              const point = event.detail === 0 ? { x: 50, y: 50 } : relativePoint(event);
              setZoom((current) => (current ? null : point));
            }}
            onPointerMove={(event) => zoom && setZoom(relativePoint(event))}
          >
            <Image
              key={images[index]}
              src={imageUrl(images[index])}
              alt={name}
              fill
              sizes="100vw"
              className="object-contain transition-transform duration-300 ease-kumas"
              style={{ transform: zoom ? "scale(2.4)" : undefined, transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : undefined }}
            />
          </button>
        )}
        {open && many && (
          <>
            <button type="button" className={`${arrow} left-3`} aria-label="Önceki fotoğraf" onClick={() => go(index - 1, false)}>
              <ChevronLeft size={22} />
            </button>
            <button type="button" className={`${arrow} right-3`} aria-label="Sonraki fotoğraf" onClick={() => go(index + 1, false)}>
              <ChevronRight size={22} />
            </button>
          </>
        )}
        <button
          type="button"
          className="absolute top-3 right-3 z-20 grid size-12 place-items-center rounded-full bg-krem/90 hover:text-kahve-koyu"
          aria-label="Fotoğrafı kapat"
          onClick={() => dialog.current?.close()}
        >
          <X size={24} strokeWidth={1.6} />
        </button>
      </dialog>
    </div>
  );
}
