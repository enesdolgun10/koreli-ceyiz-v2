"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { cropAndUpload, preparePhoto, releasePhoto, type CropArea, type PreparedPhoto } from "@/lib/admin/process-image";
import { imageUrl } from "@/lib/images";
import { useNotify } from "./toast";

type Props = {
  folder: "urun" | "kategori";
  images: string[];
  max: number;
  onChange: (update: (current: string[]) => string[]) => void;
  onBusy: (busy: boolean) => void;
  error?: string;
};

// Bundan dar fotoğraf ürün sayfasında bulanık görünür.
const SHARP_WIDTH = 600;

/** Fotoğraf seç, ışığını düzelt, 3:4 kırp, küçült, yükle. Birden çok seçilirse sırayla kırpılır. */
export function ImagePicker({ folder, images, max, onChange, onBusy, error }: Props) {
  const notify = useNotify();
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [queue, setQueue] = useState<File[]>([]);
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [enhanced, setEnhanced] = useState(true);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<CropArea | null>(null);
  const [uploading, setUploading] = useState(false);
  const current = queue[0];
  const source = photo && (enhanced ? photo.enhanced : photo.original);

  useEffect(() => {
    if (!current) {
      dialog.current?.close();
      return;
    }
    let active = true;
    let prepared: PreparedPhoto | null = null;
    preparePhoto(current).then(
      (result) => {
        if (!active) return releasePhoto(result);
        prepared = result;
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setArea(null);
        setEnhanced(true);
        setPhoto(result);
        if (!dialog.current?.open) dialog.current?.showModal();
      },
      (reason: Error) => {
        if (!active) return;
        notify("error", `${current.name}: ${reason.message}`);
        setQueue((list) => list.slice(1));
      },
    );
    return () => {
      active = false;
      setPhoto(null);
      setArea(null);
      if (prepared) releasePhoto(prepared);
    };
  }, [current, notify]);

  const pick = (files: FileList | null) => {
    const list = [...(files ?? [])];
    const room = max === 1 ? 1 : max - images.length;
    if (list.length > room) notify("warning", `En fazla ${max} fotoğraf olabilir, ilk ${room} tanesi alındı.`);
    if (room > 0 && list.length) {
      setQueue(list.slice(0, room));
      onBusy(true);
    }
    if (input.current) input.current.value = "";
  };
  const finish = (rest: File[]) => {
    setQueue(rest);
    if (rest.length === 0) onBusy(false);
  };
  const confirm = async () => {
    if (!source || !area) return;
    setUploading(true);
    try {
      const path = await cropAndUpload(source, area, folder);
      onChange((list) => (max === 1 ? [path] : [...list, path]));
      finish(queue.slice(1));
    } catch (reason) {
      // Pencere açık kalır: kullanıcı aynı fotoğrafı yeniden deneyebilir.
      notify("error", reason instanceof Error ? reason.message : "Fotoğraf yüklenemedi.");
    } finally {
      setUploading(false);
    }
  };
  const move = (index: number, by: number) =>
    onChange((list) => {
      const next = [...list];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  const small = "grid size-10 place-items-center bg-white hover:text-kahve disabled:opacity-30";
  return (
    <div>
      <ul className="flex flex-wrap gap-3">
        {images.map((image, i) => (
          <li key={image} className="w-32">
            <div className="relative aspect-3/4 bg-krem">
              <Image src={imageUrl(image)} alt={`${i + 1}. fotoğraf`} fill sizes="256px" className="object-cover" />
              {i === 0 && max > 1 && <span className="absolute bottom-0 left-0 bg-kahve-koyu px-2 py-1 text-xs font-medium text-white">Kapak</span>}
            </div>
            <div className="flex justify-between border border-t-0 border-antrasit/15">
              {max > 1 && (
                <>
                  <button type="button" className={small} disabled={i === 0} aria-label={`${i + 1}. fotoğrafı öne al`} onClick={() => move(i, -1)}>
                    <ArrowLeft size={17} />
                  </button>
                  <button type="button" className={small} disabled={i === images.length - 1} aria-label={`${i + 1}. fotoğrafı arkaya al`} onClick={() => move(i, 1)}>
                    <ArrowRight size={17} />
                  </button>
                </>
              )}
              <button type="button" className={`${small} ml-auto text-[#a32020]`} aria-label={`${i + 1}. fotoğrafı kaldır`} onClick={() => onChange((list) => list.filter((x) => x !== image))}>
                <X size={17} />
              </button>
            </div>
          </li>
        ))}
        {(images.length < max || max === 1) && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={`grid aspect-3/4 w-32 place-content-center justify-items-center gap-2 border border-dashed px-2 text-sm hover:border-kahve hover:text-kahve-koyu ${error ? "border-[#a32020]" : "border-antrasit/40"}`}
            >
              <ImagePlus size={24} strokeWidth={1.5} />
              {max === 1 && images.length ? "Değiştir" : "Fotoğraf ekle"}
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept="image/*" multiple={max > 1} className="hidden" aria-label="Fotoğraf dosyası" onChange={(event) => pick(event.target.files)} />
      {error && (
        <p role="alert" className="hata mt-2">
          {error}
        </p>
      )}

      <dialog
        ref={dialog}
        className="m-auto w-[min(96vw,34rem)] max-w-none bg-white backdrop:bg-antrasit/70"
        aria-label="Fotoğrafı kırp"
        onCancel={(event) => {
          event.preventDefault();
          if (!uploading) finish(queue.slice(1));
        }}
      >
        <p className="px-5 pt-5 font-medium">Fotoğrafı kadraja yerleştirin{queue.length > 1 && ` (${queue.length} fotoğraf kaldı)`}</p>
        <div className="relative mt-4 h-[min(42dvh,30rem)] bg-antrasit">
          {source && (
            <Cropper
              key={source}
              image={source}
              crop={crop}
              zoom={zoom}
              maxZoom={6}
              aspect={3 / 4}
              // Aç/kapa yapılınca çerçeve olduğu yerde kalsın.
              initialCroppedAreaPixels={area ?? photo?.frame}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
            />
          )}
        </div>
        <div className="grid gap-4 p-5">
          {photo?.screenshot && (
            <p role="status" className="bg-krem px-4 py-3 text-sm leading-relaxed">
              Bu bir ekran görüntüsüne benziyor. Kenarlarını ayıkladık ama galerideki asıl fotoğraf daha net görünür.
            </p>
          )}
          {area && area.width < SHARP_WIDTH && (
            <p role="status" className="bg-krem px-4 py-3 text-sm leading-relaxed">
              Bu fotoğraf küçük, sitede bulanık görünür. Mümkünse telefonla yeniden çekin.
            </p>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={enhanced} onChange={(event) => setEnhanced(event.target.checked)} className="size-6 accent-kahve" />
            Işığı ve rengi düzelt
          </label>
          <label className="flex items-center gap-4">
            Yakınlaştır
            <input type="range" min={1} max={6} step={0.05} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="h-11 flex-1 accent-kahve" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={uploading} className="dugme dugme-acik disabled:opacity-60" onClick={() => finish(queue.slice(1))}>
              {queue.length > 1 ? "Bunu atla" : "Vazgeç"}
            </button>
            <button type="button" disabled={uploading || !source || !area} className="dugme disabled:opacity-60" onClick={confirm}>
              {uploading ? "Yükleniyor…" : source ? "Kırp ve yükle" : "Hazırlanıyor…"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
