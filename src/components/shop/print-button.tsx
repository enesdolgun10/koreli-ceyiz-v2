"use client";

type Props = {
  /** Kâğıda hangi bölümün çıkacağı; kuralları globals.css içindedir. */
  part: "siparis" | "sozlesme";
  /** PDF kaydederken önerilen dosya adı. */
  fileName: string;
  className?: string;
  children: string;
};

export function PrintButton({ part, fileName, className = "dugme dugme-acik", children }: Props) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const title = document.title;
        const root = document.documentElement;
        document.title = fileName;
        root.dataset.yazdir = part;
        window.addEventListener(
          "afterprint",
          () => {
            document.title = title;
            delete root.dataset.yazdir;
          },
          { once: true },
        );
        window.print();
      }}
    >
      {children}
    </button>
  );
}
