"use client";

import { MessageCircle } from "lucide-react";
import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from "react";
import { optionImage, type ImageOptions } from "@/lib/options";
import { productInquiryLink } from "@/lib/whatsapp";

type Choice = {
  images: string[];
  options: string[];
  imageOptions: ImageOptions;
  option: string;
  choose: (option: string) => void;
  /** Galeri, istenen fotoğrafa giden işlevini buraya bırakır. */
  showPhoto: RefObject<((index: number) => void) | null>;
};

const Context = createContext<Choice | null>(null);

export function useChoice(): Choice {
  const choice = useContext(Context);
  if (!choice) throw new Error("ProductChoice eksik");
  return choice;
}

/** Galeri, seçenekler ve WhatsApp düğmesi aynı rengi bilir. */
export function ProductChoice({ images, options, imageOptions, children }: Pick<Choice, "images" | "options" | "imageOptions"> & { children: ReactNode }) {
  const [option, setOption] = useState(options.length === 1 ? options[0] : "");
  const showPhoto = useRef<((index: number) => void) | null>(null);
  const choose = (name: string) => {
    setOption(name);
    const image = optionImage(images, imageOptions, name);
    if (image) showPhoto.current?.(images.indexOf(image));
  };
  return <Context value={{ images, options, imageOptions, option, choose, showPhoto }}>{children}</Context>;
}

export function InquiryLink({ product, className }: { product: { name: string; slug: string }; className: string }) {
  const { option } = useChoice();
  return (
    <a href={productInquiryLink(product, option)} target="_blank" rel="noopener noreferrer" className={className}>
      <MessageCircle size={20} strokeWidth={1.7} />
      WhatsApp&apos;tan bilgi al
    </a>
  );
}
